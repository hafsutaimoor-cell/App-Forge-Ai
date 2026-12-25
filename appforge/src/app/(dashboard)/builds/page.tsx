"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  Activity,
  Download,
  Play,
  Clock,
  RefreshCw,
  FileCode,
  Smartphone,
  Bug,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

const statusConfig: Record<string, { variant: string; label: string }> = {
  success: { variant: "default", label: "Success" },
  failed: { variant: "destructive", label: "Failed" },
  running: { variant: "secondary", label: "Running" },
  pending: { variant: "outline", label: "Pending" },
};

export default function BuildsPage() {
  const [builds, setBuilds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [qaRunning, setQaRunning] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  useEffect(() => {
    loadBuilds();
  }, []);

  const loadBuilds = async () => {
    try {
      const data = await api.listBuilds();
      setBuilds(data);
    } catch (err: any) {
      toast({
        title: "Failed to load builds",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const runQATests = async (buildId: string) => {
    setQaRunning((prev) => new Set([...prev, buildId]));
    try {
      const result = await api.runQATests(buildId);
      toast({
        title: "QA tests completed",
        description: `${result.tests_passed}/${result.tests_total} tests passed`,
      });
      loadBuilds();
    } catch (err: any) {
      toast({
        title: "QA tests failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setQaRunning((prev) => {
        const next = new Set(prev);
        next.delete(buildId);
        return next;
      });
    }
  };

  return (
    <div className="space-y-8" suppressHydrationWarning>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Builds</h1>
          <p className="text-slate-600 dark:text-slate-400">View and manage your build history.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/upload">
            <Button className="bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 flex items-center gap-2">
              <Play className="w-4 h-4" />
              New build
            </Button>
          </Link>
          <Button
            variant="outline"
            onClick={loadBuilds}
            disabled={loading}
            className="flex items-center gap-2"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-8 md:grid-cols-12">
        <div className="md:col-span-9 lg:col-span-10">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <CardTitle className="font-medium">Build history</CardTitle>
              <CardDescription>All your recent builds with status and output details.</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <div className="flex flex-col items-center gap-2">
                    <Clock className="w-8 h-8 text-slate-400 animate-spin" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">Loading builds...</p>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="pb-3 font-medium">Build ID</th>
                        <th className="pb-3 font-medium">Project</th>
                        <th className="pb-3 font-medium">Framework</th>
                        <th className="pb-3 font-medium">Status</th>
                        <th className="pb-3 font-medium">Output</th>
                        <th className="pb-3 font-medium">Size</th>
                        <th className="pb-3 font-medium">Duration</th>
                        <th className="pb-3 font-medium">Date</th>
                        <th className="pb-3 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {builds.map((build) => {
                        const cfg = statusConfig[build.status];
                        return (
                          <tr key={build.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                            <td className="py-3 font-mono text-xs text-slate-600 dark:text-slate-400">{build.id}</td>
                            <td className="py-3 text-slate-900 dark:text-slate-100 font-medium">{build.project}</td>
                            <td className="py-3 text-slate-600 dark:text-slate-400">{build.framework}</td>
                            <td className="py-3">
                              <Badge variant={cfg.variant}>{cfg.label}</Badge>
                            </td>
                            <td className="py-3 text-slate-600 dark:text-slate-400">{build.output}</td>
                            <td className="py-3 text-slate-600 dark:text-slate-400">{build.size}</td>
                            <td className="py-3 text-slate-600 dark:text-slate-400">{build.duration}</td>
                            <td className="py-3 text-slate-500 dark:text-slate-400 text-xs">{build.date}</td>
                            <td className="py-3">
                              <div className="flex items-center gap-2">
                                <Link href={`/builds/${build.id}`} className="p-2 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors" title="View logs">
                                  <Activity className="w-4 h-4" />
                                </Link>
                                {build.status === "success" && (
                                  <Link href={`/downloads/${build.id}`} className="p-2 text-slate-400 hover:text-green-600 dark:hover:text-green-400 transition-colors" title="Download">
                                    <Download className="w-4 h-4" />
                                  </Link>
                                )}
                                <Link href={`/ai-fix/${build.id}`} className="p-2 text-slate-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors" title="AI diagnostics & fixes">
                                  <Bug className="w-4 h-4" />
                                </Link>
                                {build.status === "success" && (
                                  <button
                                    onClick={() => runQATests(build.id)}
                                    disabled={qaRunning.has(build.id)}
                                    className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors" title="Run QA tests"
                                  >
                                    {qaRunning.has(build.id) ? (
                                      <RefreshCw className="w-4 h-4 animate-spin" />
                                    ) : (
                                      <ShieldCheck className="w-4 h-4" />
                                    )}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-3 lg:col-span-2">
          <Card className="border-slate-200 dark:border-slate-800 h-full">
            <CardHeader>
              <CardTitle className="font-medium">Build status</CardTitle>
              <CardDescription>Current build worker availability.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Build worker</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Linux container • Android SDK</p>
                  </div>
                  <Badge variant="default">Online</Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Queue</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {builds.filter((b) => b.status === "pending").length} waiting
                    </p>
                  </div>
                  <Badge variant="secondary">{builds.filter((b) => b.status === "pending").length}</Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Free tier limit</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">10 builds / month</p>
                  </div>
                  <Badge variant="outline">{builds.length} used</Badge>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <CardTitle className="text-sm font-medium mb-3">Supported frameworks</CardTitle>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                    <Smartphone className="w-3 h-3" />
                  </div>
                  <span className="text-xs text-slate-600 dark:text-slate-400">Native Android</span>
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                    <FileCode className="w-3 h-3" />
                  </div>
                  <span className="text-xs text-slate-600 dark:text-slate-400">Flutter</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
                    <FileCode className="w-3 h-3" />
                  </div>
                  <span className="text-xs text-slate-600 dark:text-slate-400">React Native</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
