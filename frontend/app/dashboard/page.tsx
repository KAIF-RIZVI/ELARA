import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { Loader2 } from "lucide-react";

export default async function DashboardRedirect() {
  const cookieStore = cookies();
  const cookieHeader = cookieStore.getAll().map(c => `${c.name}=${c.value}`).join('; ');
  const backendUrl = process.env.BACKEND_URL || "http://127.0.0.1:8000";

  try {
    const [wsRes, orgsRes] = await Promise.all([
      fetch(`${backendUrl}/api/v1/workspaces`, { 
        headers: { Cookie: cookieHeader },
        cache: "no-store" 
      }),
      fetch(`${backendUrl}/api/v1/organizations/me`, { 
        headers: { Cookie: cookieHeader },
        cache: "no-store"
      })
    ]);

    if (!wsRes.ok && !orgsRes.ok) {
      throw new Error("Failed to load your environment.");
    }

    const workspaces = wsRes.ok ? await wsRes.json() : [];
    const organizations = orgsRes.ok ? await orgsRes.json() : [];

    const personalWorkspace = workspaces.find((w: any) => !w.organization_id);

    if (personalWorkspace) {
      redirect(`/workspaces/${personalWorkspace.slug}`);
    } else if (organizations && organizations.length > 0) {
      redirect(`/organizations/${organizations[0].organization?.slug || organizations[0].slug}`);
    } else {
      throw new Error("No workspaces or organizations found for your account.");
    }
  } catch (error: any) {
    // If redirect() is thrown, it will be caught here, but Next.js expects it to bubble up.
    // However, redirect() throws a specific error type that we MUST re-throw.
    if (error.message === "NEXT_REDIRECT") {
      throw error;
    }
    
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="p-4 border border-red-500/20 bg-red-500/10 rounded-lg text-red-500 max-w-sm">
            {error.message || "An unexpected error occurred."}
          </div>
          <p className="text-muted-foreground mt-4 text-sm">Please contact support or create an organization.</p>
        </div>
      </div>
    );
  }
}