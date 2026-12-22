"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  FileCode,
  Smartphone,
  ArrowRight,
  Clock,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

const icons: Record<string, typeof LayoutDashboard> = {
  flutter: FileCode,
  native: Smartphone,
  "react-native": FileCode,
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const data = await api.listProjects();
      setProjects(data);
    } catch (err: any) {
      toast({
        title: "Failed to load projects",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Projects</h1>
          <p className="text-slate-600 dark:text-slate-400">Manage your app projects and build history.</p>
        </div>
        <Link href="/dashboard">
          <Button variant="outline">← Back to dashboard</Button>
        </Link>
      </div>

      <div className="grid gap-8 md:grid-cols-12">
        <div className="md:col-span-9 lg:col-span-10">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <CardTitle className="font-medium">Your projects</CardTitle>
              <CardDescription>All your uploaded projects with build counts and status.</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <div className="flex flex-col items-center gap-2">
                    <Clock className="w-8 h-8 text-slate-400 animate-spin" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">Loading projects...</p>
                  </div>
                </div>
              ) : projects.length === 0 ? (
                <div className="text-center py-10 text-slate-500 dark:text-slate-400">
                  <LayoutDashboard className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No projects yet. Upload your first project.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {projects.map((project) => {
                    const statusConfig: Record<string, { variant: string; label: string }> = {
                      active: { variant: "default", label: "Active" },
                      archived: { variant: "secondary", label: "Archived" },
                    };
                    const cfg = statusConfig[project.status];
                    const Icon = icons[project.framework.toLowerCase()] || LayoutDashboard;
                    return (
                      <Card key={project.id} className="border-slate-100 dark:border-slate-800/50 p-4">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                              <Icon className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{project.name}</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">{project.framework}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <Badge variant={cfg.variant} className="text-xs">
                              {cfg.label}
                            </Badge>
                            <span className="text-slate-600 dark:text-slate-400">{project.builds} builds</span>
                            <span className="text-slate-500 dark:text-slate-500/50">{project.lastBuild}</span>
                          </div>
                          <Link href={`/projects/${project.id}`} className="text-indigo-600 dark:text-indigo-400 text-sm font-medium hover:underline flex items-center gap-1">
                            View details <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-3 lg:col-span-2">
          <Card className="border-slate-200 dark:border-slate-800 h-full">
            <CardHeader>
              <CardTitle className="font-medium">Project limits</CardTitle>
              <CardDescription>Free tier project allowances.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Active projects</span>
                  <Badge variant="secondary">{projects.filter((p) => p.status === "active").length} / 5</Badge>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2">
                  <div className="bg-indigo-600 h-full rounded-full w-[{Math.min(projects.length / 5, 1) * 100}%]" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Total builds</span>
                  <span className="text-sm text-slate-900 dark:text-slate-100 font-medium">
                    {projects.reduce((sum, p) => sum + (p.builds || 0), 0)}
                  </span>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <CardTitle className="text-sm font-medium mb-2">Upgrade to Pro</CardTitle>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                  Unlimited projects, 50 builds/month, priority build queue.
                </p>
                <Button className="w-full h-10 text-sm bg-indigo-600 hover:bg-indigo-700">
                  Upgrade
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
