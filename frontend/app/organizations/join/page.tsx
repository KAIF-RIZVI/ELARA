"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { discoverOrganizations, createJoinRequest, OrganizationDiscoveryItem } from "@/lib/api-client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Building2, Users, Loader2, CheckCircle2, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export default function JoinOrganizationPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedOrg, setSelectedOrg] = useState<OrganizationDiscoveryItem | null>(null);
  const [joinMessage, setJoinMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  const { data: organizations, isLoading } = useQuery({
    queryKey: ["discover-organizations", debouncedSearch],
    queryFn: () => discoverOrganizations(debouncedSearch),
    enabled: debouncedSearch.trim().length > 0,
  });

  const joinMutation = useMutation({
    mutationFn: (orgId: string) => createJoinRequest(orgId, joinMessage),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["discover-organizations"] });
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      setSuccessMessage(`Your join request for ${selectedOrg?.name || "the organization"} was submitted successfully! The owner will review it.`);
      setSelectedOrg(null);
      setJoinMessage("");
      joinMutation.reset();
    }
  });

  const handleJoinClick = (org: OrganizationDiscoveryItem) => {
    if (org.join_policy === "OPEN") {
      joinMutation.mutate(org.id);
    } else if (org.join_policy === "REQUEST_TO_JOIN") {
      joinMutation.reset();
      setSelectedOrg(org);
    }
  };

  const getButtonText = (org: OrganizationDiscoveryItem) => {
    if (org.user_relation === "MEMBER") return "Open Organization";
    if (org.user_relation === "PENDING_REQUEST") return "Request Pending";
    if (org.join_policy === "CLOSED") return "Invitation Only";
    if (org.join_policy === "REQUEST_TO_JOIN") return "Request to Join";
    return "Join Now";
  };

  const getButtonState = (org: OrganizationDiscoveryItem) => {
    if (org.user_relation === "MEMBER") return { disabled: false, variant: "outline" as const };
    if (org.user_relation === "PENDING_REQUEST") return { disabled: true, variant: "secondary" as const };
    if (org.join_policy === "CLOSED") return { disabled: true, variant: "ghost" as const };
    return { disabled: false, variant: "default" as const };
  };

  const handleActionButton = (org: OrganizationDiscoveryItem) => {
    if (org.user_relation === "MEMBER") {
      router.push(`/organizations/${org.slug}`);
    } else {
      handleJoinClick(org);
    }
  };

  return (
    <div className="flex h-screen bg-[#000000] flex-col overflow-y-auto">
      <div className="mx-auto w-full max-w-4xl px-8 py-16">
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-white">Join an Organization</h1>
          <p className="mt-2 text-[#7d8590]">Search discoverable organizations and request access.</p>
        </div>

        {successMessage && (
          <div className="mb-8 p-4 rounded-xl border border-green-500/30 bg-green-500/10 text-green-300 text-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
              <span>{successMessage}</span>
            </div>
            <button onClick={() => setSuccessMessage(null)} className="text-green-400 hover:text-green-200">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="relative mb-12 shadow-sm">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
            <Search className="h-5 w-5 text-[#7d8590]" />
          </div>
          <Input
            type="text"
            placeholder="Search by Organization ID (UUID)..."
            className="h-14 w-full rounded-xl border-[#30363d] bg-[#0d1117] pl-11 pr-4 text-[#e6edf3] placeholder:text-[#7d8590] focus-visible:ring-1 focus-visible:ring-blue-500/50 text-base"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {debouncedSearch.trim().length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Search className="h-12 w-12 text-[#30363d] mb-4" />
            <h3 className="text-lg font-medium text-[#e6edf3]">Start Searching</h3>
            <p className="text-[#7d8590] mt-1 max-w-sm">
              Enter an organization's unique ID to find them and request access.
            </p>
          </div>
        ) : isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-[#7d8590]" />
          </div>
        ) : (
          <div className="grid gap-4">
            {organizations?.length === 0 ? (
              <div className="text-center py-20 text-[#7d8590]">
                No discoverable organizations found matching "{debouncedSearch}".
              </div>
            ) : (
              organizations?.map((org) => {
                const btnState = getButtonState(org);
                const btnText = getButtonText(org);

                return (
                  <div key={org.id} className="flex items-center justify-between rounded-xl border border-[#30363d] bg-[#161b22] p-5 hover:bg-[#21262d] transition-colors">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12 border border-[#30363d]">
                        <AvatarImage src={org.logo_url || ""} />
                        <AvatarFallback className="bg-[#21262d] text-white">{org.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-white tracking-tight">{org.name}</h3>
                          {org.join_policy === "CLOSED" && (
                            <span className="flex items-center rounded-sm bg-[#21262d] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#7d8590] border border-[#30363d]">
                              Private
                            </span>
                          )}
                        </div>
                        {org.tagline && <p className="text-sm text-[#7d8590] mt-0.5">{org.tagline}</p>}
                        <div className="flex items-center gap-4 mt-2 text-xs text-[#7d8590] font-medium">
                          <div className="flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5" />
                            {org.member_count} Members
                          </div>
                          {org.owner_name && (
                            <div className="flex items-center gap-1.5">
                              <Building2 className="h-3.5 w-3.5" />
                              Owned by {org.owner_name}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div>
                      <Button
                        variant={btnState.variant}
                        disabled={btnState.disabled}
                        onClick={() => handleActionButton(org)}
                        className={btnState.variant === "default" ? "bg-white text-black hover:bg-zinc-200" : "border-[#30363d] text-[#e6edf3] hover:bg-[#21262d]"}
                      >
                        {btnText}
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      <Dialog 
        open={!!selectedOrg} 
        onOpenChange={(open) => {
          if (!open) {
            setSelectedOrg(null);
            joinMutation.reset();
          }
        }}
      >
        <DialogContent className="sm:max-w-[425px] border-[#30363d] bg-[#161b22] text-[#e6edf3]">
          <DialogHeader>
            <DialogTitle className="text-white">Request to Join</DialogTitle>
            <DialogDescription className="text-[#7d8590]">
              Send a message to the owner of {selectedOrg?.name}. They will need to approve your request before you can join.
            </DialogDescription>
          </DialogHeader>

          {joinMutation.isError && (
            <div className="p-3 text-sm text-red-400 bg-red-950/40 border border-red-900/50 rounded-md">
              {(joinMutation.error as any)?.message || "Failed to submit request."}
            </div>
          )}

          <div className="grid gap-4 py-4">
            <Textarea
              placeholder="Hi, I'd like to contribute to your projects."
              className="min-h-[120px] resize-none border-[#30363d] bg-[#0d1117] text-[#e6edf3] placeholder:text-[#7d8590] focus-visible:ring-1 focus-visible:ring-blue-500"
              value={joinMessage}
              onChange={(e) => {
                setJoinMessage(e.target.value);
                if (joinMutation.isError) joinMutation.reset();
              }}
            />
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                setSelectedOrg(null);
                joinMutation.reset();
              }}
              className="text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d]"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (selectedOrg) {
                  joinMutation.mutate(selectedOrg.id);
                }
              }}
              disabled={joinMutation.isPending}
              className="bg-white text-black hover:bg-zinc-200"
            >
              {joinMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
