"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Smartphone,
  Layers,
  Upload,
  Download,
  Zap,
  ShieldCheck,
  AlertCircle,
  Info,
  Play,
  FileCode,
  Clock,
  Activity,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";
import { useRouter } from "next/navigation";

const frameworks = [
  { value: "flutter", label: "Flutter", icon: Layers },
  { value: "native", label: "Native Android (Java/Kotlin)", icon: Smartphone },
  { value: "react-native", label: "React Native", icon: FileCode },
];

const buildTypes = [
  { value: "apk", label: "APK (Android Package)" },
  { value: "aab", label: "AAB (Android App Bundle)" },
];

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [framework, setFramework] = useState("flutter");
  const [buildType, setBuildType] = useState("apk");
  const [uploading, setUploading] = useState(false);
  const [building, setBuilding] = useState(false);
  const [buildResult, setBuildResult] = useState<any>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();
  const { toast: showToast } = useToast();

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsAuthenticated(!!token);
    if (!token) {
      router.push("/login");
    }
  }, [router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) setFile(e.target.files[0]);
  };

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setBuilding(false);
    setBuildResult(null);

    try {
      const project = await api.createProject({
        name: file.name.replace(".zip", ""),
        framework,
        file,
      });

      showToast({
        title: "Project uploaded",
        description: `${file.name} uploaded successfully`,
      });

      // Start build
      const build = await api.createBuild(project.id, buildType);
      setBuilding(true);

      // Poll build status
      const pollBuild = async () => {
        const buildData = await api.getBuild(build.build_id);
        setBuildResult(buildData);

        if (buildData.status === "success" || buildData.status === "failed") {
          setBuilding(false);
          if (buildData.status === "success") {
            showToast({
              title: "Build successful!",
              description: "Your APK/AAB is ready to download",
            });
          } else {
            showToast({
              title: "Build failed",
              description: "Check diagnostics for details",
              variant: "destructive",
            });
          }
          return;
        }

        setTimeout(pollBuild, 3000);
      };

      pollBuild();
    } catch (err: any) {
      setUploading(false);
      showToast({
        title: "Upload failed",
        description: err.message || "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8" suppressHydrationWarning>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Upload Code</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Upload your Android project ZIP to start building APK/AAB files.
          </p>
        </div>
        <Link href="/dashboard">
          <Button variant="outline">← Back to dashboard</Button>
        </Link>
      </div>

      <div className="grid gap-8 md:grid-cols-12">
        <div className="md:col-span-8 lg:col-span-7">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <CardTitle className="font-medium">Upload project</CardTitle>
              <CardDescription>
                Select a ZIP file containing your Android project. Max 100MB.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleUpload} className="space-y-4">
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-8 text-center hover:border-indigo-200 dark:hover:border-indigo-800 transition-colors cursor-pointer relative group">
                  <input
                    type="file"
                    accept=".zip"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="flex flex-col items-center gap-3">
                    <Upload className="w-10 h-10 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
                    {file ? (
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{file.name}</div>
                    ) : (
                      <div className="text-sm text-slate-500 dark:text-slate-400">
                        Click to upload or drag and drop
                      </div>
                    )}
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "ZIP only, max 100MB"}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>Framework</Label>
                  <Select
                    value={framework}
                    onValueChange={setFramework}
                    className="w-full"
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {frameworks.map((fw) => (
                        <SelectItem key={fw.value} value={fw.value}>
                          {fw.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <Label>Build output</Label>
                  <Select
                    value={buildType}
                    onValueChange={setBuildType}
                    className="w-full"
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {buildTypes.map((bt) => (
                        <SelectItem key={bt.value} value={bt.value}>
                          {bt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  type="submit"
                  className="w-full h-12 bg-indigo-600 hover:bg-indigo-700 font-medium shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2"
                  disabled={!file || uploading || building}
                >
                  {building ? (
                    <>
                      <Clock className="w-4 h-4 animate-spin" />
                      Building...
                    </>
                  ) : uploading ? (
                    <>
                      <Zap className="w-4 h-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Start build
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {buildResult && (
            <Card className="border-slate-200 dark:border-slate-800 mt-6">
              <CardHeader>
                <CardTitle className="font-medium">Build Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Badge
                    variant={
                      buildResult.status === "success"
                        ? "default"
                        : buildResult.status === "failed"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {buildResult.status}
                  </Badge>
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    {buildResult.framework} • {buildResult.build_type?.toUpperCase() || "APK"}
                  </span>
                </div>

                {buildResult.duration && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">Duration</span>
                    <span className="text-slate-900 dark:text-slate-100 font-mono">{buildResult.duration}</span>
                  </div>
                )}

                {buildResult.error && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-red-800 dark:text-red-400 mb-1">Error</h4>
                    <p className="text-xs text-red-600 dark:text-red-300">{buildResult.error}</p>
                  </div>
                )}

                {buildResult.logs && (
                  <details className="border border-slate-200 dark:border-slate-800 rounded-lg">
                    <summary className="p-3 cursor-pointer text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800">
                      View build logs
                      <Activity className="w-4 h-4 inline ml-2" />
                    </summary>
                    <pre className="p-3 text-xs font-mono text-slate-500 dark:text-slate-400 overflow-x-auto max-h-64">
                      {buildResult.logs}
                    </pre>
                  </details>
                )}
              </CardContent>
              <CardFooter>
                {buildResult.status === "success" && buildResult.output_path && (
                  <Button
                    asChild
                    className="w-full bg-indigo-600 hover:bg-indigo-700"
                  >
                    <Link href={`/downloads`}>
                      <Download className="w-4 h-4 mr-2" />
                      Download Build
                    </Link>
                  </Button>
                )}
                {buildResult.status === "failed" && (
                  <Button
                    onClick={() => {}}
                    className="w-full bg-white border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <AlertCircle className="w-4 h-4 mr-2" />
                    View Diagnostics
                  </Button>
                )}
              </CardFooter>
            </Card>
          )}
        </div>

        <div className="md:col-span-4 lg:col-span-5">
          <Card className="border-slate-200 dark:border-slate-800 h-full">
            <CardHeader>
              <CardTitle className="font-medium">How it works</CardTitle>
              <CardDescription>
                Your code is built in an isolated cloud worker.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Isolated build</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Your project compiles in a disposable Linux container with Android SDK and Gradle.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Secure sandbox</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Untrusted code runs with strict CPU, memory and network controls.
                  </p>
                </div>
              </div>
              <Separator />
              <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-4">
                <Info className="w-4 h-4 text-slate-500 dark:text-slate-400 mb-2" />
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Free tier: 10 builds/month, 10-minute timeout per build. Android only.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
