"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, KeyRound, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      
      if (!res.ok) {
        throw new Error("Failed to request password reset.");
      }
      
      setSuccess(true);
    } catch (err: any) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unknown error occurred");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 relative overflow-hidden bg-[#05050A]">
      <div className="flex-1 flex flex-col items-center justify-center w-full">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="z-10 w-full max-w-[440px]"
        >
          <div className="w-full bg-[#0a0a0a] rounded-[32px] p-8 md:p-10 shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-white/5">
            <div className="flex flex-col items-center text-center gap-2 mb-8">
              <KeyRound className="w-8 h-8 text-white mb-2" />
              <h1 className="text-2xl font-bold text-white tracking-tight">Reset Password</h1>
              <p className="text-sm text-zinc-500 max-w-sm">
                Enter your email address and we&apos;ll send you a link to reset your password.
              </p>
            </div>
            
            {success ? (
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="flex items-center gap-3 text-white bg-[#121212] p-5 rounded-[16px] border border-white/10 w-full justify-center">
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                  <span className="font-medium text-sm">Check your email for the link!</span>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {error && <div className="text-red-500 text-sm font-medium px-2">{error}</div>}
                
                <Input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email" 
                  className="bg-[#121212] border border-white/10 hover:border-white/20 focus-visible:border-white/30 h-14 rounded-[16px] text-white placeholder:text-zinc-500 px-5 focus-visible:ring-0 shadow-none transition-all text-base" 
                  required
                />
                
                <Button 
                  type="submit" 
                  disabled={loading || !email} 
                  className="w-full bg-white text-black hover:bg-zinc-200 h-14 rounded-[16px] font-semibold text-base mt-2 transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)]"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin text-black" />}
                  Send Reset Link
                </Button>
              </form>
            )}

            <div className="flex justify-center mt-8">
              <Link href="/" className="text-sm flex items-center gap-2 text-zinc-500 hover:text-white transition-colors font-medium">
                <ArrowLeft className="w-4 h-4" />
                Back to Sign in
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
