"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, GitBranch, Mail as GoogleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [googleUrl, setGoogleUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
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
      // OAuth not configured, buttons will show demo toast
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }
    try {
      const data = await api.register({ name, email, password });
      if (data.id) {
        toast({ title: "Account created", description: "You can now sign in" });
        router.push("/login");
      }
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || "Something went wrong";
      setError(msg);
      toast({ title: "Signup failed", description: msg, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    if (googleUrl) {
      window.location.href = googleUrl;
    } else {
      toast({ title: "Google Sign-up", description: "Google OAuth is being configured. Please use email/password for now.", variant: "default" });
    }
  };

  const handleGithubLogin = () => {
    if (githubUrl) {
      window.location.href = githubUrl;
    } else {
      toast({ title: "GitHub Sign-up", description: "GitHub OAuth is being configured. Please use email/password for now.", variant: "default" });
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
          <CardHeader className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-blue-500 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <span className="text-white font-bold text-xs tracking-wider">AF</span>
              </div>
              <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">AppForge<span className="text-indigo-600 dark:text-indigo-400">AI</span></span>
            </div>
            <CardTitle className="text-2xl">Create your account</CardTitle>
            <CardDescription>Start building Android apps in the cloud. No credit card required.</CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-lg">
                <h3 className="text-sm font-medium text-red-800 dark:text-red-400">Signup Failed</h3>
                <p className="text-xs text-red-600 dark:text-red-300 mt-1">{error}</p>
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="h-11"
                />
              </div>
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
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="h-11"
                />
              </div>
              <Button type="submit" className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 font-medium shadow-lg shadow-indigo-500/20" disabled={loading}>
                {loading ? "Creating account..." : "Create account"}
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
              Already have an account?{" "}
              <Link href="/login" className="font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 underline underline-offset-4">
                Sign in
              </Link>
            </p>
          </CardFooter>
        </Card>
        </div>
      </div>
  );
}
