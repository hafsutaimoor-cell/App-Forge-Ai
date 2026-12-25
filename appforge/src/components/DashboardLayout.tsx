"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Upload,
  Settings,
  FileCode,
  BarChart3,
  Download,
  Smartphone,
  ShieldCheck,
  LogOut,
  Menu,
  ChevronRight,
  Activity,
  Clock,
  Home,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const navigation = [
  { name: "Home", href: "/", icon: Home },
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Projects", href: "/projects", icon: LayoutDashboard },
  { name: "Upload Code", href: "/upload", icon: Upload },
  { name: "Builds", href: "/builds", icon: Activity },
  { name: "Test Reports", href: "/reports", icon: BarChart3 },
  { name: "AI Settings", href: "/ai-settings", icon: Settings },
  { name: "Downloads", href: "/downloads", icon: Download },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(typeof window === "undefined" ? false : window.innerWidth < 768);
  const router = useRouter();
  const { toast } = useToast();

  const [user, setUser] = useState({
    name: "User",
    email: "user@example.com",
  });

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        setUser({ name: "User", email: "user@example.com" });
      }
    }
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser({ name: "User", email: "user@example.com" });
    toast({ title: "Signed out", description: "You have been logged out successfully" });
    router.push("/login");
  };

  const handleAccountSettings = () => {
    toast({ title: "Account Settings", description: "Account settings page coming soon", variant: "default" });
  };

  const handleAiConnection = () => {
    router.push("/ai-settings");
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 overflow-y-auto" suppressHydrationWarning>
      {/* Mobile drawer */}
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="sm:hidden">
          <DrawerHeader className="bg-indigo-600 text-white">
            <DrawerTitle className="text-lg font-bold">AppForge AI</DrawerTitle>
            <DrawerDescription>Build, test & release Android apps</DrawerDescription>
          </DrawerHeader>
          <div className="p-4 space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  <Icon className="w-5 h-5" />
                  {item.name}
                </Link>
              );
            })}
            <div className="mt-4 p-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-800/50 cursor-pointer" onClick={handleSignOut}>
                <Avatar className="h-8 w-8">
                  <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{user.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                </div>
              </div>
            </div>
          </div>
        </DrawerContent>
      </Drawer>

      {/* Sidebar (desktop) */}
      {!collapsed && (
        <aside className="hidden lg:flex lg:w-64 flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-2 p-6 bg-indigo-600 text-white shrink-0">
            <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center">
              <span className="text-xs font-bold">AF</span>
            </div>
            <span className="text-lg font-bold tracking-tight">AppForge<span className="text-indigo-200">AI</span></span>
          </div>
          <nav className="flex-1 px-4 py-4 space-y-1 shrink-0">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className="flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-colors hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  <Icon className="w-5 h-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-800/50 cursor-pointer" onClick={handleSignOut}>
              <Avatar className="h-8 w-8">
                <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{user.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-0 relative" suppressHydrationWarning>
        {/* Top bar */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-10 shrink-0">
          <div className="flex items-center gap-4">
            {!collapsed && typeof window !== "undefined" && window.innerWidth >= 768 ? null : (
              <Button
                variant="outline"
                size="icon"
                onClick={() => setOpen(true)}
                className="mr-2"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </Button>
            )}
            <Link href="/" className="flex items-center gap-1">
              <Home className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-sm font-semibold text-slate-900 dark:text-white hidden sm:inline">Home</span>
            </Link>
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Dashboard</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/50 text-xs text-slate-500 dark:text-slate-400">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span>Build worker online</span>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-800/50 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors">
              <Avatar className="h-9 w-9">
                <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <DropdownMenu>
                <DropdownMenuTrigger className="ml-2 flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-900 dark:text-white hidden sm:block">{user.name}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleAccountSettings}>Account settings</DropdownMenuItem>
                  <DropdownMenuItem onClick={handleAiConnection}>AI Connection Center</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={handleSignOut}>
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
