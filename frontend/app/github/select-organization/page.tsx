"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, GitBranch, ArrowRight, Building2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { fetcher } from "@/lib/api-client";

function SelectOrganizationHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const installationId = searchParams.get("installation_id");

  const { data: organizations, isLoading } = useQuery<any[]>({
    queryKey: ["my_organizations"],
    queryFn: () => fetcher("/api/v1/organizations/me")
  });

  const orgList = Array.isArray(organizations) ? organizations : [];

  if (!installationId) {
    return (
      <div className="text-center p-8 text-red-400">
        <p>Invalid installation request. Missing installation ID.</p>
        <Button className="mt-4" onClick={() => router.push("/")}>
          Go Home
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto" />;
  }

  if (orgList.length === 0) {
    return (
      <div className="text-center">
        <p className="text-zinc-400">You don't belong to any organizations yet.</p>
        <Button className="mt-4 bg-white text-black hover:bg-zinc-200" onClick={() => router.push("/organizations/join")}>
          Create or Join an Organization
        </Button>
      </div>
    );
  }

  // Auto-redirect if they only have one organization
  if (orgList.length === 1) {
    const org = orgList[0];
    router.push(`/organizations/${org.slug}/repositories/connect?installation_id=${installationId}`);
    return (
      <div className="text-center space-y-4">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
        <p className="text-zinc-400">Connecting to {org.name}...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 w-full">
      {orgList.map((org: any) => (
        <Link key={org.id} href={`/organizations/${org.slug}/repositories/connect?installation_id=${installationId}`} className="block">
          <Card className="bg-zinc-900/50 border-white/5 hover:border-blue-500/50 transition-colors cursor-pointer group">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-medium text-white">{org.name}</h3>
                  <p className="text-xs text-zinc-500">/{org.slug}</p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-blue-400 transition-colors" />
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

export default function SelectOrganizationPage() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-black p-4">
      <Card className="w-full max-w-md bg-zinc-950 border-white/10">
        <CardHeader className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto mb-2 text-blue-400">
            <GitBranch className="w-6 h-6" />
          </div>
          <CardTitle className="text-xl text-white">Connect GitHub App</CardTitle>
          <CardDescription className="text-zinc-400">
            You successfully installed the GitHub app! Which organization would you like to link it to?
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto" />}>
            <SelectOrganizationHandler />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
