"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import Link from "next/link";

export default function VerifyEmailPage({ params }: { params: { token: string } }) {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const hasVerified = useRef(false);

  useEffect(() => {
    if (hasVerified.current) return;
    hasVerified.current = true;

    const verifyToken = async () => {
      try {
        const res = await fetch(`/api/v1/auth/verify-email?token=${params.token}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" }
        });
        
        if (res.ok) {
          setStatus("success");
        } else {
          const data = await res.json();
          setErrorMessage(data.detail || "Verification failed");
          setStatus("error");
        }
      } catch (err) {
        setErrorMessage("Network error occurred while verifying.");
        setStatus("error");
      }
    };
    
    if (params.token) {
      verifyToken();
    }
  }, [params.token]);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 relative overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
      <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-primary opacity-20 blur-[100px]"></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="z-10 flex flex-col items-center gap-6 max-w-lg text-center"
      >
        <Card className="w-full bg-zinc-950/50 backdrop-blur-xl border-white/10 shadow-2xl">
          <CardHeader className="items-center pb-2">
            {status === "loading" && (
              <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mb-4">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
              </div>
            )}
            {status === "success" && (
              <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mb-4">
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </div>
            )}
            {status === "error" && (
              <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
                <XCircle className="w-8 h-8 text-red-500" />
              </div>
            )}
            
            <CardTitle className="text-2xl">
              {status === "loading" && "Verifying your email"}
              {status === "success" && "Email Verified!"}
              {status === "error" && "Verification Failed"}
            </CardTitle>
            
            <CardDescription className="text-base mt-2">
              {status === "loading" && "Please wait while we verify your account."}
              {status === "success" && "Your account has been verified successfully. You can now sign in."}
              {status === "error" && (
                <span className="text-red-400">{errorMessage}</span>
              )}
            </CardDescription>
          </CardHeader>
          
          <CardFooter className="flex flex-col pt-6 mt-2 border-t border-white/5">
            {status === "success" ? (
              <Button onClick={() => router.push("/")} className="w-full bg-primary hover:bg-primary/90 text-white">
                Continue to Sign In
              </Button>
            ) : (
              <Link href="/" className="text-sm flex items-center gap-2 text-muted-foreground hover:text-white transition-colors">
                <ArrowRight className="w-4 h-4 rotate-180" />
                Back to Sign in
              </Link>
            )}
          </CardFooter>
        </Card>
      </motion.div>
    </main>
  );
}
