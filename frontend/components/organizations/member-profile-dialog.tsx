"use client";

import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, MapPin, Clock, GitBranch, Briefcase, BookOpen, Bug, Folder, Star, Zap } from "lucide-react";
import { fetchMemberProfile } from "@/lib/api-client";

interface MemberProfileDialogProps {
  organizationId: string;
  userId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MemberProfileDialog({ organizationId, userId, open, onOpenChange }: MemberProfileDialogProps) {
  const { data: profile, isLoading, error } = useQuery({
    queryKey: ["memberProfile", organizationId, userId],
    queryFn: () => fetchMemberProfile(organizationId, userId!),
    enabled: !!userId && open,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] bg-zinc-950 border-zinc-800 text-zinc-100 p-0 overflow-hidden shadow-2xl">
        <DialogTitle className="sr-only">Member Profile</DialogTitle>
        <DialogDescription className="sr-only">View member profile details.</DialogDescription>
        
        <div className="bg-gradient-to-r from-zinc-900 to-zinc-950 px-6 py-8 border-b border-zinc-800 relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none transform translate-x-1/3 -translate-y-1/3"></div>
          
          {isLoading && (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
              <p className="text-zinc-400">Loading profile...</p>
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center justify-center py-12 text-red-400">
              <p>Failed to load profile. They might not be in this organization.</p>
            </div>
          )}

          {profile && (
            <div className="flex flex-col md:flex-row gap-6 items-start relative z-10">
              <Avatar className="w-24 h-24 border-4 border-zinc-900 shadow-xl bg-zinc-800">
                <AvatarImage src={profile.avatar_url || ""} />
                <AvatarFallback className="text-2xl font-bold bg-zinc-800 text-zinc-300">
                  {profile.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-2xl font-bold text-white tracking-tight">{profile.full_name || "Unknown User"}</h2>
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-medium tracking-wide">
                    {profile.organization_role}
                  </Badge>
                  {profile.developer_title && (
                    <Badge variant="secondary" className="bg-zinc-800 text-zinc-300 font-normal">
                      {profile.developer_title}
                    </Badge>
                  )}
                  {profile.availability_status && (
                    <Badge variant="outline" className="bg-green-500/10 text-green-400 border-green-500/20 flex items-center gap-1.5 px-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                      {profile.availability_status}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-4 text-sm text-zinc-400 pt-1">
                  {profile.location && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" />
                      <span>{profile.location}</span>
                    </div>
                  )}
                  {profile.timezone && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4" />
                      <span>{profile.timezone}</span>
                    </div>
                  )}
                  {profile.github_username && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-white/5 text-sm font-medium">
                      <GitBranch className="w-4 h-4" />
                      {profile.github_username}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {profile && (
          <div className="p-6 overflow-y-auto max-h-[60vh] space-y-8 bg-zinc-950">
            {profile.bio && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2 uppercase tracking-wider">
                  <Briefcase className="w-4 h-4 text-zinc-400" />
                  About
                </h3>
                <p className="text-zinc-400 leading-relaxed text-sm">{profile.bio}</p>
              </div>
            )}

            {profile.skills && Object.keys(profile.skills).length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2 uppercase tracking-wider">
                  <Zap className="w-4 h-4 text-zinc-400" />
                  Skills & Expertise
                </h3>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(profile.skills).map(([key, value]) => (
                    <Badge key={key} variant="outline" className="bg-zinc-900 border-zinc-800 text-zinc-300 font-normal">
                      {key}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2 uppercase tracking-wider">
                <Star className="w-4 h-4 text-zinc-400" />
                Contributions & Activity
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Card className="bg-zinc-900/50 border-zinc-800/50 shadow-none">
                  <CardContent className="p-4 flex flex-col items-center text-center justify-center space-y-1">
                    <Folder className="w-5 h-5 text-zinc-400 mb-1" />
                    <span className="text-2xl font-bold text-white">{profile.projects_participated}</span>
                    <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Projects</span>
                  </CardContent>
                </Card>
                <Card className="bg-zinc-900/50 border-zinc-800/50 shadow-none">
                  <CardContent className="p-4 flex flex-col items-center text-center justify-center space-y-1">
                    <BookOpen className="w-5 h-5 text-zinc-400 mb-1" />
                    <span className="text-2xl font-bold text-white">{profile.repositories_connected}</span>
                    <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Repositories</span>
                  </CardContent>
                </Card>
                <Card className="bg-zinc-900/50 border-zinc-800/50 shadow-none">
                  <CardContent className="p-4 flex flex-col items-center text-center justify-center space-y-1">
                    <Bug className="w-5 h-5 text-zinc-400 mb-1" />
                    <span className="text-2xl font-bold text-white">{profile.assigned_bugs}</span>
                    <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Assigned Bugs</span>
                  </CardContent>
                </Card>
                <Card className="bg-zinc-900/50 border-zinc-800/50 shadow-none">
                  <CardContent className="p-4 flex flex-col items-center text-center justify-center space-y-1">
                    <Zap className="w-5 h-5 text-primary mb-1" />
                    <span className="text-2xl font-bold text-white">{profile.resolved_bugs}</span>
                    <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Resolved</span>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* FUTURE AI PLACEHOLDER */}
            {/* 
            <div className="space-y-3 opacity-50 filter grayscale">
              <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2 uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-purple-400" />
                AI Intelligence (Coming Soon)
              </h3>
              <Card className="bg-zinc-900/30 border-dashed border-zinc-800 shadow-none">
                <CardContent className="p-6 text-center space-y-2">
                  <p className="text-zinc-500 text-sm">GraphCodeBERT Expertise Similarity Score will appear here.</p>
                </CardContent>
              </Card>
            </div>
            */}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
