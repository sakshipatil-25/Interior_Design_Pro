"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { Loader2, Lock, Mail, ShieldCheck, Sparkles, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

type ErrorTypes = Partial<
  Record<keyof typeof authClient.$ERROR_CODES, string>
>;

const errorCodes = {
  USER_ALREADY_EXISTS: "An account with this email address already exists.",
} satisfies ErrorTypes;

const getErrorMessage = (code: string) => {
  if (code in errorCodes) {
    return errorCodes[code as keyof typeof errorCodes];
  }
  return "Registration could not be completed. Please try again.";
};

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast.error("Validation Error: Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      toast.error("Security Policy: Password must be at least 8 characters long.");
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await authClient.signUp.email({
        email: email.trim().toLowerCase(),
        name: name.trim(),
        password,
      });

      if (error?.code) {
        toast.error(getErrorMessage(error.code));
        setIsLoading(false);
        return;
      }

      toast.success("Welcome aboard! Account provisioned successfully.");
      router.push("/login?registered=true");
    } catch (err) {
      toast.error("Authentication Service Failure. Please try again later.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-orange-50/30 px-4 dark:from-slate-950 dark:via-slate-900">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2.5 group transition-all">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-md shadow-orange-500/10 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-white fill-white/10" />
            </div>
            <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              DesignPro <span className="text-orange-600 font-medium text-lg">AI</span>
            </span>
          </Link>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white mt-6">
            Create your account
          </h1>
          <p className="text-slate-500 text-sm mt-2">
            Join DesignPro and start staging your architectural visions.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/70 dark:border-slate-800 p-8 shadow-xl shadow-slate-100/40 dark:shadow-none">
          <form onSubmit={handleSignup} className="space-y-4">
            
            {/* Name Input Row */}
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Full Name
              </Label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  id="name"
                  type="text"
                  placeholder="Akriti Pramod Kumar"
                  className="pl-10 h-11 rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-orange-50 transition-all dark:bg-slate-950 dark:border-slate-800"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Email Input Row */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  className="pl-10 h-11 rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-orange-50 transition-all dark:bg-slate-950 dark:border-slate-800"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Password Input Row */}
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="pl-10 h-11 rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-orange-50 transition-all dark:bg-slate-950 dark:border-slate-800"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  minLength={8}
                />
              </div>
            </div>

            {/* Confirm Password Input Row */}
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Confirm Password
              </Label>
              <div className="relative">
                <ShieldCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  className="pl-10 h-11 rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-orange-50 transition-all dark:bg-slate-950 dark:border-slate-800"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Submission Controller */}
            <Button 
              type="submit" 
              className="w-full h-11 rounded-xl bg-slate-900 hover:bg-orange-600 text-white font-bold transition-all mt-2 shadow-sm gap-2" 
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Provisioning Profile...
                </>
              ) : (
                "Create Account"
              )}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm border-t border-slate-100 dark:border-slate-800 pt-5">
            <span className="text-slate-400 font-medium">
              Already have an account?{" "}
            </span>
            <Link
              href="/login"
              className="text-orange-600 font-bold hover:text-orange-700 hover:underline transition-colors ml-0.5"
            >
              Log in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}