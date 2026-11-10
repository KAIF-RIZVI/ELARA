"use client";

import { useOrganization } from "@/contexts/organization-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetcher, OrganizationSettings } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Save, Shield, Settings2, Globe, Cpu, CreditCard, AlertTriangle, Copy, Check, Users, Activity, Key } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { TeamsTab } from "@/components/organizations/settings/teams-tab";
import { AuditLogsTab } from "@/components/organizations/settings/audit-logs-tab";
import { OrganizationApiKeysTab } from "@/components/organizations/settings/api-keys-tab";

export default function OrganizationSettingsPage() {
  const { organization, currentMember } = useOrganization();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [copiedId, setCopiedId] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const isOwner = currentMember?.role === "OWNER";
  const canManageSettings = isOwner || currentMember?.role === "ADMIN";

  const { data: settings, isLoading } = useQuery<OrganizationSettings>({
    queryKey: ["organization_settings", organization?.id],
    queryFn: () => fetcher(`/api/v1/organizations/${organization?.id}/settings`),
    enabled: !!organization?.id && canManageSettings,
  });

  // Basic Form State
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    website: "",
    discoverable: false,
    join_policy: "CLOSED",
    allow_member_invites: true,
    ai_enabled: true,
  });

  useEffect(() => {
    if (organization && settings) {
      setFormData({
        name: organization.name || "",
        description: organization.description || "",
        website: (organization as any).website || "",
        discoverable: (organization as any).discoverable || false,
        join_policy: (organization as any).join_policy || "CLOSED",
        allow_member_invites: settings.allow_member_invites,
        ai_enabled: settings.ai_enabled,
      });
    }
  }, [organization, settings]);

  const updateOrgMutation = useMutation({
    mutationFn: (data: any) => 
      fetcher(`/api/v1/organizations/${organization?.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          description: data.description,
          website: data.website,
          discoverable: data.discoverable,
          join_policy: data.join_policy
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization"] });
    },
  });

  const updateSettingsMutation = useMutation({
    mutationFn: (data: any) => 
      fetcher(`/api/v1/organizations/${organization?.id}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          allow_member_invites: data.allow_member_invites,
          ai_enabled: data.ai_enabled
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization_settings"] });
    },
  });

  const handleSave = () => {
    updateOrgMutation.mutate(formData);
    updateSettingsMutation.mutate(formData);
  };

  const handleDeleteOrganization = async () => {
    if (!organization?.id || deleteConfirmName !== organization.name) return;
    
    setIsDeleting(true);
    setDeleteError("");
    
    try {
      await fetcher(`/api/v1/organizations/${organization.id}`, {
        method: "DELETE",
      });
      
      // Poll for deletion status
      const pollInterval = setInterval(async () => {
        try {
          const status: any = await fetcher(`/api/v1/organizations/${organization.id}/deletion-status`);
          if (status.status === "DELETED" || status.status === "ALREADY_DELETED") {
            clearInterval(pollInterval);
            queryClient.invalidateQueries();
            router.push("/dashboard");
          } else if (status.status !== "DELETING") {
            clearInterval(pollInterval);
            setDeleteError("Failed to delete organization. Please check logs or try again.");
            setIsDeleting(false);
          }
        } catch (e: any) {
          // If we get a 404, the org is likely gone.
          if (e.status === 404) {
            clearInterval(pollInterval);
            queryClient.invalidateQueries();
            router.push("/dashboard");
          }
        }
      }, 2000);
      
    } catch (err: any) {
      setDeleteError(err.message || "Failed to initiate deletion. Please try again.");
      setIsDeleting(false);
    }
  };

  if (!canManageSettings && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <Shield className="w-12 h-12 text-red-500/50" />
        <h2 className="text-xl font-medium text-white">Access Denied</h2>
        <p className="text-zinc-400">You must be an Admin or Owner to view settings.</p>
        <Button variant="outline">
          <Link href={`/organizations/${organization?.slug}`}>Go Back</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto p-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Organization Settings</h1>
          <p className="text-muted-foreground mt-2">Manage preferences, security, and billing for {organization?.name}</p>
        </div>
        <Button 
          onClick={handleSave} 
          disabled={updateOrgMutation.isPending || updateSettingsMutation.isPending}
          className="gap-2 bg-blue-600 hover:bg-blue-700 text-white"
        >
          {updateOrgMutation.isPending || updateSettingsMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Changes
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <Tabs defaultValue="general" className="w-full space-y-6">
          <TabsList className="bg-zinc-900/50 border border-white/5 h-12 w-full justify-start overflow-x-auto rounded-lg">
            <TabsTrigger value="general" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-white">
              <Settings2 className="w-4 h-4 mr-2" />
              General
            </TabsTrigger>
            <TabsTrigger value="teams" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-white">
              <Users className="w-4 h-4 mr-2" />
              Teams
            </TabsTrigger>
            <TabsTrigger value="audit" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-white">
              <Activity className="w-4 h-4 mr-2" />
              Audit Logs
            </TabsTrigger>
            <TabsTrigger value="api-keys" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-white">
              <Key className="w-4 h-4 mr-2" />
              API Keys
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-6 m-0 outline-none">
          <Card className="bg-zinc-900/50 border-white/5">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Settings2 className="w-5 h-5 text-zinc-400" />
                <CardTitle className="text-white">General Information</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="org-id">Organization ID</Label>
                <div className="flex items-center gap-2">
                  <Input 
                    id="org-id" 
                    value={organization?.id || ""} 
                    readOnly
                    className="bg-zinc-950 border-zinc-800 text-zinc-400 font-mono text-sm"
                  />
                  <Button
                    variant="outline"
                    type="button"
                    size="icon"
                    className="border-zinc-800 hover:bg-zinc-800 shrink-0"
                    onClick={() => {
                      if (organization?.id) {
                        navigator.clipboard.writeText(organization.id);
                        setCopiedId(true);
                        setTimeout(() => setCopiedId(false), 2000);
                      }
                    }}
                  >
                    {copiedId ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-zinc-400" />}
                  </Button>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="name">Organization Name</Label>
                <Input 
                  id="name" 
                  value={formData.name} 
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="bg-zinc-950 border-zinc-800"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Input 
                  id="description" 
                  value={formData.description} 
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="bg-zinc-950 border-zinc-800"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="website">Website</Label>
                <Input 
                  id="website" 
                  value={formData.website} 
                  onChange={(e) => setFormData({...formData, website: e.target.value})}
                  className="bg-zinc-950 border-zinc-800"
                  placeholder="https://example.com"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/50 border-white/5">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-400" />
                <CardTitle className="text-white">Security & Access</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-zinc-950/50 rounded-lg border border-white/5">
                <div>
                  <h4 className="font-medium text-zinc-200">Allow Member Invitations</h4>
                  <p className="text-sm text-zinc-400">Allow admins to invite new members via email.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={formData.allow_member_invites} onChange={(e) => setFormData({...formData, allow_member_invites: e.target.checked})} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 bg-zinc-950/50 rounded-lg border border-white/5">
                <div>
                  <h4 className="font-medium text-zinc-200">Discoverable</h4>
                  <p className="text-sm text-zinc-400">Allow users to find this organization in public search.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={formData.discoverable} onChange={(e) => setFormData({...formData, discoverable: e.target.checked})} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 bg-zinc-950/50 rounded-lg border border-white/5">
                <div>
                  <h4 className="font-medium text-zinc-200">Join Policy</h4>
                  <p className="text-sm text-zinc-400">Control how users can join your organization.</p>
                </div>
                <select 
                  className="bg-zinc-900 border border-white/10 text-white text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5"
                  value={formData.join_policy}
                  onChange={(e) => setFormData({...formData, join_policy: e.target.value})}
                >
                  <option value="CLOSED">Invitation Only</option>
                  <option value="REQUEST_TO_JOIN">Request to Join</option>
                  <option value="OPEN">Anyone Can Join</option>
                </select>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/50 border-white/5">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-purple-400" />
                <CardTitle className="text-white">AI Intelligence</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-zinc-950/50 rounded-lg border border-white/5">
                <div>
                  <h4 className="font-medium text-zinc-200">Enable AI Features</h4>
                  <p className="text-sm text-zinc-400">Allow AI agents to index repositories and assist developers.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={formData.ai_enabled} onChange={(e) => setFormData({...formData, ai_enabled: e.target.checked})} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-red-950/10 border-red-900/30">
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <CardTitle className="text-red-500">Danger Zone</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-zinc-200">Delete Organization</h4>
                  <p className="text-sm text-zinc-400">Permanently remove this organization and all data.</p>
                </div>
                <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                  <DialogTrigger
                    render={
                      <Button variant="destructive" disabled={!isOwner}>
                        {isOwner ? "Delete Organization" : "Owner Only"}
                      </Button>
                    }
                  />
                  <DialogContent className="bg-zinc-950 border-red-900/30 sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle className="text-red-500 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" />
                        Delete Organization
                      </DialogTitle>
                      <DialogDescription className="text-zinc-400">
                        This action cannot be undone. This will permanently delete the
                        <strong className="text-white mx-1">{organization?.name}</strong>
                        organization, including all its repositories, settings, and vector data.
                      </DialogDescription>
                    </DialogHeader>
                    
                    <div className="space-y-4 py-4">
                      {deleteError && (
                        <div className="p-3 text-sm text-red-400 border border-red-500/20 bg-red-500/10 rounded-md">
                          {deleteError}
                        </div>
                      )}
                      <div className="space-y-2">
                        <Label htmlFor="confirm-name" className="text-zinc-300">
                          Please type <strong>{organization?.name}</strong> to confirm.
                        </Label>
                        <Input
                          id="confirm-name"
                          value={deleteConfirmName}
                          onChange={(e) => setDeleteConfirmName(e.target.value)}
                          className="bg-zinc-900 border-zinc-700"
                          autoComplete="off"
                          disabled={isDeleting}
                        />
                      </div>
                    </div>
                    
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)} disabled={isDeleting}>
                        Cancel
                      </Button>
                      <Button 
                        variant="destructive" 
                        disabled={deleteConfirmName !== organization?.name || isDeleting}
                        onClick={handleDeleteOrganization}
                      >
                        {isDeleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                        I understand, delete this organization
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
          </TabsContent>

          <TabsContent value="teams" className="m-0 outline-none">
            <TeamsTab />
          </TabsContent>

          <TabsContent value="audit" className="m-0 outline-none">
            <AuditLogsTab />
          </TabsContent>

          <TabsContent value="api-keys" className="m-0 outline-none">
            <OrganizationApiKeysTab 
              organizationId={organization?.id || ""} 
              canManageKeys={canManageSettings} 
            />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
