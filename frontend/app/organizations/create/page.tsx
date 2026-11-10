"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetcher } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";

export default function CreateOrganization() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [industry, setIndustry] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const org = await fetcher("/api/v1/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug, industry }),
      });
      await queryClient.invalidateQueries({ queryKey: ["organizations"] });
      router.refresh();
      router.push(`/organizations/${(org as any).slug}`);
    } catch (err: any) {
      setError(err.message || "Failed to create organization");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div>
          <Link href="/dashboard" className="text-muted-foreground hover:text-white flex items-center gap-2 mb-8 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center mb-6">
            <Building2 className="w-6 h-6 text-primary" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Create an Organization
          </h2>
          <p className="mt-2 text-muted-foreground">
            Establish your enterprise workspace for collaboration and AI engineering.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium text-zinc-300">
                Organization Name
              </label>
              <Input
                id="name"
                placeholder="Acme Corp"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="bg-zinc-900/50 border-white/10"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="slug" className="text-sm font-medium text-zinc-300">
                Workspace URL (Slug)
              </label>
              <div className="flex items-center">
                <span className="text-muted-foreground bg-zinc-900 border border-r-0 border-white/10 rounded-l-md px-3 py-2 text-sm">
                  elara.ai/org/
                </span>
                <Input
                  id="slug"
                  placeholder="acme-corp"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  required
                  className="rounded-l-none bg-zinc-900/50 border-white/10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="industry" className="text-sm font-medium text-zinc-300">
                Industry (Optional)
              </label>
              <Input
                id="industry"
                placeholder="Software Development"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="bg-zinc-900/50 border-white/10"
              />
            </div>
          </div>

          {error && <div className="text-red-500 text-sm font-medium p-3 bg-red-500/10 rounded-lg border border-red-500/20">{error}</div>}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating Organization..." : "Create Organization"}
          </Button>
        </form>
      </div>
    </div>
  );
}
