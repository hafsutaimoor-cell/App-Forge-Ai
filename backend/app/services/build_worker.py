import os
import subprocess
import zipfile
import shutil
import uuid
import json
import re
import urllib.request
import tarfile
from pathlib import Path
from typing import Optional, Dict, Any, List
from dataclasses import dataclass, asdict
from datetime import datetime


WORKSPACE_DIR = Path(os.getenv("APPFORGE_WORKSPACE", "./workspace"))
UPLOADS_DIR = Path(os.getenv("APPFORGE_UPLOADS", "./uploads"))
BUILDS_DIR = Path(os.getenv("APPFORGE_BUILDS", "./builds"))

WORKSPACE_DIR.mkdir(parents=True, exist_ok=True)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
BUILDS_DIR.mkdir(parents=True, exist_ok=True)


def _is_within_directory(directory: Path, target: Path) -> bool:
    """Check if target path is within directory (prevents path traversal attacks)."""
    directory = directory.resolve()
    target = target.resolve()
    return target.is_relative_to(directory)


def _safe_extract(zip_ref: zipfile.ZipFile, extract_dir: Path):
    """Safely extract ZIP contents, preventing path traversal attacks."""
    for member in zip_ref.infolist():
        member_path = (extract_dir / member.filename).resolve()
        if not _is_within_directory(extract_dir, member_path):
            raise ValueError(f"Path traversal detected in ZIP: {member.filename}")
        if member.filename.startswith("/") or ".." in member.filename:
            raise ValueError(f"Unsafe path in ZIP: {member.filename}")
    zip_ref.extractall(extract_dir)


@dataclass
class BuildResult:
    build_id: str
    project_id: int
    build_type: str
    status: str  # pending, running, success, failed
    output_path: Optional[str] = None
    file_size: Optional[int] = None
    logs: str = ""
    duration: Optional[str] = None
    error: Optional[str] = None
    created_at: str = ""
    completed_at: Optional[str] = None


