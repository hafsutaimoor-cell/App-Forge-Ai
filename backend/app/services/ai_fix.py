import os
import re
import json
import shutil
import difflib
from pathlib import Path
from typing import Optional, Dict, Any, List
from dataclasses import dataclass, field
from datetime import datetime
from app.services.build_worker import WORKSPACE_DIR, BUILDS_DIR
from app.services.ai_adapter import get_ai_adapter, AIResponse
from app import models
from app.database import SessionLocal


@dataclass
class Patch:
    file_path: str
    original_content: str
    new_content: str
    diff: str
    description: str


@dataclass
class AIFixResult:
    build_id: str
    success: bool
    patches: List[Patch] = field(default_factory=list)
    error: Optional[str] = None
    ai_response: Optional[str] = None
    snapshot_dir: Optional[str] = None


class AIFixService:
    """AI-powered build error diagnosis and auto-fix with diff review and rollback."""

    def __init__(self):
        self.snapshots_dir = Path("./snapshots")
        self.snapshots_dir.mkdir(parents=True, exist_ok=True)

    def analyze_build_error(
        self, build_id: str, user_id: int = 1
    ) -> Dict[str, Any]:
        """Analyze build logs and propose AI fixes."""
        db = SessionLocal()
        try:
            build = (
                db.query(models.Build)
                .filter(models.Build.build_id == build_id)
                .first()
            )
            if not build:
                return {"success": False, "error": "Build not found"}

            if build.status == "success":
                return {
                    "success": True,
                    "message": "Build succeeded - no fixes needed",
                    "patches": [],
                }

            logs = build.logs or ""
            framework = build.project.framework if build.project else "unknown"

            # Create snapshot of original project
            project_id = build.project_id
            project = db.query(models.Project).filter(models.Project.id == project_id).first()
            if not project or not project.zip_path:
                return {"success": False, "error": "Project not found"}

            # Extract project if not already extracted
            project_path = self._ensure_extracted(project_id, project.zip_path)

            # Get AI adapter
            adapter = get_ai_adapter(user_id)
            if not adapter:
                return {
                    "success": False,
                    "error": "No AI provider connected. Please configure AI in settings.",
                    "patches": [],
                }

            # Build prompt for AI
            system_prompt = """You are an expert Android build engineer. Analyze the build error logs below and propose MINIMAL code fixes.

Rules:
1. Only suggest changes to actual source files (not build system files unless necessary)
2. Each fix must be minimal and targeted
3. Provide the full original file content and the full new file content for each change
4. Explain WHY each change is needed
5. Format your response as JSON with this structure:
{
  "analysis": "brief explanation of the root cause",
  "patches": [
    {
      "file_path": "relative/path/to/file",
      "description": "what this fix does",
      "new_content": "FULL new file content"
    }
  ]
}

Only include files that actually need changes. If you cannot determine the fix, return empty patches array."""

            user_prompt = f"""Framework: {framework}

Build logs:
{logs}

Please analyze the error and propose minimal fixes. Return JSON only."""

            # Call AI
            import asyncio
            try:
                loop = asyncio.new_event_loop()
                asyncio.set_event_loop(loop)
                ai_response: AIResponse = loop.run_until_complete(
                    adapter.generate(user_prompt, system_prompt)
                )
                loop.close()
            except Exception as e:
                return {"success": False, "error": f"AI call failed: {str(e)}", "patches": []}

            if not ai_response.success:
                return {
                    "success": False,
                    "error": f"AI provider error: {ai_response.error}",
                    "patches": [],
                }

            # Parse AI response
            try:
                # Try to extract JSON from response
                content = ai_response.content.strip()
                # Remove markdown code blocks if present
                if content.startswith("```json"):
                    content = content[7:]
                if content.startswith("```"):
                    content = content[3:]
                if content.endswith("```"):
                    content = content[:-3]

                parsed = json.loads(content)
                analysis = parsed.get("analysis", "")
                raw_patches = parsed.get("patches", [])
            except (json.JSONDecodeError, Exception):
                # Fallback: treat entire response as analysis
                analysis = ai_response.content
                raw_patches = []

            # Build Patch objects with diffs
            patches = []
            for p in raw_patches:
                file_path = p.get("file_path", "")
                new_content = p.get("new_content", "")
                description = p.get("description", "")

                if not file_path or not new_content:
                    continue

                full_path = project_path / file_path
                original_content = ""
                if full_path.exists():
                    try:
                        original_content = full_path.read_text(encoding="utf-8")
                    except Exception:
                        original_content = ""

                diff = self._generate_diff(original_content, new_content, file_path)

                patches.append(
                    Patch(
                        file_path=file_path,
                        original_content=original_content,
                        new_content=new_content,
                        diff=diff,
                        description=description,
                    )
                )

            return {
                "success": True,
                "analysis": analysis,
                "patches": [
                    {
                        "file_path": p.file_path,
                        "description": p.description,
                        "diff": p.diff,
                        "original_content": p.original_content,
                        "new_content": p.new_content,
                    }
                    for p in patches
                ],
                "ai_response": ai_response.content,
            }

        finally:
            db.close()

    def apply_patches(
        self, build_id: str, patches: List[Dict[str, Any]], user_id: int = 1
    ) -> Dict[str, Any]:
        """Apply approved patches to the project and create a snapshot for rollback."""
        db = SessionLocal()
        try:
            build = (
                db.query(models.Build)
                .filter(models.Build.build_id == build_id)
                .first()
            )
            if not build:
                return {"success": False, "error": "Build not found"}

            project_id = build.project_id
            project = db.query(models.Project).filter(models.Project.id == project_id).first()
            if not project or not project.zip_path:
                return {"success": False, "error": "Project not found"}

            project_path = self._ensure_extracted(project_id, project.zip_path)

            # Create snapshot directory for rollback
            snapshot_dir = self.snapshots_dir / f"{build_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
            snapshot_dir.mkdir(parents=True, exist_ok=True)

            applied = []
            for patch_data in patches:
                file_path = patch_data["file_path"]
                new_content = patch_data["new_content"]

                full_path = project_path / file_path

                # Save original to snapshot
                if full_path.exists():
                    try:
                        orig = full_path.read_text(encoding="utf-8")
                        snapshot_file = snapshot_dir / file_path
                        snapshot_file.parent.mkdir(parents=True, exist_ok=True)
                        snapshot_file.write_text(orig, encoding="utf-8")
                    except Exception:
                        pass

                # Write new content
                full_path.parent.mkdir(parents=True, exist_ok=True)
                full_path.write_text(new_content, encoding="utf-8")
                applied.append(file_path)

            return {
                "success": True,
                "applied": applied,
                "snapshot_dir": str(snapshot_dir),
                "message": f"Applied {len(applied)} patch(es)",
            }

        except Exception as e:
            return {"success": False, "error": str(e)}
        finally:
            db.close()

    def rollback(self, build_id: str, snapshot_dir: str, user_id: int = 1) -> Dict[str, Any]:
        """Rollback patches by restoring original files from snapshot."""
        db = SessionLocal()
        try:
            build = (
                db.query(models.Build)
                .filter(models.Build.build_id == build_id)
                .first()
            )
            if not build:
                return {"success": False, "error": "Build not found"}

            project_id = build.project_id
            project = db.query(models.Project).filter(models.Project.id == project_id).first()
            if not project or not project.zip_path:
                return {"success": False, "error": "Project not found"}

            project_path = self._ensure_extracted(project_id, project.zip_path)
            snapshot_path = Path(snapshot_dir)

            if not snapshot_path.exists():
                return {"success": False, "error": "Snapshot directory not found"}

            restored = []
            for snapshot_file in snapshot_path.rglob("*"):
                if snapshot_file.is_file():
                    relative = snapshot_file.relative_to(snapshot_path)
                    target = project_path / relative
                    try:
                        content = snapshot_file.read_text(encoding="utf-8")
                        target.write_text(content, encoding="utf-8")
                        restored.append(str(relative))
                    except Exception:
                        pass

            return {
                "success": True,
                "restored": restored,
                "message": f"Rolled back {len(restored)} file(s)",
            }

        except Exception as e:
            return {"success": False, "error": str(e)}
        finally:
            db.close()

    def rebuild_after_fix(
        self, build_id: str, build_type: str = "apk", user_id: int = 1
    ) -> Dict[str, Any]:
        """Rebuild the project after patches have been applied."""
        from app.services.build_worker import build_worker

        db = SessionLocal()
        try:
            build = (
                db.query(models.Build)
                .filter(models.Build.build_id == build_id)
                .first()
            )
            if not build:
                return {"success": False, "error": "Build not found"}

            project_id = build.project_id
            project = db.query(models.Project).filter(models.Project.id == project_id).first()
            if not project or not project.zip_path:
                return {"success": False, "error": "Project not found"}

            project_path = self._ensure_extracted(project_id, project.zip_path)

            # Run build
            result = build_worker.run_build(project_path, build_type, f"{build_id}-fix")

            # Update build record
            build.status = result.status
            build.output_path = result.output_path
            build.file_size = result.file_size
            build.logs = result.logs
            build.duration = result.duration
            db.commit()

            return {
                "success": result.status == "success",
                "status": result.status,
                "logs": result.logs,
                "error": result.error,
                "output_path": result.output_path,
            }

        except Exception as e:
            return {"success": False, "error": str(e)}
        finally:
            db.close()

    def _ensure_extracted(self, project_id: int, zip_path: str) -> Path:
        """Ensure project is extracted to workspace, return project path.
        If already extracted, use existing workspace (preserves applied patches)."""
        from app.services.build_worker import build_worker, WORKSPACE_DIR

        project_dir = WORKSPACE_DIR / f"project_{project_id}"
        if project_dir.exists():
            # Find the actual project root (same logic as build_worker)
            gradle_files = list(project_dir.rglob("build.gradle")) + list(project_dir.rglob("build.gradle.kts"))
            if gradle_files:
                return gradle_files[0].parent
            pubspec = list(project_dir.rglob("pubspec.yaml"))
            if pubspec:
                return pubspec[0].parent
            return project_dir

        # First time: extract from ZIP
        return build_worker.extract_project(zip_path, project_id)

    def _generate_diff(self, original: str, new: str, file_path: str) -> str:
        """Generate unified diff between original and new content."""
        original_lines = original.splitlines(keepends=True) if original else []
        new_lines = new.splitlines(keepends=True) if new else []

        diff = difflib.unified_diff(
            original_lines,
            new_lines,
            fromfile=f"a/{file_path}",
            tofile=f"b/{file_path}",
            lineterm="",
        )

        return "".join(diff) if diff else "No changes"


# Singleton instance
ai_fix_service = AIFixService()
