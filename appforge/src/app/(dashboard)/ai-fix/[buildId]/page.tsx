"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FileCode,
  RefreshCw,
  Play,
  AlertCircle,
  CheckCircle2,
  Bug,
  Undo2,
  Save,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

interface Patch {
  file_path: string;
  description: string;
  diff: string;
  original_content: string;
  new_content: string;
}

interface AnalyzeResult {
  success: boolean;
  analysis?: string;
  patches?: Patch[];
  error?: string;
  ai_response?: string;
}

export default function AIFixPage({ searchParams }: { searchParams: { buildId?: string } }) {
  const buildId = searchParams.buildId;
  const [analysis, setAnalysis] = useState<AnalyzeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedPatches, setSelectedPatches] = useState<Set<string>>(new Set());
  const [applying, setApplying] = useState(false);
  const [snapshotDir, setSnapshotDir] = useState<string | null>(null);
  const [rebuilding, setRebuilding] = useState(false);
  const [rebuildResult, setRebuildResult] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (buildId) {
      loadAnalysis();
    }
  }, [buildId]);

  const loadAnalysis = async () => {
    setLoading(true);
    try {
      const result = await api.analyzeBuild(buildId);
      setAnalysis(result);
      if (result.patches) {
        result.patches.forEach((p) => setSelectedPatches((prev) => new Set([...prev, p.file_path])));
      }
    } catch (err: any) {
      toast({
        title: "Analysis failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const togglePatch = (filePath: string) => {
    setSelectedPatches((prev) => {
      const next = new Set(prev);
      if (next.has(filePath)) next.delete(filePath);
      else next.add(filePath);
      return next;
    });
  };

  const toggleAll = () => {
    if (analysis?.patches) {
      const allSelected = analysis.patches.every((p) => selectedPatches.has(p.file_path));
      setSelectedPatches(allSelected ? new Set() : new Set(analysis.patches.map((p) => p.file_path)));
    }
  };

  const handleApply = async () => {
    if (!analysis?.patches) return;

    const selected = analysis.patches.filter((p) => selectedPatches.has(p.file_path));
    if (selected.length === 0) {
      toast({ title: "No patches selected", description: "Select at least one patch to apply", variant: "destructive" });
      return;
    }

    setApplying(true);
    try {
      const result = await api.applyPatches(buildId, selected);
      if (result.success) {
        setSnapshotDir(result.snapshot_dir || null);
        toast({
          title: "Patches applied",
          description: result.message,
        });
      } else {
        toast({ title: "Apply failed", description: result.error, variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "Apply failed", description: err.message, variant: "destructive" });
    } finally {
      setApplying(false);
    }
  };

  const handleRollback = async () => {
    if (!snapshotDir) return;
    setApplying(true);
    try {
      const result = await api.rollbackPatches(buildId, snapshotDir);
      if (result.success) {
        setSnapshotDir(null);
        toast({ title: "Rolled back", description: result.message });
        setSelectedPatches(new Set());
      } else {
        toast({ title: "Rollback failed", description: result.error, variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "Rollback failed", description: err.message, variant: "destructive" });
    } finally {
      setApplying(false);
    }
  };

  const handleRebuild = async () => {
    setRebuilding(true);
    try {
      const result = await api.rebuildAfterFix(buildId, "apk");
      setRebuildResult(result);
      if (result.success) {
        toast({ title: "Rebuild successful", description: "Your APK is ready" });
      } else {
        toast({ title: "Rebuild failed", description: result.error, variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "Rebuild failed", description: err.message, variant: "destructive" });
    } finally {
      setRebuilding(false);
    }
  };

  if (!buildId) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-slate-500 dark:text-slate-400">No build ID specified</p>
      </div>
    );
  }

  if (loading && !analysis) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-2">
          <RefreshCw className="w-8 h-8 text-slate-400 animate-spin" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Analyzing build error with AI...</p>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-slate-500 dark:text-slate-400">No analysis data available</p>
      </div>
    );
  }

  if (!analysis.success) {
    return (
      <Card className="border-slate-200 dark:border-slate-800">
        <CardHeader>
          <CardTitle className="font-medium">Analysis Failed</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-600 dark:text-slate-400">{analysis.error}</p>
        </CardContent>
        <CardFooter>
          <Link href="/builds">
            <Button variant="outline">← Back to builds</Button>
          </Link>
        </CardFooter>
      </Card>
    );
  }

  const patches = analysis.patches || [];
  const allSelected = patches.length > 0 && patches.every((p) => selectedPatches.has(p.file_path));

  return (
    <div className="space-y-8" suppressHydrationWarning>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <Link href="/builds">
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to builds
            </Button>
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-4">AI Auto-Fix</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Review and apply AI-proposed fixes for build #{buildId}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={toggleAll}
            variant="outline"
            size="sm"
            className="flex items-center gap-1"
          >
            {allSelected ? "Deselect All" : "Select All"}
          </Button>
        </div>
      </div>

      {/* Analysis Summary */}
      <Card className="border-slate-200 dark:border-slate-800">
        <CardHeader>
          <CardTitle className="font-medium">AI Analysis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-4 border border-slate-100 dark:border-slate-800">
            <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{analysis.analysis}</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="w-3 h-3" />
            <span>{patches.length} patch(es) proposed</span>
          </div>
        </CardContent>
      </Card>

      {/* Patches List */}
      <Card className="border-slate-200 dark:border-slate-800">
        <CardHeader>
          <CardTitle className="font-medium">Proposed Patches</CardTitle>
          <CardDescription>Review each diff before applying.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {patches.length === 0 ? (
            <div className="text-center py-8 text-slate-500 dark:text-slate-400">
              <Bug className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No patches proposed. The AI could not determine a fix.</p>
            </div>
          ) : (
            patches.map((patch) => {
              const isSelected = selectedPatches.has(patch.file_path);
              return (
                <Card key={patch.file_path} className="border-slate-200 dark:border-slate-800 overflow-hidden">
                  <CardHeader className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 cursor-pointer" onClick={(e) => {
                    if (!(e.target as HTMLElement).closest('input[type="checkbox"]')) {
                      togglePatch(patch.file_path);
                    }
                  }}>
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => togglePatch(patch.file_path)}
                        className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500"
                      />
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{patch.file_path}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{patch.description}</p>
                      </div>
                    </div>
                    <Badge variant={isSelected ? "default" : "outline"}>
                      {isSelected ? "Selected" : "Skip"}
                    </Badge>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="bg-slate-950 rounded-lg p-4 overflow-x-auto max-h-96">
                      <pre className="text-xs font-mono text-slate-400 leading-relaxed whitespace-pre-wrap">
                        {patch.diff || "No diff available"}
                      </pre>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </CardContent>
        <CardFooter className="flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {selectedPatches.size} of {patches.length} patches selected
          </span>
          <div className="flex gap-2">
            <Button
              onClick={handleRollback}
              disabled={!snapshotDir}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Undo2 className="w-4 h-4" />
              Rollback
            </Button>
            <Button
              onClick={handleApply}
              disabled={applying || selectedPatches.size === 0}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/20"
            >
              {applying ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Apply Selected
            </Button>
          </div>
        </CardFooter>
      </Card>

      {/* Rebuild Section */}
      {snapshotDir && (
        <Card className="border-slate-200 dark:border-slate-800 bg-amber-50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-800/50">
          <CardHeader className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <CardTitle className="font-medium">Rebuild After Fix</CardTitle>
            </div>
            <Badge variant="outline">Patches applied</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Patches have been applied to your source files. Rebuild to generate a new APK/AAB with the fixes.
            </p>
            <Button
              onClick={handleRebuild}
              disabled={rebuilding}
              className="w-full bg-amber-600 hover:bg-amber-700 font-medium shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
            >
              {rebuilding ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              Rebuild APK
            </Button>
          </CardContent>
          {rebuildResult && (
            <CardFooter className="border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <Badge variant={rebuildResult.success ? "default" : "destructive"}>
                  {rebuildResult.status}
                </Badge>
                {rebuildResult.error && (
                  <span className="text-xs text-red-600 dark:text-red-400">{rebuildResult.error}</span>
                )}
              </div>
            </CardFooter>
          )}
        </Card>
      )}
    </div>
  );
}
