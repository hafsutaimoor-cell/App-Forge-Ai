"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Download,
  FileCode,
  AlertTriangle,
  Clock,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

export default function DownloadsPage() {
  const [downloads, setDownloads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadDownloads();
  }, []);

  const loadDownloads = async () => {
    try {
      const data = await api.listDownloads();
      setDownloads(data);
    } catch (err: any) {
      toast({
        title: "Failed to load downloads",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (url: string) => {
    window.location.href = url;
  };

  return (
    <div className="space-y-8" suppressHydrationWarning>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Downloads</h1>
          <p className="text-slate-600 dark:text-slate-400">Download your built APK/AAB files and QA reports.</p>
        </div>
        <Link href="/dashboard">
          <Button variant="outline">← Back to dashboard</Button>
        </Link>
      </div>

      <div className="grid gap-8 md:grid-cols-12">
        <div className="md:col-span-9 lg:col-span-10">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <CardTitle className="font-medium">Build artifacts</CardTitle>
              <CardDescription>Download your compiled app files and test reports.</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <div className="flex flex-col items-center gap-2">
                    <Clock className="w-8 h-8 text-slate-400 animate-spin" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">Loading downloads...</p>
                  </div>
                </div>
              ) : downloads.length === 0 ? (
                <div className="text-center py-10 text-slate-500 dark:text-slate-400">
                  <Download className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No builds available for download yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {downloads.map((item) => {
                    const isSuccess = item.status === "success";
                    return (
                      <Card key={item.id} className="border-slate-200 dark:border-slate-800 p-4 hover:shadow-sm transition-shadow">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                              <FileCode className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.project}</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">{item.framework} • {item.id}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <span className="text-slate-600 dark:text-slate-400">{item.type}</span>
                            <span className="text-slate-600 dark:text-slate-400">{item.size}</span>
                            <Badge variant={isSuccess ? "default" : "destructive"} className="text-xs">
                              {item.status}
                            </Badge>
                            {isSuccess ? (
                              <button
                                onClick={() => handleDownload(item.url)}
                                className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium hover:text-indigo-500 dark:hover:text-indigo-300"
                              >
                                <Download className="w-4 h-4" />
                                Download
                              </button>
                            ) : (
                              <span className="text-slate-500 dark:text-slate-500/50 flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                Build failed
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-slate-400 dark:text-slate-500">{item.date}</span>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-slate-200 dark:border-slate-800 mt-6">
            <CardHeader>
              <CardTitle className="font-medium">File expiration</CardTitle>
              <CardDescription>
                Build artifacts are stored temporarily and expire automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-100 dark:border-amber-800/50">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-sm text-amber-800 dark:text-amber-300 leading-relaxed">
                    <strong>Free tier:</strong> Build artifacts expire after 7 days. Download your files before they are deleted.
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">What you can download</p>
                <div className="flex items-center gap-2">
                  <Download className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <span className="text-sm text-slate-600 dark:text-slate-400">APK / AAB files</span>
                </div>
                <div className="flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <span className="text-sm text-slate-600 dark:text-slate-400">QA test reports</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <span className="text-sm text-slate-600 dark:text-slate-400">Build logs</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-3 lg:col-span-2">
          <Card className="border-slate-200 dark:border-slate-800 h-full">
            <CardHeader>
              <CardTitle className="font-medium">Storage info</CardTitle>
              <CardDescription>Your current usage and limits.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Storage used</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{downloads.length} files</p>
                  </div>
                  <Badge variant="outline" className="text-xs">2 GB limit</Badge>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2">
                  <div className="bg-indigo-600 h-full rounded-full w-[3%]" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Builds this month</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{downloads.length} / 10 used</p>
                  </div>
                  <Badge variant={downloads.length >= 10 ? "destructive" : "outline"} className="text-xs">
                    {downloads.length >= 10 ? "Limit reached" : "OK"}
                  </Badge>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <CardTitle className="text-sm font-medium mb-3">Upgrade</CardTitle>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                  Need more builds or storage? Upgrade to Pro for unlimited builds and 30-day file retention.
                </p>
                <Button className="w-full h-10 text-sm bg-indigo-600 hover:bg-indigo-700">
                  Upgrade to Pro
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
