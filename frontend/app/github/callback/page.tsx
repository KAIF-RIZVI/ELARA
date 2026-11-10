"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

function GitHubCallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    console.log("GitHub Callback hit with search params:", searchParams.toString());
    
    const installationId = searchParams.get("installation_id");
    const state = searchParams.get("state"); // This will be the organization slug
    const setupAction = searchParams.get("setup_action");

    console.log("Parsed params:", { installationId, state, setupAction });

    if (installationId && state && state !== "undefined") {
      // Redirect back to the organization's repositories page with the installation_id
      router.push(`/organizations/${state}/repositories?installation_id=${installationId}`);
    } else if (installationId) {
      // Fallback if no state is provided (installed directly from GitHub)
      // Redirect to a page where they can choose which organization to connect
      router.push(`/github/select-organization?installation_id=${installationId}`);
    } else {
      // Invalid callback or missing installation_id
      console.error("Missing installation_id in GitHub callback");
      router.push("/");
    }
  }, [searchParams, router]);

  return null;
}

export default function GitHubCallbackPage() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-black">
      <div className="flex flex-col items-center space-y-4">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
        <h2 className="text-xl font-medium text-white">Connecting GitHub...</h2>
        <p className="text-zinc-400">Please wait while we complete the setup.</p>
        <Suspense fallback={null}>
          <GitHubCallbackHandler />
        </Suspense>
      </div>
    </div>
  );
}
