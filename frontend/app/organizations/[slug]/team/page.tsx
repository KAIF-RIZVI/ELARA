"use client";

import { useOrganization } from "@/contexts/organization-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetcher } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UserPlus, Loader2, MoreHorizontal, Mail, X, User, Shield, Trash2, AlertTriangle } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuGroup,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  OrganizationInvite, 
  getOrganizationJoinRequests, 
  approveJoinRequest, 
  rejectJoinRequest, 
  JoinRequest 
} from "@/lib/api-client";
import { MemberProfileDialog } from "@/components/organizations/member-profile-dialog";

export default function OrganizationMembersPage() {
  const { organization, currentMember } = useOrganization();
  const queryClient = useQueryClient();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("DEVELOPER");
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [roleMember, setRoleMember] = useState<any | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>("DEVELOPER");
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);

  const [removeTarget, setRemoveTarget] = useState<any | null>(null);
  const [isRemoveDialogOpen, setIsRemoveDialogOpen] = useState(false);
  
  const canManage = currentMember?.role === "OWNER" || currentMember?.role === "ADMIN";

  const handleViewProfile = (userId: string) => {
    setSelectedProfileId(userId);
    setIsProfileOpen(true);
  };

  const handleOpenChangeRole = (member: any) => {
    setRoleMember(member);
    setSelectedRole(member.role);
    setIsRoleDialogOpen(true);
  };

  const handleOpenRemoveMember = (member: any) => {
    setRemoveTarget(member);
    setIsRemoveDialogOpen(true);
  };

  const { data: members, isLoading: membersLoading } = useQuery<any[]>({
    queryKey: ["organization_members", organization?.id],
    queryFn: () => fetcher(`/api/v1/organizations/${organization?.id}/members`),
    enabled: !!organization?.id,
  });

  const { data: invitations, isLoading: invitesLoading } = useQuery<OrganizationInvite[]>({
    queryKey: ["organization_invitations", organization?.id],
    queryFn: () => fetcher(`/api/v1/organizations/${organization?.id}/invitations`),
    enabled: !!organization?.id && canManage,
  });

  const inviteMutation = useMutation({
    mutationFn: (data: { email: string; role: string }) => 
      fetcher(`/api/v1/organizations/${organization?.id}/members/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization_invitations", organization?.id] });
      setIsInviteOpen(false);
      setInviteEmail("");
      inviteMutation.reset();
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (inviteId: string) => 
      fetcher(`/api/v1/organizations/${organization?.id}/invitations/${inviteId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization_invitations", organization?.id] });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) => 
      fetcher(`/api/v1/organizations/${organization?.id}/members/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization_members", organization?.id] });
      setIsRoleDialogOpen(false);
      setRoleMember(null);
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) => 
      fetcher(`/api/v1/organizations/${organization?.id}/members/${userId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization_members", organization?.id] });
      setIsRemoveDialogOpen(false);
      setRemoveTarget(null);
    },
  });

  const { data: joinRequests, isLoading: joinRequestsLoading } = useQuery<JoinRequest[]>({
    queryKey: ["organization_join_requests", organization?.id],
    queryFn: () => getOrganizationJoinRequests(organization?.id as string),
    enabled: !!organization?.id && canManage,
  });

  const approveRequestMutation = useMutation({
    mutationFn: (requestId: string) => approveJoinRequest(organization?.id as string, requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization_join_requests", organization?.id] });
      queryClient.invalidateQueries({ queryKey: ["organization_members", organization?.id] });
    },
  });

  const rejectRequestMutation = useMutation({
    mutationFn: (requestId: string) => rejectJoinRequest(organization?.id as string, requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization_join_requests", organization?.id] });
    },
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Team Members</h1>
          <p className="text-muted-foreground mt-2">
            Manage your organization team members and roles.
          </p>
        </div>
        
        {canManage && (
          <Dialog open={isInviteOpen} onOpenChange={(open) => {
            setIsInviteOpen(open);
            if (!open) {
              inviteMutation.reset();
              setInviteEmail("");
            }
          }}>
            <DialogTrigger className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors cursor-pointer focus:outline-none">
              <UserPlus className="w-4 h-4" />
              <span>Invite Member</span>
            </DialogTrigger>
            <DialogContent className="bg-zinc-950 border border-zinc-800 text-zinc-100">
              <DialogHeader>
                <DialogTitle>Invite a new member</DialogTitle>
                <DialogDescription className="text-zinc-400">
                  Send an email invitation to join {organization?.name}.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                {inviteMutation.isError && (
                  <div className="p-3 text-sm text-red-400 bg-red-950/40 border border-red-900/50 rounded-md">
                    {(inviteMutation.error as any)?.message || "Failed to send invitation"}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="email">Email address</Label>
                  <Input 
                    id="email" 
                    placeholder="colleague@example.com" 
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => {
                      setInviteEmail(e.target.value);
                      if (inviteMutation.isError) inviteMutation.reset();
                    }}
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <select 
                    id="role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-white"
                  >
                    <option value="ADMIN">Admin</option>
                    <option value="PROJECT_MANAGER">Project Manager</option>
                    <option value="DEVELOPER">Developer</option>
                    <option value="QA_ENGINEER">QA Engineer</option>
                    <option value="REPORTER">Reporter</option>
                    <option value="VIEWER">Viewer</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setIsInviteOpen(false)} className="border-zinc-800 hover:bg-zinc-800 hover:text-zinc-100">Cancel</Button>
                <Button 
                  className="bg-blue-600 hover:bg-blue-700 text-white" 
                  onClick={() => inviteMutation.mutate({ email: inviteEmail, role: inviteRole })}
                  disabled={!inviteEmail || inviteMutation.isPending}
                >
                  {inviteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send Invitation"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {canManage && invitations && invitations.filter(i => i.status === 'PENDING').length > 0 && (
        <Card className="bg-zinc-900/40 border-blue-500/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg text-white">Pending Invitations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {invitations.filter(i => i.status === 'PENDING').map(invite => (
                <div key={invite.id} className="flex items-center justify-between p-3 rounded-md bg-zinc-950/50 border border-white/5">
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-zinc-500" />
                    <span className="text-sm font-medium text-zinc-200">{invite.email}</span>
                    <Badge variant="outline" className="text-xs bg-zinc-800/50">{invite.role}</Badge>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 text-zinc-400 hover:text-red-400 hover:bg-red-500/10"
                    onClick={() => revokeMutation.mutate(invite.id)}
                    disabled={revokeMutation.isPending}
                  >
                    <X className="w-4 h-4 mr-1" /> Revoke
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {canManage && joinRequests && joinRequests.length > 0 && (
        <Card className="bg-zinc-900/40 border-green-500/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg text-white">Pending Join Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {joinRequests.map(request => (
                <div key={request.id} className="flex flex-col p-4 rounded-md bg-zinc-950/50 border border-white/5 gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={request.user_avatar || ""} />
                        <AvatarFallback>{request.user_name?.charAt(0) || "U"}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="text-sm font-medium text-zinc-200">{request.user_name}</div>
                        <div className="text-xs text-zinc-500">{request.user_email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="h-8 border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800"
                        onClick={() => rejectRequestMutation.mutate(request.id)}
                        disabled={rejectRequestMutation.isPending || approveRequestMutation.isPending}
                      >
                        Reject
                      </Button>
                      <Button 
                        size="sm" 
                        className="h-8 bg-green-600/20 text-green-500 hover:bg-green-600/30 hover:text-green-400"
                        onClick={() => approveRequestMutation.mutate(request.id)}
                        disabled={rejectRequestMutation.isPending || approveRequestMutation.isPending}
                      >
                        Approve
                      </Button>
                    </div>
                  </div>
                  {request.message && (
                    <div className="text-sm text-zinc-400 bg-zinc-900/50 p-3 rounded-md italic">
                      "{request.message}"
                    </div>
                  )}
                  <div className="text-xs text-zinc-600">
                    Requested on {new Date(request.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="bg-[#161b22] border border-[#30363d]">
        <CardHeader>
          <CardTitle className="text-white">Active Members</CardTitle>
          <CardDescription className="text-zinc-400">{members?.length || 0} members in {organization?.name}</CardDescription>
        </CardHeader>
        <CardContent>
          {membersLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-2">
              {members?.map((member: any) => (
                <div key={member.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-[#21262d] border border-transparent hover:border-[#30363d] transition-colors">
                  <div className="flex items-center gap-4">
                    <Avatar>
                      <AvatarImage src={member.avatar_url || ""} />
                      <AvatarFallback className="bg-zinc-800 text-zinc-300">{member.full_name?.[0] || member.email[0].toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-medium text-zinc-100 flex items-center gap-2 cursor-pointer hover:text-white hover:underline transition-all" onClick={() => handleViewProfile(member.user_id)}>
                        {member.full_name || "Unknown"}
                        {member.user_id === currentMember?.user_id && <Badge variant="outline" className="text-[10px] h-4 py-0 px-1.5 border-blue-500/30 text-blue-400 bg-blue-500/10">You</Badge>}
                      </div>
                      <div className="text-xs text-zinc-400">{member.email}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge 
                      variant={member.role === 'OWNER' ? 'default' : 'secondary'} 
                      className={member.role === 'OWNER' 
                        ? "bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 border border-purple-500/30" 
                        : "bg-[#21262d] text-[#e6edf3] border border-[#30363d]"}
                    >
                      {member.role.replace('_', ' ')}
                    </Badge>
                    
                    {!canManage && (
                      <Button variant="ghost" size="sm" className="h-8 text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 ml-2" onClick={() => handleViewProfile(member.user_id)}>
                        View Profile
                      </Button>
                    )}
                    
                    {canManage && member.role !== 'OWNER' && (
                      <DropdownMenu>
                        <DropdownMenuTrigger 
                          className="flex items-center justify-center h-8 w-8 rounded-md text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d] border border-transparent hover:border-[#30363d] transition-all focus:outline-none cursor-pointer"
                          aria-label="Member options"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent 
                          align="end" 
                          sideOffset={6}
                          className="w-56 bg-[#161b22] border border-[#30363d] text-[#e6edf3] shadow-2xl rounded-lg p-1.5 z-50"
                        >
                          <DropdownMenuGroup>
                            <DropdownMenuLabel className="text-[11px] font-semibold text-[#7d8590] px-2 py-1 uppercase tracking-wider">
                              Member Actions
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator className="bg-[#30363d] my-1" />
                            
                            <DropdownMenuItem 
                              className="flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm text-[#e6edf3] hover:bg-[#21262d] hover:text-white cursor-pointer transition-colors"
                              onClick={() => handleViewProfile(member.user_id)}
                            >
                              <User className="w-4 h-4 text-[#7d8590]" />
                              <span>View Profile</span>
                            </DropdownMenuItem>
                            
                            <DropdownMenuItem 
                              className="flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm text-[#e6edf3] hover:bg-[#21262d] hover:text-white cursor-pointer transition-colors"
                              onClick={() => handleOpenChangeRole(member)}
                            >
                              <Shield className="w-4 h-4 text-[#7d8590]" />
                              <span>Change Role</span>
                            </DropdownMenuItem>
                            
                            <DropdownMenuSeparator className="bg-[#30363d] my-1" />
                            
                            <DropdownMenuItem 
                              className="flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 cursor-pointer transition-colors"
                              onClick={() => handleOpenRemoveMember(member)}
                            >
                              <Trash2 className="w-4 h-4 text-red-400" />
                              <span>Remove from Organization</span>
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </div>
              ))}
              
              {!members?.length && (
                <div className="text-center p-8 text-muted-foreground">
                  No members found.
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Change Role Dialog */}
      <Dialog open={isRoleDialogOpen} onOpenChange={setIsRoleDialogOpen}>
        <DialogContent className="bg-[#161b22] border border-[#30363d] text-[#e6edf3] sm:max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-400" />
              Change Member Role
            </DialogTitle>
            <DialogDescription className="text-sm text-[#7d8590]">
              Update permissions and role for <span className="font-medium text-[#e6edf3]">{roleMember?.full_name || roleMember?.email}</span>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            {updateRoleMutation.isError && (
              <div className="p-3 text-sm text-red-400 bg-red-950/40 border border-red-900/50 rounded-md">
                {(updateRoleMutation.error as any)?.message || "Failed to update member role."}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="change-role-select" className="text-xs font-semibold text-[#7d8590] uppercase tracking-wider">
                Role
              </Label>
              <select
                id="change-role-select"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="flex h-10 w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:border-blue-500 transition-colors"
              >
                <option value="ADMIN">Admin</option>
                <option value="PROJECT_MANAGER">Project Manager</option>
                <option value="DEVELOPER">Developer</option>
                <option value="QA_ENGINEER">QA Engineer</option>
                <option value="REPORTER">Reporter</option>
                <option value="VIEWER">Viewer</option>
              </select>
            </div>

            <div className="rounded-md border border-[#30363d] bg-[#0d1117] p-3 text-xs text-[#7d8590] space-y-1">
              <div className="text-[#e6edf3] font-medium">Selected: {selectedRole.replace("_", " ")}</div>
              <p className="leading-relaxed">
                {selectedRole === "ADMIN" && "Admins have full access to manage team members, invite new users, and configure organization settings."}
                {selectedRole === "DEVELOPER" && "Developers can connect repos, triage bugs, run AI remedies, and view workspace telemetry."}
                {selectedRole === "PROJECT_MANAGER" && "Project Managers can organize milestones, assign bugs, and monitor task completion."}
                {selectedRole === "QA_ENGINEER" && "QA Engineers can test, verify, reproduce defect reports, and flag regressions."}
                {selectedRole === "REPORTER" && "Reporters can submit bug reports and observe team activity."}
                {selectedRole === "VIEWER" && "Viewers have read-only privileges across all organization workspaces."}
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsRoleDialogOpen(false);
                setRoleMember(null);
              }}
              className="border-[#30363d] bg-transparent text-[#e6edf3] hover:bg-[#21262d] hover:text-white"
            >
              Cancel
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-500 text-white font-medium"
              onClick={() => {
                if (roleMember) {
                  updateRoleMutation.mutate({ userId: roleMember.user_id, role: selectedRole });
                }
              }}
              disabled={updateRoleMutation.isPending || selectedRole === roleMember?.role}
            >
              {updateRoleMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Role"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove Member Confirmation Dialog */}
      <Dialog open={isRemoveDialogOpen} onOpenChange={setIsRemoveDialogOpen}>
        <DialogContent className="bg-[#161b22] border border-[#30363d] text-[#e6edf3] sm:max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              Remove Member
            </DialogTitle>
            <DialogDescription className="text-sm text-[#7d8590]">
              Are you sure you want to remove{" "}
              <span className="font-semibold text-white">
                {removeTarget?.full_name || removeTarget?.email}
              </span>{" "}
              from <span className="text-[#e6edf3]">{organization?.name}</span>? They will lose access to all repositories, bug trackers, and organization data immediately.
            </DialogDescription>
          </DialogHeader>

          {removeMemberMutation.isError && (
            <div className="p-3 my-2 text-sm text-red-400 bg-red-950/40 border border-red-900/50 rounded-md">
              {(removeMemberMutation.error as any)?.message || "Failed to remove member."}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setIsRemoveDialogOpen(false);
                setRemoveTarget(null);
              }}
              className="border-[#30363d] bg-transparent text-[#e6edf3] hover:bg-[#21262d] hover:text-white"
            >
              Cancel
            </Button>
            <Button
              className="bg-red-600 hover:bg-red-700 text-white font-medium"
              onClick={() => {
                if (removeTarget) {
                  removeMemberMutation.mutate(removeTarget.user_id);
                }
              }}
              disabled={removeMemberMutation.isPending}
            >
              {removeMemberMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Removing...
                </>
              ) : (
                "Remove Member"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      
      {organization?.id && (
        <MemberProfileDialog 
          organizationId={organization.id} 
          userId={selectedProfileId} 
          open={isProfileOpen} 
          onOpenChange={setIsProfileOpen} 
        />
      )}
    </div>
  );
}