"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { Home, Sparkles, LayoutDashboard, ShoppingBag, Menu, X, PenTool, User, LogOut, Settings, ChevronDown } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function Navigation() {
  const { data: session, refetch } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const navItems = [
    { path: "/", label: "Home", icon: Home, color: "text-blue-500" },
    { path: "/ai-design", label: "AI Design", icon: Sparkles, color: "text-purple-500" },
    { path: "/shop", label: "Shop", icon: ShoppingBag, color: "text-emerald-500" },
    { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard, color: "text-orange-500" },
  ];

  const isActive = (path: string) => pathname === path;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    const token = localStorage.getItem("bearer_token");
    const { error } = await authClient.signOut({
      fetchOptions: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });

    if (error?.code) {
      toast.error("Sign out failed");
    } else {
      localStorage.removeItem("bearer_token");
      refetch();
      router.push("/");
      toast.success("Signed out successfully");
    }
    setUserDropdownOpen(false);
  };

  const navbarClasses = () => {
    const base = "fixed top-0 left-0 w-full z-50 transition-all duration-500 ";
    if (pathname === "/" && !scrolled) {
      return base + "bg-transparent py-6";
    }
    return base + "bg-white/80 backdrop-blur-md shadow-lg border-b border-slate-200/50 py-3";
  };

  const itemClasses = (path: string) => {
    const active = isActive(path);
    const onHomeTop = pathname === "/" && !scrolled;
    
    if (onHomeTop) {
      return `flex items-center space-x-2 px-4 py-2 rounded-full transition-all ${
        active ? "bg-white/20 text-white font-bold" : "text-white/80 hover:text-white hover:bg-white/10"
      }`;
    }
    
    return `flex items-center space-x-2 px-4 py-2 rounded-full transition-all ${
      active ? "bg-primary/10 text-primary font-bold" : "text-slate-600 hover:text-primary hover:bg-primary/5"
    }`;
  };

  const getUserInitial = () => {
    if (session?.user?.email) {
      return session.user.email[0].toUpperCase();
    }
    if (session?.user?.name) {
      return session.user.name[0].toUpperCase();
    }
    return "U";
  };

  return (
    <>
      <nav className={navbarClasses()}>
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-3 group">
              <motion.div 
                whileHover={{ rotate: 15, scale: 1.1 }}
                className="w-11 h-11 bg-gradient-to-tr from-primary to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20"
              >
                <Sparkles className="text-white w-6 h-6" />
              </motion.div>
              <div className="flex flex-col">
                <span className={`text-xl font-black tracking-tight ${pathname === "/" && !scrolled ? "text-white" : "text-slate-900"}`}>
                  DesignPro
                </span>
                <span className={`text-[10px] font-bold uppercase tracking-widest ${pathname === "/" && !scrolled ? "text-white/60" : "text-primary"}`}>
                  AI Interior Studio
                </span>
              </div>
            </Link>

            <div className="hidden lg:flex items-center space-x-1">
              {navItems.map(({ path, label, icon: Icon, color }) => (
                <Link
                  key={path}
                  href={path}
                  className={itemClasses(path)}
                >
                  <Icon className={`w-4 h-4 ${isActive(path) || (pathname === "/" && !scrolled) ? "" : color}`} />
                  <span className="text-sm">{label}</span>
                </Link>
              ))}

              <div className="w-px h-6 bg-slate-200/50 mx-4" />

                {session?.user ? (
                  <div className="relative" ref={dropdownRef}>
                    <button
                      onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                      className={`flex items-center justify-center w-9 h-9 rounded-full transition-all active:scale-95 ${
                        pathname === "/" && !scrolled 
                          ? "bg-white/20 text-white" 
                          : "bg-primary text-white shadow-md shadow-primary/20"
                      }`}
                    >
                      <span className="text-sm font-bold">
                        {getUserInitial()}
                      </span>
                    </button>
                    
                    <AnimatePresence>
                      {userDropdownOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                          transition={{ duration: 0.15, ease: "easeOut" }}
                          className="absolute right-0 mt-3 w-64 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50"
                        >
                          <div className="p-4 border-b border-slate-50 bg-slate-50/50">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                                {getUserInitial()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-slate-800 truncate">{session.user.name || "User"}</p>
                                <p className="text-[11px] text-slate-500 truncate">{session.user.email}</p>
                              </div>
                            </div>
                          </div>
                          <div className="p-2">
                            <Link
                              href="/dashboard"
                              onClick={() => setUserDropdownOpen(false)}
                              className="flex items-center gap-3 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
                            >
                              <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                                <User className="w-4 h-4 text-blue-600" />
                              </div>
                              My Dashboard
                            </Link>
                            <Link
                              href="/ai-workspace"
                              onClick={() => setUserDropdownOpen(false)}
                              className="flex items-center gap-3 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
                            >
                              <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center">
                                <PenTool className="w-4 h-4 text-purple-600" />
                              </div>
                              My Workspace
                            </Link>
                            <div className="h-px bg-slate-50 my-1 mx-2" />
                            <button
                              onClick={handleSignOut}
                              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                            >
                              <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
                                <LogOut className="w-4 h-4 text-red-600" />
                              </div>
                              Sign Out
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : (
                <Link href="/login">
                  <Button
                    className={`rounded-full px-8 shadow-lg transition-all active:scale-95 ${
                      pathname === "/" && !scrolled
                        ? "bg-white text-primary hover:bg-white/90"
                        : "bg-primary hover:shadow-primary/20"
                    }`}
                  >
                    Login
                  </Button>
                </Link>
              )}
            </div>

            <button
              className={`lg:hidden p-2 rounded-xl transition-colors ${
                pathname === "/" && !scrolled ? "text-white hover:bg-white/10" : "text-slate-600 hover:bg-slate-100"
              }`}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-7 h-7" /> : <Menu className="w-7 h-7" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-white border-t border-slate-100 overflow-hidden"
            >
              <div className="p-6 space-y-2">
                {navItems.map(({ path, label, icon: Icon, color }) => (
                  <Link
                    key={path}
                    href={path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center space-x-4 p-4 rounded-2xl transition-all ${
                      isActive(path) ? "bg-primary/10 text-primary" : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isActive(path) ? "bg-primary text-white" : "bg-slate-100 " + color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-bold">{label}</span>
                  </Link>
                ))}

                <div className="pt-4 mt-4 border-t border-slate-100">
                  {session?.user ? (
                    <div className="space-y-2">
                      <div className="flex items-center space-x-4 p-4 bg-slate-50 rounded-2xl">
                        <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white font-bold">
                          {getUserInitial()}
                        </div>
                        <div>
                          <p className="font-medium text-slate-800">{session.user.name || "User"}</p>
                          <p className="text-xs text-slate-500">{session.user.email}</p>
                        </div>
                      </div>
                      <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex items-center space-x-4 p-4 text-slate-600 hover:bg-slate-50 rounded-2xl">
                        <User className="w-5 h-5" />
                        <span className="font-medium">My Dashboard</span>
                      </Link>
                      <Button
                        onClick={handleSignOut}
                        variant="destructive"
                        className="w-full rounded-2xl h-14"
                      >
                        <LogOut className="w-5 h-5 mr-2" />
                        Sign Out
                      </Button>
                    </div>
                  ) : (
                    <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                      <Button className="w-full rounded-2xl h-14 text-lg font-bold shadow-lg shadow-primary/20">
                        Login to DesignPro
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {pathname !== "/" && <div className="h-20"></div>}
    </>
  );
}
