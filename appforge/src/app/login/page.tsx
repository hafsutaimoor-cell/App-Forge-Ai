"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, GitBranch, Mail as GoogleIcon, Lock as LockIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [googleUrl, setGoogleUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    fetchOAuthUrls();
  }, []);

  const fetchOAuthUrls = async () => {
    try {
      const [googleRes, githubRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/auth/google/url`),
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/auth/github/url`),
      ]);
      if (googleRes.ok) {
        const googleData = await googleRes.json();
        setGoogleUrl(googleData.auth_url);
      }
      if (githubRes.ok) {
        const githubData = await githubRes.json();
        setGithubUrl(githubData.auth_url);
      }
    } catch {
      // OAuth not configured
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await api.login({ email, password });
      if (data.token) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify({ id: data.id, email: data.email, name: data.name }));
        toast({ title: "Signed in", description: `Welcome back, ${data.name}` });
        router.push("/dashboard");
      }
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || "Invalid email or password";
      setError(msg);
      toast({ title: "Login failed", description: msg, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    if (googleUrl) {
      window.location.href = googleUrl;
    } else {
      toast({ title: "Google Sign-in", description: "Google OAuth is being configured. Please use email/password for now.", variant: "default" });
    }
  };

  const handleGithubLogin = () => {
    if (githubUrl) {
      window.location.href = githubUrl;
    } else {
      toast({ title: "GitHub Sign-in", description: "GitHub OAuth is being configured. Please use email/password for now.", variant: "default" });
    }
  };

  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault();
    setResetLoading(true);
    setError("");
    try {
      const data = await api.forgotPassword({ email: forgotEmail });
      setResetSent(true);
      toast({ title: "Reset link sent", description: "Check your email for the reset link." });
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || "Failed to send reset link";
      setError(msg);
      toast({ title: "Reset failed", description: msg, variant: "destructive" });
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-8 sm:py-12" suppressHydrationWarning>
      <div className="max-w-md mx-auto w-full">
        <div className="flex items-center gap-2 mb-6">
          <Link href="/" className="flex items-center gap-1 text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300">
            <ArrowLeft className="w-3 h-3" />
            Back to Home
          </Link>
        </div>
        <Card className="w-full shadow-2xl border-slate-200 dark:border-slate-800 mx-auto">
          {resetSent ? (
            <>
              <CardHeader className="text-center">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 flex items-center justify-center rounded-lg">
                    <LockIcon className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Reset Password</span>
                </div>
                <CardTitle className="text-2xl">Password Reset</CardTitle>
                <CardDescription>
                  A reset link has been sent to <strong>{forgotEmail}</strong>. Check your email.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                  Didn't receive the email? Check your spam folder or try again.
                </p>
                <Button onClick={() => window.location.href = "/login"} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3">
                  Back to Login
                </Button>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader className="text-center">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-blue-500 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/30">
                    <span className="text-white font-bold text-xs tracking-wider">AF</span>
                  </div>
                  <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">AppForge<span className="text-indigo-600 dark:text-indigo-400">AI</span></span>
                </div>
                <CardTitle className="text-2xl">Welcome back</CardTitle>
                <CardDescription>Sign in to your AppForge AI dashboard to manage your builds.</CardDescription>
              </CardHeader>
              <CardContent>
                {error && (
                  <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-lg">
                    <h3 className="text-sm font-medium text-red-800 dark:text-red-400">Error</h3>
                    <p className="text-xs text-red-600 dark:text-red-300 mt-1">{error}</p>
                  </div>
                )}
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email address</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="h-11"
                    />
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input type="checkbox" className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500" />
                      <span className="text-slate-600 dark:text-slate-400">Remember me</span>
                    </label>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        setEmail("");
                        setPassword("");
                        setError("");
                        setShowPassword(false);
                      }}
                      className="flex items-center gap-2 text-sm text-indigo-600 dark:text-indigo-400 font-medium hover:text-indigo-500 dark:hover:text-indigo-300 underline underline-offset-4"
                    >
                      <LockIcon className="w-3 h-3 mr-1" />
                      Forgot password?
                    </button>
                  </div>
                  <Button type="submit" className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 font-medium shadow-lg shadow-indigo-500/20" disabled={loading}>
                    {loading ? "Signing in..." : "Sign in"}
                  </Button>
                </form>
              </CardContent>
              <CardFooter className="flex flex-col gap-4">
                <Separator orientation="horizontal" className="w-full text-sm text-slate-500 dark:text-slate-500/50">
                  Or continue with
                </Separator>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" className="w-full h-11 flex items-center justify-center gap-2" onClick={handleGithubLogin}>
                    <GitBranch className="w-4 h-4" />
                    GitHub
                  </Button>
                  <Button variant="outline" className="w-full h-11 flex items-center justify-center gap-2" onClick={handleGoogleLogin}>
                    <GoogleIcon className="w-4 h-4" />
                    Google
                  </Button>
                </div>
                <p className="text-center text-sm text-slate-600 dark:text-slate-400">
                  Don't have an account?{" "}
                  <Link href="/signup" className="font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 underline underline-offset-4">
                    Create one
                  </Link>
                </p>
              </CardFooter>
            </>
          )}
        </Card>
        </div>
      </div>
  );
}
