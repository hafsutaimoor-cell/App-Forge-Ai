"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Zap,
  ShieldCheck,
  Layers,
  Smartphone,
  Bug,
  Upload,
  Download,
  LayoutDashboard,
  Settings,
  User,
  Lock,
  Mail,
  Phone,
  GitBranch,
  CheckCircle2,
  AlertCircle,
  Info,
  Play,
  FileCode,
} from "lucide-react";

export default function HomePage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1200));
    setLoading(false);
  };

  const handleStartBuilding = () => {
    const token = localStorage.getItem("token");
    if (token) {
      router.push("/upload");
    } else {
      router.push("/login");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 selection:bg-indigo-500/30 selection:text-white">
      <nav className="fixed top-0 w-full z-50 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-indigo-600 to-blue-500 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <span className="text-white font-bold text-xs tracking-wider">AF</span>
              </div>
              <Link href="/" className="flex items-center gap-1">
                <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">AppForge</span>
                <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">AI</span>
              </Link>
            </div>
            <div className="hidden md:flex items-center gap-6 font-medium text-sm text-slate-600 dark:text-slate-400">
              <Link href="#how-it-works" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                How it works
              </Link>
              <Link href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                Features
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/login" className="text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400">
                Sign in
              </Link>
              <Link
                href="/signup"
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors shadow-lg shadow-indigo-500/20"
              >
                Get started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 relative pt-24 pb-20">
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-10">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-indigo-200 rounded-full mix-blend-multiply filter blur-[128px] opacity-50 animate-blob"></div>
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-blue-200 rounded-full mix-blend-multiply filter blur-[128px] opacity-50 animate-blob animation-delay-2000"></div>
            <div className="absolute -top-40 left-1/3 w-[600px] h-[600px] bg-indigo-100 rounded-full mix-blend-multiply filter blur-[128px] opacity-30 animation-delay-4000"></div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-indigo-100 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-xs font-medium">
                  <Zap className="w-4 h-4" />
                  Now supporting Native Android & Flutter
                </div>
                <h1 className="text-5xl lg:text-6xl font-bold tracking-tight leading-tight text-slate-900 dark:text-white">
                  Turn your app code into a <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-500">store-ready build</span>
                </h1>
                <p className="text-lg text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                  Upload your Android project ZIP or connect GitHub. AppForge AI builds your APK/AAB in the cloud,
                  diagnoses build errors with AI, runs automated tests, and prepares your app for store submission —
                  all from your browser.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  <button
                    onClick={handleStartBuilding}
                    className="flex-1 flex items-center justify-center gap-2 px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white text-lg font-medium rounded-xl transition-colors shadow-xl shadow-indigo-500/25"
                  >
                    <Play className="w-5 h-5" />
                    Start building
                  </button>
                  <Link href="#how-it-works" className="flex-1 flex items-center justify-center gap-2 px-8 py-4 bg-white border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 text-lg font-medium rounded-xl transition-colors">
                    How it works
                  </Link>
                </div>
                <div className="mt-8 flex items-center gap-6 text-sm text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span>Free tier available</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-indigo-500" />
                    <span>Your AI keys, your data</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Download className="w-4 h-4 text-blue-500" />
                    <span>Download APK/AAB</span>
                  </div>
                </div>
              </div>

              <div className="relative">
                <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
                  <div className="flex -space-x-2 pt-4 pl-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="w-3 h-3 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800" />
                    ))}
                  </div>
                  <div className="p-6 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100">my-android-app.zip</div>
                      <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 mt-1 overflow-hidden">
                        <div className="bg-indigo-600 h-full w-[75%] rounded-full" />
                      </div>
                      <div className="flex justify-between text-xs text-slate-500 mt-1">
                        <span>Uploading</span>
                        <span>75%</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-6 space-y-3">
                    <div className="flex items-center gap-3 py-2 border-b border-slate-100 dark:border-slate-800/50 last:border-0">
                      <div className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0 mt-1" />
                      <div className="text-sm text-slate-600 dark:text-slate-400">Project detected: Flutter 3.19</div>
                    </div>
                    <div className="flex items-center gap-3 py-2 border-b border-slate-100 dark:border-slate-800/50 last:border-0">
                      <div className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0 mt-1" />
                      <div className="text-sm text-slate-600 dark:text-slate-400">Build started: assembleDebug</div>
                    </div>
                    <div className="flex items-center gap-3 py-2 last:border-0">
                      <div className="w-2 h-2 rounded-full bg-slate-400 flex-shrink-0 mt-1 animate-pulse" />
                      <div className="text-sm text-slate-600 dark:text-slate-400">Waiting for AI diagnosis...</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="py-24 bg-white dark:bg-slate-950 border-y border-slate-200 dark:border-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">From code to release, in four steps</h2>
              <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                No Android Studio, no SDKs, no Gradle headaches. Everything happens in the cloud.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                {
                  step: "1",
                  title: "Import your code",
                  desc: "Upload a ZIP or connect GitHub. We detect your framework, dependencies and project structure automatically.",
                  icon: FileCode,
                },
                {
                  step: "2",
                  title: "Configure & build",
                  desc: "Select APK or AAB. Your app compiles in an isolated cloud worker with live build logs.",
                  icon: Layers,
                },
                {
                  step: "3",
                  title: "AI auto-fix & test",
                  desc: "Build failed? AI analyzes logs, proposes minimal fixes you review, then we rebuild and test on emulators.",
                  icon: Smartphone,
                },
                {
                  step: "4",
                  title: "Download & submit",
                  desc: "Review passed/failed checks, download your APK/AAB and QA report, and submit to the store.",
                  icon: Download,
                },
              ].map((item) => (
                <div key={item.step} className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-indigo-200 dark:hover:border-indigo-800 transition-colors group">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-4 group-hover:scale-110 transition-transform">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <div className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center mb-3">
                    {item.step}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-24 bg-slate-50 dark:bg-slate-950">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Everything you need to ship</h2>
              <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                From build diagnostics to store-readiness checks, AppForge AI handles it all.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  title: "Cloud Android Builds",
                  desc: "Isolated Linux workers with Android SDK and Gradle. Generate debug and release APKs or AABs without installing anything locally.",
                  icon: Zap,
                },
                {
                  title: "AI-Powered Diagnostics",
                  desc: "Connect your own AI provider (OpenAI, Claude, Gemini, Ollama, and more). AI analyzes build logs and proposes surgical fixes with diff previews.",
                  icon: Bug,
                },
                {
                  title: "Automated QA Testing",
                  desc: "Run automated user journeys on emulators with Maestro. Capture screenshots, logs and pass/fail evidence for every test case.",
                  icon: ShieldCheck,
                },
                {
                  title: "Project Workspace",
                  desc: "Shared workspace for teams. View build history, QA reports, and release-readiness checks in one dashboard.",
                  icon: LayoutDashboard,
                },
                {
                  title: "Secure AI Connections",
                  desc: "Your API keys are encrypted and never exposed to the frontend. You control your provider, model and spending.",
                  icon: Lock,
                },
                {
                  title: "Store Readiness",
                  desc: "Identify likely Google Play policy risks before submission. Get evidence-backed reports you can share with your team.",
                  icon: CheckCircle2,
                },
              ].map((item) => (
                <div key={item.title} className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:shadow-xl transition-all">
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-4">
                    <item.icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-gradient-to-br from-indigo-600 to-blue-600 p-8 md:p-12 text-white shadow-xl shadow-indigo-500/30 overflow-hidden relative">
              <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-blue-500 rounded-full mix-blend-multiply filter blur-[128px] opacity-40" suppressHydrationWarning></div>
              <h2 className="text-3xl font-bold mb-4">Ready to ship your first build?</h2>
              <p className="text-indigo-100 mb-8 max-w-lg">
                Join hundreds of developers shipping Android apps faster with AppForge AI.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={handleStartBuilding}
                  className="flex-1 flex items-center justify-center gap-2 px-8 py-4 bg-white text-indigo-600 hover:bg-indigo-50 text-lg font-medium rounded-xl transition-colors"
                >
                  Start building free
                </button>
                <Link href="#how-it-works" className="flex-1 flex items-center justify-center gap-2 px-8 py-4 border border-white/30 hover:bg-white/10 text-white text-lg font-medium rounded-xl transition-colors">
                  Learn more
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-900 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center">
                <span className="text-white text-xs font-bold">AF</span>
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">AppForge AI</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              &copy; 2026 AppForge AI. All rights reserved.
            </p>
            <div className="flex items-center gap-4 text-slate-500 dark:text-slate-400 text-xs">
              <Link href="#" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Privacy</Link>
              <Link href="#" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Terms</Link>
              <Link href="#" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Contact</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
