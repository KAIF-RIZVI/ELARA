"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import Link from "next/link";

import { Suspense } from "react";

function PendingVerificationContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  const handleResend = async () => {
    setResending(true);
    setResendMessage("");
    try {
      const res = await fetch("/api/v1/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setResendMessage(data.message || "A new link has been sent if the email is registered.");
    } catch (e) {
      setResendMessage("An error occurred while resending the link.");
    } finally {
      setResending(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="z-10 flex flex-col items-center gap-6 max-w-lg text-center"
    >
      <Card className="w-full bg-zinc-950/50 backdrop-blur-xl border-white/10 shadow-2xl">
        <CardHeader className="items-center pb-2">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mb-4">
            <Mail className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">Check your email</CardTitle>
          <CardDescription className="text-base mt-2">
            We've sent a verification link to <span className="text-white font-medium">{email}</span>. 
            Please verify your email address to access ELARA.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-center mt-4">
           {resendMessage ? (
             <div className="flex items-center gap-2 justify-center text-green-400 bg-green-400/10 p-3 rounded-lg border border-green-400/20 text-sm">
               <CheckCircle2 className="w-4 h-4" />
               {resendMessage}
             </div>
           ) : (
             <Button 
              variant="outline" 
              className="bg-black/50 border-white/10 w-full"
              onClick={handleResend}
              disabled={resending || !email}
             >
               {resending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
               Resend Verification Link
             </Button>
           )}
        </CardContent>
        <CardFooter className="flex flex-col border-t border-white/5 pt-6 mt-2">
          <Link href="/" className="text-sm flex items-center gap-2 text-muted-foreground hover:text-white transition-colors">
            <ArrowRight className="w-4 h-4 rotate-180" />
            Back to Sign in
          </Link>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

export default function PendingVerificationPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 relative overflow-hidden">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
      <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-primary opacity-20 blur-[100px]"></div>

      <Suspense fallback={<Loader2 className="w-8 h-8 animate-spin text-primary" />}>
        <PendingVerificationContent />
      </Suspense>
    </main>
  );
}
