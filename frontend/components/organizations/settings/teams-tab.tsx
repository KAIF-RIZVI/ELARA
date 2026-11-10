"use client";

import { useOrganization } from "@/contexts/organization-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetcher, TeamResponse, TeamMemberResponse } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Users, Trash2, Shield } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function TeamsTab() {
  const { organization, currentMember } = useOrganization();
  const queryClient = useQueryClient();
  const canManage = currentMember?.role === "OWNER" || currentMember?.role === "ADMIN";

  const [newTeamName, setNewTeamName] = useState("");
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

  const { data: teams, isLoading: loadingTeams } = useQuery<TeamResponse[]>({
    queryKey: ["teams", organization?.id],
    queryFn: () => fetcher(`/api/v1/organizations/${organization?.id}/teams`),
    enabled: !!organization?.id,
  });

  const { data: teamMembers, isLoading: loadingMembers } = useQuery<TeamMemberResponse[]>({
    queryKey: ["team_members", organization?.id, selectedTeamId],
    queryFn: () => fetcher(`/api/v1/organizations/${organization?.id}/teams/${selectedTeamId}/members`),
    enabled: !!organization?.id && !!selectedTeamId,
  });

  const { data: orgMembers } = useQuery<any[]>({
    queryKey: ["members", organization?.id],
    queryFn: () => fetcher(`/api/v1/organizations/${organization?.id}/members`),
    enabled: !!organization?.id && canManage && !!selectedTeamId,
  });

  const createTeamMutation = useMutation({
    mutationFn: (name: string) =>
      fetcher(`/api/v1/organizations/${organization?.id}/teams`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description: "" }),
      }),
    onSuccess: () => {
      setNewTeamName("");
      queryClient.invalidateQueries({ queryKey: ["teams", organization?.id] });
    },
  });

  const deleteTeamMutation = useMutation({
    mutationFn: (teamId: string) =>
      fetcher(`/api/v1/organizations/${organization?.id}/teams/${teamId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      setSelectedTeamId(null);
      queryClient.invalidateQueries({ queryKey: ["teams", organization?.id] });
    },
  });

  const addMemberMutation = useMutation({
    mutationFn: ({ teamId, userId }: { teamId: string; userId: string }) =>
      fetcher(`/api/v1/organizations/${organization?.id}/teams/${teamId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId }),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["team_members", organization?.id, variables.teamId] });
      queryClient.invalidateQueries({ queryKey: ["teams", organization?.id] });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: ({ teamId, userId }: { teamId: string; userId: string }) =>
      fetcher(`/api/v1/organizations/${organization?.id}/teams/${teamId}/members/${userId}`, {
        method: "DELETE",
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["team_members", organization?.id, variables.teamId] });
      queryClient.invalidateQueries({ queryKey: ["teams", organization?.id] });
    },
  });

  if (loadingTeams) {
    return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="grid md:grid-cols-3 gap-6 animate-in fade-in">
      <div className="md:col-span-1 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-white">Teams</h3>
        </div>
        
        {canManage && (
          <div className="flex gap-2">
            <Input 
              placeholder="New team name..." 
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              className="bg-zinc-900 border-zinc-800"
            />
            <Button 
              onClick={() => createTeamMutation.mutate(newTeamName)}
              disabled={!newTeamName || createTeamMutation.isPending}
              size="icon"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        )}

        <div className="space-y-2">
          {teams?.length === 0 && (
            <div className="text-sm text-zinc-500 text-center py-4">No teams created yet.</div>
          )}
          {teams?.map((team) => (
            <button
              key={team.id}
              onClick={() => setSelectedTeamId(team.id)}
              className={`w-full text-left p-3 rounded-lg border transition-colors flex items-center justify-between ${
                selectedTeamId === team.id 
                  ? "bg-primary/10 border-primary/50" 
                  : "bg-zinc-900/50 border-white/5 hover:border-white/10 hover:bg-zinc-800/50"
              }`}
            >
              <div>
                <div className="font-medium text-white text-sm">{team.name}</div>
                <div className="text-xs text-zinc-500">{team.members_count} members</div>
              </div>
              <Users className={`w-4 h-4 ${selectedTeamId === team.id ? "text-primary" : "text-zinc-600"}`} />
            </button>
          ))}
        </div>
      </div>

      <div className="md:col-span-2">
        {selectedTeamId ? (
          <Card className="bg-zinc-900/50 border-white/5 h-full">
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="text-white">{teams?.find(t => t.id === selectedTeamId)?.name}</CardTitle>
                <CardDescription>Manage team members and roles</CardDescription>
              </div>
              {canManage && (
                <Button 
                  variant="destructive" 
                  size="sm"
                  onClick={() => deleteTeamMutation.mutate(selectedTeamId)}
                  disabled={deleteTeamMutation.isPending}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Team
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              {canManage && (
                <div className="flex items-end gap-4 p-4 border border-zinc-800 rounded-lg bg-zinc-950/50">
                  <div className="flex-1 space-y-1.5">
                    <Label>Add Member to Team</Label>
                    <Select 
                      onValueChange={(val) => {
                        if (val) addMemberMutation.mutate({ teamId: selectedTeamId, userId: val });
                      }}
                    >
                      <SelectTrigger className="bg-zinc-900 border-zinc-800">
                        <SelectValue placeholder="Select an organization member..." />
                      </SelectTrigger>
                      <SelectContent>
                        {orgMembers?.filter(m => !teamMembers?.find(tm => tm.user_id === m.user_id)).map(member => (
                          <SelectItem key={member.user_id} value={member.user_id}>
                            {member.user?.full_name || member.user?.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <h4 className="text-sm font-medium text-zinc-400">Team Members ({teamMembers?.length || 0})</h4>
                {loadingMembers ? (
                  <div className="flex justify-center py-4"><Loader2 className="w-6 h-6 animate-spin text-zinc-500" /></div>
                ) : teamMembers?.length === 0 ? (
                  <div className="text-center py-8 text-zinc-500 bg-zinc-950/50 rounded-lg border border-zinc-800/50">
                    No members in this team yet.
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {teamMembers?.map(member => (
                      <div key={member.id} className="flex items-center justify-between p-3 rounded-lg border border-zinc-800/50 bg-zinc-950/50">
                        <div className="flex items-center gap-3">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={member.avatar_url || ""} />
                            <AvatarFallback className="bg-zinc-800 text-xs">
                              {member.full_name?.charAt(0) || member.email.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-sm font-medium text-white">{member.full_name || "Unknown User"}</div>
                            <div className="text-xs text-zinc-500">{member.email}</div>
                          </div>
                        </div>
                        {canManage && (
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                            onClick={() => removeMemberMutation.mutate({ teamId: selectedTeamId, userId: member.user_id })}
                            disabled={removeMemberMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-zinc-500 border border-dashed border-zinc-800 rounded-lg bg-zinc-900/20">
            <Shield className="w-12 h-12 mb-4 text-zinc-700" />
            <p>Select a team from the sidebar to manage it.</p>
          </div>
        )}
      </div>
    </div>
  );
}
