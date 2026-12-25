"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  BarChart3,
  CheckCircle2,
  AlertCircle,
  Clock,
  Download,
  FileText,
  Smartphone,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

const statusConfig: Record<string, { variant: string; label: string }> = {
  passed: { variant: "default", label: "Passed" },
  failed: { variant: "destructive", label: "Failed" },
  running: { variant: "secondary", label: "Running" },
};

const riskConfig: Record<string, { variant: string; label: string }> = {
  low: { variant: "default", label: "Low" },
  medium: { variant: "secondary", label: "Medium" },
  high: { variant: "destructive", label: "High" },
};

export default function ReportsPage() {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const data = await api.listReports();
      setReports(data);
    } catch (err: any) {
      toast({
        title: "Failed to load reports",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8" suppressHydrationWarning>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Test reports</h1>
          <p className="text-slate-600 dark:text-slate-400">Review QA test results and store-readiness checks.</p>
        </div>
        <Link href="/dashboard">
          <Button variant="outline">← Back to dashboard</Button>
        </Link>
      </div>

      <div className="grid gap-8 md:grid-cols-12">
        <div className="md:col-span-9 lg:col-span-10">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <CardTitle className="font-medium">QA test results</CardTitle>
              <CardDescription>Automated test evidence from emulator runs.</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <div className="flex flex-col items-center gap-2">
                    <Clock className="w-8 h-8 text-slate-400 animate-spin" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">Loading reports...</p>
                  </div>
                </div>
              ) : reports.length === 0 ? (
                <div className="text-center py-10 text-slate-500 dark:text-slate-400">
                  <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No test reports yet. Build an app first.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="pb-3 font-medium">Report ID</th>
                        <th className="pb-3 font-medium">Project</th>
                        <th className="pb-3 font-medium">Build</th>
                        <th className="pb-3 font-medium">Status</th>
                        <th className="pb-3 font-medium">Tests</th>
                        <th className="pb-3 font-medium">Duration</th>
                        <th className="pb-3 font-medium">Risk</th>
                        <th className="pb-3 font-medium">Date</th>
                        <th className="pb-3 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports.map((report) => {
                        const cfg = statusConfig[report.status];
                        const rcfg = riskConfig[report.risk];
                        return (
                          <tr key={report.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                            <td className="py-3 font-mono text-xs text-slate-600 dark:text-slate-400">{report.id}</td>
                            <td className="py-3 text-slate-900 dark:text-slate-100 font-medium">{report.project}</td>
                            <td className="py-3 text-slate-600 dark:text-slate-400">{report.build}</td>
                            <td className="py-3">
                              <Badge variant={cfg.variant}>{cfg.label}</Badge>
                            </td>
                            <td className="py-3 text-slate-600 dark:text-slate-400">{report.tests}</td>
                            <td className="py-3 text-slate-600 dark:text-slate-400">{report.duration}</td>
                            <td className="py-3">
                              <Badge variant={rcfg.variant}>{rcfg.label}</Badge>
                            </td>
                            <td className="py-3 text-slate-500 dark:text-slate-400 text-xs">{report.date}</td>
                            <td className="py-3">
                              <Link href={`/reports/${report.id}`} className="p-2 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors" title="View report">
                                <FileText className="w-4 h-4" />
                              </Link>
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

          <Card className="border-slate-200 dark:border-slate-800 mt-6">
            <CardHeader>
              <CardTitle className="font-medium">What's tested</CardTitle>
              <CardDescription>
                Automated user journeys verified on Android emulators.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  App installation and launch
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  Key user flows (tap, swipe, type)
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  Crash detection and log capture
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  Screenshot evidence for each step
                </div>
              </div>
              <Separator />
              <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-4">
                <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mb-2" />
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  <strong>Two-minute Quick Audit:</strong> Fast first-pass check, not full multi-day QA. Deeper tests take longer.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-3 lg:col-span-2">
          <Card className="border-slate-200 dark:border-slate-800 h-full">
            <CardHeader>
              <CardTitle className="font-medium">Quick stats</CardTitle>
              <CardDescription>This month's QA summary.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Tests run</span>
                  <span className="text-lg font-bold text-slate-900 dark:text-white">{reports.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Passed</span>
                  <span className="text-lg font-bold text-green-600 dark:text-green-400">{reports.filter((r) => r.status === "passed").length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Failed</span>
                  <span className="text-lg font-bold text-orange-600 dark:text-orange-400">{reports.filter((r) => r.status === "failed").length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600 dark:text-slate-400">Blocked</span>
                  <span className="text-lg font-bold text-slate-500 dark:text-slate-400">{reports.filter((r) => r.status === "blocked").length}</span>
                </div>
              </div>
              <Separator />
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Store readiness</p>
                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2">
                  <div className="bg-indigo-600 h-full rounded-full w-[85%]" />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">85% ready for submission</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
