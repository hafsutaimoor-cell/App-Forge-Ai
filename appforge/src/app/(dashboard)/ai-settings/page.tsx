"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Mail, Lock, Eye, EyeOff, ArrowLeft, Lock as LockIcon, Play, AlertCircle, CheckCircle2, Settings, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

export default function AISettingsPage() {
  const [providers, setProviders] = useState<any[]>([]);
  const [provider, setProvider] = useState("openai");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("gpt-4o-mini");
  const [customEndpoint, setCustomEndpoint] = useState("");
  const [testing, setTesting] = useState(false);
  const [connected, setConnected] = useState(false);
  const [defaultModel, setDefaultModel] = useState(true);
  const [saving, setSaving] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [connectionSuccess, setConnectionSuccess] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadProviders();
  }, []);

  const loadProviders = async () => {
    try {
      const data = await api.listAIProviders();
      setProviders(data);
    } catch (err: any) {
      toast({
        title: "Failed to load providers",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const selectedProvider = providers.find((p) => p.value === provider);

  const handleTest = async () => {
    setTesting(true);
    setError(null);
    setConnectionSuccess(null);
    setConnectionError(null);
    try {
      const response = await api.testAIConnection({
        provider,
        api_key: apiKey,
        model,
        endpoint: provider === "custom" ? customEndpoint : undefined,
      });
      if (response.connected) {
        setConnected(true);
        setConnectionSuccess(response.message || "Connection successful");
        toast({
          title: "Connection successful",
          description: `Connected to ${selectedProvider?.label}`,
        });
      } else {
        setConnected(false);
        setConnectionError(response.message || "Invalid API key");
        toast({
          title: "Connection failed",
          description: response.message || "Invalid API key",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || "Connection failed";
      setConnected(false);
      setConnectionError(errorMsg);
      toast({
        title: "Connection failed",
        description: errorMsg,
        variant: "destructive",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.connectAI({
        provider,
        api_key: apiKey,
        model,
        endpoint: provider === "custom" ? customEndpoint : undefined,
        is_default: defaultModel,
      });
      toast({
        title: "AI connection saved",
        description: "Your API key is encrypted and stored securely",
      });
    } catch (err: any) {
      toast({
        title: "Save failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8" suppressHydrationWarning>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">AI Connection Center</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Connect your preferred AI provider for build diagnostics and auto-fix suggestions.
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
              <CardTitle className="font-medium">AI provider configuration</CardTitle>
              <CardDescription>
                Select your AI provider and enter your API key. Keys are encrypted and never exposed to the frontend.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form className="space-y-6">
                <div className="space-y-2">
                  <Label>AI provider</Label>
                  <Select
                    value={provider}
                    onValueChange={setProvider}
                    className="w-full"
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {providers.map((p) => (
                        <SelectItem key={p.value} value={p.value}>
                          {p.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>API key</Label>
                  <Input
                    type="password"
                    placeholder="sk-..."
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="h-11"
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Your API key is encrypted before storage and masked in the dashboard.
                  </p>
                </div>

                {provider === "custom" && (
                  <div className="space-y-2">
                    <Label>Custom API endpoint</Label>
                    <Input
                      placeholder="https://your-endpoint.com/v1"
                      value={customEndpoint}
                      onChange={(e) => setCustomEndpoint(e.target.value)}
                      className="h-11"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Model</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="gpt-4o-mini"
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      className="flex-1 h-11"
                    />
                    <Switch
                      checked={defaultModel}
                      onCheckedChange={setDefaultModel}
                      aria-label="Use as default model"
                    />
                    <span className="text-xs text-slate-500 dark:text-slate-400">Default model</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Button
                    onClick={handleTest}
                    disabled={testing || !apiKey}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 font-medium shadow-lg shadow-indigo-500/20"
                  >
                    {testing ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Zap className="w-4 h-4" />
                    )}
                    {testing ? "Testing..." : "Test connection"}
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={saving || !apiKey || !connected}
                    className="flex-1 bg-white border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 font-medium"
                  >
                    {saving ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    Save connection
                  </Button>
                </div>
              </CardContent>
              {connectionError && (
                <CardFooter className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                    <div>
                      <p className="text-sm font-medium text-red-800 dark:text-red-400">Connection failed</p>
                      <p className="text-xs text-red-600 dark:text-red-300">{connectionError}</p>
                    </div>
                  </div>
                </CardFooter>
              )}
              {connectionSuccess && (
                <CardFooter className="bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
                    <div>
                      <p className="text-sm font-medium text-green-800 dark:text-green-400">Connection successful</p>
                      <p className="text-xs text-green-600 dark:text-green-400">{connectionSuccess}</p>
                    </div>
                  </div>
                </CardFooter>
              )}
            </Card>
          </div>

          <div className="md:col-span-4 lg:col-span-5">
            <Card className="border-slate-200 dark:border-slate-800 h-full">
              <CardHeader>
                <CardTitle className="font-medium">Supported providers</CardTitle>
                <CardDescription>
                  Connect any AI provider you already use.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {providers.map((p) => {
                  const Icon = p.value === "ollama" ? Database : p.value === "custom" ? Globe : Zap;
                  return (
                    <div key={p.value} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                      <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{p.label}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{p.endpoint || "Custom endpoint"}</p>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="border-slate-200 dark:border-slate-800 mt-6 h-full">
              <CardHeader>
                <CardTitle className="font-medium">How AI is used</CardTitle>
                <CardDescription>
                  AppForge AI uses AI only when deeper reasoning is needed.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  <div className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Deterministic diagnostics run first — AI is called only when deeper reasoning is required.
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  <div className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Proposed patches are applied to a separate source snapshot with a diff for your review.
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  <div className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    You control your provider, model and spending. Your keys, your data.
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
