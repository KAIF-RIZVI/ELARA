"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Montserrat } from "next/font/google";

const montserrat = Montserrat({ subsets: ["latin"], weight: ["800"] });
import { motion } from "framer-motion";
import { GoogleIcon, AppleIcon } from "@/components/icons";
import { Terminal, Loader2, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const registerSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof registerSchema>) => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          email: values.email, 
          password: values.password, 
          full_name: values.fullName 
        })
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || "Registration failed");
      }

      router.push(`/auth/verify-email/pending?email=${encodeURIComponent(values.email)}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 relative overflow-hidden">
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

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="z-10 flex flex-col items-center gap-6 max-w-2xl w-full text-center"
      >

        
        <h1 className="text-5xl font-bold tracking-tight lg:text-6xl text-balance">
          The Intelligence Layer for <span className="text-primary drop-shadow-[0_0_15px_rgba(139,92,246,0.5)]">Software Teams</span>
        </h1>
        
        <p className="text-lg text-muted-foreground max-w-xl text-balance">
          ELARA connects directly to your repositories, analyzes every line of code, and automatically assigns bugs to the perfect developer.
        </p>

        <div className="w-full max-w-[400px] mt-8 bg-[#0a0a0a] rounded-[32px] p-8 shadow-2xl border border-white/5">
          <div className="flex flex-col gap-3 mb-6">
            <button 
              type="button"
              onClick={() => window.location.href = "http://localhost:8000/api/v1/auth/google/login"}
              className="w-full bg-[#1c1c1c] hover:bg-[#262626] transition-colors text-white h-12 rounded-xl flex items-center justify-center gap-2 font-medium text-sm"
            >
              <GoogleIcon className="w-5 h-5" />
              Continue with Google
            </button>
          </div>

          <div className="text-center text-zinc-500 text-xs font-semibold uppercase tracking-widest mb-6">
            OR
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-3">
              {error && <div className="text-red-500 text-sm font-medium p-3 bg-red-500/10 border border-red-500/20 rounded-md">{error}</div>}
              
              <Input 
                {...form.register("fullName")}
                placeholder="Full Name" 
                className="bg-[#1c1c1c] border-transparent hover:border-white/10 focus-visible:border-white/20 h-12 rounded-xl text-white placeholder:text-zinc-500 px-4 focus-visible:ring-0 shadow-none transition-colors" 
              />
              
              <Input 
                {...form.register("email")}
                type="email" 
                placeholder="Enter your email" 
                className="bg-[#1c1c1c] border-transparent hover:border-white/10 focus-visible:border-white/20 h-12 rounded-xl text-white placeholder:text-zinc-500 px-4 focus-visible:ring-0 shadow-none transition-colors" 
              />
              
              <Input 
                {...form.register("password")}
                type="password" 
                placeholder="Create a password" 
                className="bg-[#1c1c1c] border-transparent hover:border-white/10 focus-visible:border-white/20 h-12 rounded-xl text-white placeholder:text-zinc-500 px-4 focus-visible:ring-0 shadow-none transition-colors" 
              />
              
              <Button 
                type="submit" 
                disabled={loading} 
                className="w-full bg-white text-black hover:bg-zinc-200 h-12 rounded-xl font-semibold text-sm mt-2 transition-colors"
              >
                {loading ? "Processing..." : "Register with email"}
              </Button>
              
              <div className="text-center mt-2">
                <button 
                  type="button" 
                  onClick={() => router.push('/')} 
                  className="text-xs text-zinc-500 hover:text-white transition-colors"
                >
                  Already have an account? Sign in
                </button>
              </div>
            </form>
          </Form>
        </div>
      </motion.div>
    </main>
  );
}