class AndroidBuildWorker:
    """Isolated Android build worker using Gradle.
    
    Automatically downloads Android SDK if not present, so users don't need
    to install anything locally.
    """

    def __init__(self):
        self.android_home = Path(os.getenv("ANDROID_HOME", os.getenv("ANDROID_SDK_ROOT", "")))
        self.java_home = os.getenv("JAVA_HOME", "")
        self.build_timeout = int(os.getenv("BUILD_TIMEOUT", "3600"))  # 1 hour
        self.sdk_dir = Path(os.getenv("APPFORGE_SDK_DIR", "./android-sdk"))
        self.has_android_sdk = self._check_android_sdk()

    def _check_android_sdk(self) -> bool:
        """Check if Android SDK is available."""
        if self.android_home and Path(self.android_home).exists():
            sdk_manager = self.android_home / "cmdline-tools" / "bin" / "sdkmanager"
            if sdk_manager.exists():
                return True
        # Check our downloaded SDK
        sdk_manager = self.sdk_dir / "cmdline-tools" / "bin" / "sdkmanager"
        if sdk_manager.exists():
            self.android_home = self.sdk_dir
            return True
        return False

    def _download_android_sdk(self) -> bool:
        """Download Android SDK command-line tools if not present."""
        if self.has_android_sdk:
            return True

        sdk_dir = self.sdk_dir
        sdk_dir.mkdir(parents=True, exist_ok=True)

        # Download Android SDK command-line tools
        sdk_url = "https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"
        zip_path = sdk_dir / "cmdline-tools.zip"

        print(f"[BUILD WORKER] Downloading Android SDK command-line tools...")
        print(f"   URL: {sdk_url}")
        print(f"   This may take a few minutes...")

        try:
            urllib.request.urlretrieve(sdk_url, zip_path)
        except Exception as e:
            print(f"[BUILD WORKER] Failed to download Android SDK: {e}")
            return False

        # Extract
        try:
            with zipfile.ZipFile(zip_path, 'r') as zf:
                zf.extractall(sdk_dir / "cmdline-tools")
        except Exception as e:
            print(f"[BUILD WORKER] Failed to extract Android SDK: {e}")
            return False

        # Move cmdline-tools contents to correct location
        cmdline_dir = sdk_dir / "cmdline-tools" / "cmdline-tools"
        if cmdline_dir.exists():
            for item in cmdline_dir.iterdir():
                shutil.move(str(item), str(sdk_dir / "cmdline-tools" / item.name))
            shutil.rmtree(cmdline_dir)

        zip_path.unlink()  # Remove zip file

        self.android_home = sdk_dir
        self.has_android_sdk = True
        print(f"[BUILD WORKER] Android SDK downloaded and installed at: {sdk_dir}")
        return True

    def _accept_sdk_licenses(self):
        """Accept Android SDK licenses."""
        sdkmanager = self.android_home / "cmdline-tools" / "bin" / "sdkmanager"
        if not sdkmanager.exists():
            return

        try:
            # Accept all licenses
            result = subprocess.run(
                [str(sdkmanager), "--licenses"],
                input="y\n",
                capture_output=True,
                text=True,
                timeout=120
            )
            print(f"[BUILD WORKER] SDK licenses accepted")
        except Exception as e:
            print(f"[BUILD WORKER] Failed to accept SDK licenses: {e}")

    def _install_build_tools(self):
        """Install necessary Android SDK components."""
        sdkmanager = self.android_home / "cmdline-tools" / "bin" / "sdkmanager"
        if not sdkmanager.exists():
            return

        packages = [
            "platform-tools",
            "platforms;android-34",
            "build-tools;34.0.0",
        ]

        for pkg in packages:
            try:
                print(f"[BUILD WORKER] Installing {pkg}...")
                result = subprocess.run(
                    [str(sdkmanager), pkg],
                    capture_output=True,
                    text=True,
                    timeout=300
                )
                if result.returncode != 0:
                    print(f"[BUILD WORKER] Warning: Failed to install {pkg}: {result.stderr[:200]}")
            except Exception as e:
                print(f"[BUILD WORKER] Warning: Failed to install {pkg}: {e}")

    def detect_framework(self, project_path: Path) -> str:
        """Detect Android project framework from file structure."""
        files = [f.name for f in project_path.rglob("*") if f.is_file()]

        if any("pubspec.yaml" in f.lower() for f in files):
            return "flutter"
        if any("package.json" in f.lower() for f in files):
            pkg_files = [f for f in files if f.endswith("package.json")]
            for pf in pkg_files:
                try:
                    pf_path = project_path / pf
                    with open(pf_path) as fh:
                        data = json.load(fh)
                    deps = {**data.get("dependencies", {}), **data.get("devDependencies", {})}
                    if "react-native" in deps:
                        return "react-native"
                except Exception:
                    pass
        if any(f.endswith((".gradle", "gradlew", "build.gradle")) for f in files):
            return "native"
        return "unknown"

    def extract_project(self, zip_path: str, project_id: int) -> Path:
        """Extract uploaded ZIP to workspace."""
        project_dir = WORKSPACE_DIR / f"project_{project_id}"
        if project_dir.exists():
            shutil.rmtree(project_dir)
        project_dir.mkdir(parents=True, exist_ok=True)

        with zipfile.ZipFile(zip_path, "r") as zf:
            _safe_extract(zf, project_dir)

        # Find the actual project root (may be nested in a folder)
        gradle_files = list(project_dir.rglob("build.gradle")) + list(project_dir.rglob("build.gradle.kts"))
        if gradle_files:
            root_build = gradle_files[0]
            return root_build.parent
        pubspec = list(project_dir.rglob("pubspec.yaml"))
        if pubspec:
            return pubspec[0].parent
        return project_dir

    def get_gradle_command(self, build_type: str) -> List[str]:
        """Get Gradle command for build type."""
        cmd_map = {
            "apk": ["./gradlew", "assembleDebug"],
            "aab": ["./gradlew", "bundleRelease"],
            "release-apk": ["./gradlew", "assembleRelease"],
        }
        return cmd_map.get(build_type, ["./gradlew", "assembleDebug"])

    def run_build(self, project_path: Path, build_type: str, build_id: str) -> BuildResult:
        """Run Gradle build in isolated environment."""
        start_time = datetime.now()
        result = BuildResult(
            build_id=build_id,
            project_id=0,
            build_type=build_type,
            status="running",
            created_at=start_time.isoformat(),
        )

        gradlew = project_path / "gradlew"
        if not gradlew.exists():
            result.status = "failed"
            result.error = "gradlew not found in project"
            result.logs = "Error: gradlew wrapper not found. Please ensure the project includes the Gradle wrapper."
            result.completed_at = datetime.now().isoformat()
            result.duration = str(datetime.now() - start_time)
            return result

        # Make gradlew executable
        os.chmod(gradlew, 0o755)

        cmd = self.get_gradle_command(build_type)
        env = os.environ.copy()
        if self.android_home:
            env["ANDROID_HOME"] = str(self.android_home)
            env["ANDROID_SDK_ROOT"] = str(self.android_home)
        if self.java_home:
            env["JAVA_HOME"] = self.java_home

        log_lines: List[str] = []
        log_lines.append(f"[{start_time.isoformat()}] Starting {build_type} build")
        log_lines.append(f"[{start_time.isoformat()}] Project: {project_path}")
        log_lines.append(f"[{start_time.isoformat()}] Command: {' '.join(cmd)}")
        log_lines.append(f"[{start_time.isoformat()}] Android SDK: {self.android_home}")
        log_lines.append("-" * 60)

        # Ensure Android SDK is available
        if not self.has_android_sdk:
            log_lines.append(f"[{datetime.now().isoformat()}] Android SDK not found. Downloading...")
            if not self._download_android_sdk():
                result.status = "failed"
                result.error = "Failed to download Android SDK"
                result.logs = "\n".join(log_lines)
                result.completed_at = datetime.now().isoformat()
                result.duration = str(datetime.now() - start_time)
                return result

            # Accept licenses and install components
            self._accept_sdk_licenses()
            self._install_build_tools()
            self.has_android_sdk = True
            log_lines.append(f"[{datetime.now().isoformat()}] Android SDK installed successfully")

        log_lines.append("-" * 60)

        try:
            process = subprocess.Popen(
                cmd,
                cwd=str(project_path),
                env=env,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1,
            )

            for line in process.stdout:
                log_lines.append(line.rstrip())
                result.logs = "\n".join(log_lines)

            process.wait(timeout=self.build_timeout)

            if process.returncode == 0:
                result.status = "success"
                log_lines.append("-" * 60)
                log_lines.append(f"[{datetime.now().isoformat()}] BUILD SUCCESSFUL")

                output_path = self.find_build_output(project_path, build_type)
                if output_path:
                    result.output_path = str(output_path)
                    result.file_size = output_path.stat().st_size
                    log_lines.append(f"[{datetime.now().isoformat()}] Output: {output_path}")
                    log_lines.append(f"[{datetime.now().isoformat()}] Size: {output_path.stat().st_size} bytes")
            else:
                result.status = "failed"
                log_lines.append("-" * 60)
                log_lines.append(f"[{datetime.now().isoformat()}] BUILD FAILED (exit code {process.returncode})")
                result.error = self.extract_build_error("\n".join(log_lines))

        except subprocess.TimeoutExpired:
            process.kill()
            result.status = "failed"
            result.error = "Build timed out"
            log_lines.append("-" * 60)
            log_lines.append(f"[{datetime.now().isoformat()}] BUILD TIMED OUT ({self.build_timeout}s)")
        except Exception as e:
            result.status = "failed"
            result.error = str(e)
            log_lines.append(f"[{datetime.now().isoformat()}] BUILD ERROR: {str(e)}")

        result.logs = "\n".join(log_lines)
        result.completed_at = datetime.now().isoformat()
        result.duration = str(datetime.now() - start_time)
        return result

    def find_build_output(self, project_path: Path, build_type: str) -> Optional[Path]:
        """Find generated APK or AAB file."""
        output_dirs = [
            project_path / "app" / "build" / "outputs",
            project_path / "build" / "outputs",
        ]

        patterns = {
            "apk": ["*.apk"],
            "aab": ["*.aab"],
            "release-apk": ["*.apk"],
        }

        for out_dir in output_dirs:
            if not out_dir.exists():
                continue
            for pattern in patterns.get(build_type, ["*.apk"]):
                matches = list(out_dir.rglob(pattern))
                if matches:
                    return max(matches, key=lambda p: p.stat().st_mtime)
        return None

    def extract_build_error(self, logs: str) -> str:
        """Extract the root cause error from build logs."""
        error_patterns = [
            r"Error: (.+)",
            r"FAILURE: (.+)",
            r"Exception: (.+)",
            r"Caused by: (.+)",
            r"Could not (.+)",
        ]
        for pattern in error_patterns:
            match = re.search(pattern, logs, re.IGNORECASE)
            if match:
                return match.group(1).strip()[:200]
        return "Build failed - see logs for details"

    def get_diagnostic_suggestions(self, logs: str, framework: str) -> List[str]:
        """Generate diagnostic suggestions based on build logs."""
        suggestions = []
        logs_lower = logs.lower()

        if "sdk location" in logs_lower or "sdk.dir" in logs_lower:
            suggestions.append("Set ANDROID_HOME environment variable or create local.properties with sdk.dir")
        if "gradle version" in logs_lower or "gradle wrapper" in logs_lower:
            suggestions.append("Update Gradle wrapper version in gradle-wrapper.properties")
        if "compile sdk" in logs_lower or "compileSdk" in logs_lower:
            suggestions.append("Ensure compileSdkVersion is installed in Android SDK")
        if "min sdk" in logs_lower or "minSdk" in logs_lower:
            suggestions.append("Check minSdkVersion compatibility with target devices")
        if "signing" in logs_lower or "keystore" in logs_lower:
            suggestions.append("Configure signing config for release builds")
        if "dependency" in logs_lower or "conflict" in logs_lower:
            suggestions.append("Resolve dependency version conflicts in build.gradle")
        if framework == "flutter" and "flutter" not in logs_lower:
            suggestions.append("Ensure Flutter SDK is installed and flutter doctor passes")
        if framework == "react-native" and "metro" in logs_lower:
            suggestions.append("Check Metro bundler configuration")

        if not suggestions:
            suggestions.append("Review full build log for specific error details")

        return suggestions


# Singleton instance
build_worker = AndroidBuildWorker()
