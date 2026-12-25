"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Activity,
  ArrowUpRight,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Clock,
  BarChart3,
  Settings,
  Home,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalProjects: 0,
    buildsThisWeek: 0,
    successful: 0,
    failed: 0,
  });
  const [recentBuilds, setRecentBuilds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsAuthenticated(!!token);
    loadData();
  }, []);

  const loadData = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      const [projects, builds] = await Promise.all([
        api.listProjects().catch(() => []),
        api.listBuilds().catch(() => []),
      ]);

      const successful = builds.filter((b: any) => b.status === "success").length;
      const failed = builds.filter((b: any) => b.status === "failed").length;

      setStats({
        totalProjects: projects.length,
        buildsThisWeek: builds.length,
        successful,
        failed,
      });
      setRecentBuilds(builds.slice(0, 4));
    } catch (err: any) {
      toast({
        title: "Failed to load dashboard",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64" suppressHydrationWarning>
        <Clock className="w-8 h-8 text-slate-400 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4" suppressHydrationWarning>
        <Home className="w-12 h-12 text-slate-400 mb-4" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Please sign in</h1>
        <p className="text-slate-600 dark:text-slate-400 mb-6">You need to sign in to access the dashboard.</p>
        <Link href="/login" className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8" suppressHydrationWarning>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
          <p className="text-slate-600 dark:text-slate-400">Welcome back. Here's what's happening with your builds.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/upload">
            <Button className="bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 flex items-center gap-2">
              <Upload className="w-4 h-4" />
              New Build
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Projects"
          value={stats.totalProjects}
          change="Unlimited builds"
          icon={BarChart3}
          color="text-indigo-600"
          bg="bg-indigo-50 dark:bg-indigo-900/20"
        />
        <StatCard
          title="Builds This Week"
          value={stats.buildsThisWeek}
          change="+8 vs last week"
          icon={Activity}
          color="text-blue-600"
          bg="bg-blue-50 dark:bg-blue-900/20"
        />
        <StatCard
          title="Successful"
          value={stats.successful}
          change="75% success rate"
          icon={CheckCircle2}
          color="text-green-600"
          bg="bg-green-50 dark:bg-green-900/20"
        />
        <StatCard
          title="Failed"
          value={stats.failed}
          change="-2 vs last week"
          icon={AlertTriangle}
          color="text-orange-600"
          bg="bg-orange-50 dark:bg-orange-900/20"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-8 lg:col-span-9">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-medium">Recent builds</CardTitle>
              <Link href="/builds" className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent>
              {recentBuilds.length === 0 ? (
                <div className="text-center py-10 text-slate-500 dark:text-slate-400">
                  <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No builds yet. Start your first build.</p>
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
                        <th className="pb-3 font-medium">Time</th>
                        <th className="pb-3 font-medium">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentBuilds.map((build) => {
                        const cfg = statusConfigMap[build.status];
                        return (
                          <tr key={build.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                            <td className="py-3 font-mono text-xs text-slate-600 dark:text-slate-400">{build.id}</td>
                            <td className="py-3 text-slate-900 dark:text-slate-100 font-medium">{build.project}</td>
                            <td className="py-3 text-slate-600 dark:text-slate-400">{build.framework}</td>
                            <td className="py-3">
                              <Badge variant={cfg.variant}>{cfg.label}</Badge>
                            </td>
                            <td className="py-3 text-slate-600 dark:text-slate-400">{build.output}</td>
                            <td className="py-3 text-slate-600 dark:text-slate-400">{build.duration}</td>
                            <td className="py-3 text-slate-500 dark:text-slate-400 text-xs">{build.date}</td>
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

        <div className="md:col-span-4 lg:col-span-3">
          <Card className="border-slate-200 dark:border-slate-800 h-full">
            <CardHeader>
              <CardTitle className="font-medium">Quick actions</CardTitle>
              <CardDescription>Get started with your next build</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link href="/upload" className="flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <Upload className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">Upload project ZIP</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">ZIP, max 100MB</p>
                </div>
                <ArrowUpRight className="ml-auto w-4 h-4 text-slate-400" />
              </Link>
              <Link href="/ai-settings" className="flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <Settings className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">Configure AI provider</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">OpenAI, Claude, Gemini & more</p>
                </div>
                <ArrowUpRight className="ml-auto w-4 h-4 text-slate-400" />
              </Link>
              <Link href="/downloads" className="flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <Download className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">Download builds</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">APK, AAB and reports</p>
                </div>
                <ArrowUpRight className="ml-auto w-4 h-4 text-slate-400" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

const statusConfigMap: Record<string, { variant: string; label: string }> = {
  success: { variant: "default", label: "Success" },
  failed: { variant: "destructive", label: "Failed" },
  running: { variant: "secondary", label: "Running" },
  pending: { variant: "outline", label: "Pending" },
};

function StatCard({
  title,
  value,
  change,
  icon: Icon,
  color,
  bg,
}: {
  title: string;
  value: number | string;
  change: string;
  icon: any;
  color: string;
  bg: string;
}) {
  return (
    <Card className={`border-slate-200 dark:border-slate-800 hover:shadow-md transition-shadow`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</CardTitle>
        <Icon className={`w-5 h-5 ${color}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-slate-900 dark:text-white">{value}</div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{change}</p>
      </CardContent>
    </Card>
  );
}
