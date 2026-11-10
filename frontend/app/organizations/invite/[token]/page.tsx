"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Mail, Check, X, LogIn } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";

export default function OrganizationInvitePage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;
  const [result, setResult] = useState<"success" | "error" | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const { data: user, isLoading: userLoading, error: userError } = useQuery({
    queryKey: ["user", "me"],
    queryFn: () => fetcher("/api/v1/users/me"),
    retry: false
  });

  const isUnauthenticated = userError && (userError as any).response?.status === 401;

  const acceptMutation = useMutation({
    mutationFn: () => 
      fetcher(`/api/v1/organizations/invitations/${token}/accept`, {
        method: "POST"
      }),
    onSuccess: (data: any) => {
      setResult("success");
      setTimeout(() => {
        router.push("/dashboard");
      }, 2000);
    },
    onError: (err: any) => {
      setResult("error");
      if (err.response?.status === 401) {
        setErrorMessage("You must be logged in to accept this invitation.");
      } else {
        setErrorMessage(err.response?.data?.detail || "Failed to accept invitation. It may have expired.");
      }
    }
  });

  const rejectMutation = useMutation({
    mutationFn: () => 
      fetcher(`/api/v1/organizations/invitations/${token}/reject`, {
        method: "POST"
      }),
    onSuccess: () => {
      router.push("/dashboard");
    },
    onError: (err: any) => {
      setResult("error");
      if (err.response?.status === 401) {
        setErrorMessage("You must be logged in to decline this invitation.");
      } else {
        setErrorMessage(err.response?.data?.detail || "Failed to reject invitation.");
      }
    }
  });

  if (result === "success") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09090b] p-4">
        <Card className="max-w-md w-full bg-zinc-950 border-white/10 shadow-2xl">
          <CardContent className="pt-10 pb-8 flex flex-col items-center text-center space-y-4">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center">
              <Check className="w-8 h-8 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-white">Invitation Accepted!</h2>
            <p className="text-zinc-400">You are now a member of the organization. Redirecting...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#09090b] p-4">
      <Card className="max-w-md w-full bg-zinc-950 border-white/10 shadow-2xl">
        <CardHeader className="text-center pt-8">
          <div className="mx-auto w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center mb-4 border border-blue-500/20">
            <Mail className="w-6 h-6 text-blue-400" />
          </div>
          <CardTitle className="text-2xl text-white">Organization Invitation</CardTitle>
          <CardDescription className="text-zinc-400">
            You have been invited to join an Enterprise Organization on ELARA.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pb-8">
          {result === "error" && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded text-sm text-red-400 text-center">
              {errorMessage}
            </div>
          )}

          {userLoading ? (
            <div className="flex justify-center p-4">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />
            </div>
          ) : isUnauthenticated ? (
            <div className="flex flex-col gap-3">
              <div className="p-3 bg-zinc-900 border border-white/5 rounded text-sm text-zinc-300 text-center mb-2">
                You must be logged in to respond to this invitation.
              </div>
              <Button 
                className="w-full bg-white hover:bg-zinc-200 text-black h-11"
                onClick={() => router.push("/")}
              >
                <LogIn className="w-4 h-4 mr-2" />
                Sign in to ELARA
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <Button 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11"
                onClick={() => acceptMutation.mutate()}
                disabled={acceptMutation.isPending || rejectMutation.isPending}
              >
                {acceptMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                Accept Invitation
              </Button>
              <Button 
                variant="outline" 
                className="w-full h-11 border-zinc-800 hover:bg-zinc-900 text-zinc-300"
                onClick={() => rejectMutation.mutate()}
                disabled={acceptMutation.isPending || rejectMutation.isPending}
              >
                {rejectMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <X className="w-4 h-4 mr-2" />}
                Decline
              </Button>
            </div>
          )}
          
          <div className="text-center">
            <Link href="/dashboard" className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
              Return to Personal Dashboard
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

