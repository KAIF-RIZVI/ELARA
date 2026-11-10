"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Montserrat, Playfair_Display } from "next/font/google";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GoogleIcon } from "@/components/icons";
import { motion } from "framer-motion";

const montserrat = Montserrat({ subsets: ["latin"], weight: ["800"] });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["400", "500", "600"] });


export default function Home() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegistering) {
        // Register
        const regRes = await fetch("/api/v1/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, full_name: fullName || "Enterprise User" })
        });
        if (!regRes.ok) {
          const data = await regRes.json();
          throw new Error(data.detail || "Registration failed");
        }
        // Redirect to pending verification
        router.push(`/auth/verify-email/pending?email=${encodeURIComponent(email)}`);
        return;
      }

      // Login
      const formData = new URLSearchParams();
      formData.append("username", email);
      formData.append("password", password);

      const loginRes = await fetch("/api/v1/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData,
      });

      if (!loginRes.ok) {
        if (loginRes.status === 403) {
            router.push(`/auth/verify-email/pending?email=${encodeURIComponent(email)}`);
            return;
        }
        const data = await loginRes.json();
        throw new Error(data.detail || "Login failed");
      }

      // Redirect to dashboard on success
      router.push("/dashboard");
    } catch (err) {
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
    <main className="min-h-screen flex flex-col items-center p-8 relative overflow-hidden">
      {/* Background Grid Pattern for "Neural Grid" Vibe */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
      <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-primary opacity-20 blur-[100px]"></div>

      {/* Top Left Logo */}
      <div className="absolute top-8 left-8 z-50 flex items-center gap-4">
        <Image 
          src="/logo.png" 
          alt="OpenELARA Logo" 
          width={100} 
          height={100} 
          className="w-[88px] h-[88px] sm:w-[98px] sm:h-[98px] object-contain drop-shadow-xl" 
          priority 
          unoptimized
        />
        <span className={`font-bold text-2xl tracking-tight hidden sm:inline-block uppercase text-white ${montserrat.className}`}>
          OPENELΛRΛ
        </span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center w-full mt-12 md:mt-0">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="z-10 flex flex-col items-center gap-4 max-w-2xl text-center"
        >
        <h1 className={`text-4xl md:text-5xl text-white text-balance tracking-tight ${playfair.className}`}>
          Your Legacy System Needs Maintenance.
        </h1>
        
        <p className={`text-lg md:text-xl text-zinc-300 max-w-2xl text-balance ${playfair.className}`}>
          OPENELARA Keeps It Running.
        </p>

        <div className="w-full max-w-[440px] mt-8 bg-[#0a0a0a] rounded-[32px] p-8 md:p-10 shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-white/5">
          <div className="flex flex-col gap-3 mb-8">
            <button 
              type="button"
              onClick={() => window.location.href = "http://localhost:8000/api/v1/auth/google/login"}
              className="w-full bg-[#181818] hover:bg-[#222] border border-white/5 transition-all text-white h-14 rounded-[16px] flex items-center justify-center gap-3 font-medium text-sm"
            >
              <GoogleIcon className="w-5 h-5" />
              Continue with Google
            </button>
          </div>

          <div className="text-center text-zinc-500 text-xs font-semibold uppercase tracking-[0.2em] mb-8">
            OR
          </div>

          <form onSubmit={handleEmailAuth} className="flex flex-col gap-4">
            {error && <div className="text-red-500 text-sm font-medium px-2 pb-2">{error}</div>}
            
            {isRegistering && (
              <Input 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name" 
                className="bg-[#121212] border border-white/10 hover:border-white/20 focus-visible:border-white/30 h-14 rounded-[16px] text-white placeholder:text-zinc-500 px-5 focus-visible:ring-0 shadow-none transition-all text-base" 
                required={isRegistering}
              />
            )}
            
            <Input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email" 
              className="bg-[#121212] border border-white/10 hover:border-white/20 focus-visible:border-white/30 h-14 rounded-[16px] text-white placeholder:text-zinc-500 px-5 focus-visible:ring-0 shadow-none transition-all text-base" 
              required
            />
            
            <div className="relative">
              <Input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password" 
                className="bg-[#121212] border border-white/10 hover:border-white/20 focus-visible:border-white/30 h-14 rounded-[16px] text-white placeholder:text-zinc-500 px-5 pr-32 focus-visible:ring-0 shadow-none transition-all text-base w-full" 
                required
              />
              {!isRegistering && (
                <a 
                  href="/auth/forgot-password" 
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
                >
                  Forgot password?
                </a>
              )}
            </div>
            
            <Button 
              type="submit" 
              disabled={loading} 
              className="w-full bg-white text-black hover:bg-zinc-200 h-14 rounded-[16px] font-semibold text-base mt-2 transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)]"
            >
              {loading ? "Processing..." : (isRegistering ? "Register with email" : "Continue with email")}
            </Button>
            
            <div className="text-center mt-2">
              <button 
                type="button" 
                onClick={() => setIsRegistering(!isRegistering)} 
                className="text-xs text-zinc-500 hover:text-white transition-colors"
              >
                {isRegistering ? "Already have an account? Sign in" : "Don't have an account? Register"}
              </button>
            </div>
          </form>
        </div>
        </motion.div>
      </div>

      {/* Slogan at bottom */}
      <div className={`mt-8 pb-4 text-center text-zinc-500 text-sm z-20 ${playfair.className}`}>
        <p className="tracking-widest uppercase text-[10px] mb-2 opacity-50">Original Vision</p>
        <p className="text-lg text-white">What if legacy code could evolve?</p>
        <p className="text-sm mt-1 opacity-70">Intelligent infrastructure for software that lasts.</p>
      </div>
    </main>
  );
}
