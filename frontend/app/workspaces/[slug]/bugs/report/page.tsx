"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetcher, Workspace, Bug } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, ArrowLeft, Bug as BugIcon, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useParams, useRouter } from "next/navigation";

const bugFormSchema = z.object({
  title: z.string().min(1, "Title is required").max(255, "Title is too long"),
  description: z.string().min(1, "Description is required"),
  priority: z.enum(["P0", "P1", "P2", "P3", "P4"]),
  severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]),
  environment: z.string().optional(),
  reproduction_steps: z.string().optional(),
  expected_behavior: z.string().optional(),
  actual_behavior: z.string().optional(),
  repository_id: z.string().optional(),
  frequency: z.string().optional(),
  affected_version_or_commit: z.string().optional(),
});

type BugFormValues = z.infer<typeof bugFormSchema>;

export default function ReportBugPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const { data: workspaces } = useQuery<Workspace[]>({
    queryKey: ["workspaces"],
    queryFn: () => fetcher("/api/v1/workspaces"),
  });
  const activeWorkspaceId = workspaces?.[0]?.id;

  const { data: repositories } = useQuery<any[]>({
    queryKey: ["workspace_repositories", activeWorkspaceId],
    queryFn: () => fetcher(`/api/v1/repositories?workspace_id=${activeWorkspaceId}`),
    enabled: !!activeWorkspaceId,
  });

  const form = useForm<BugFormValues>({
    resolver: zodResolver(bugFormSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "P2",
      severity: "MEDIUM",
      environment: "",
      reproduction_steps: "",
      expected_behavior: "",
      actual_behavior: "",
      repository_id: "none",
      frequency: "",
      affected_version_or_commit: "",
    },
  });

  const createBugMutation = useMutation({
    mutationFn: async (values: BugFormValues) => {
      if (!activeWorkspaceId) throw new Error("Workspace not found");
      
      // Parse environment if provided as JSON, otherwise send as a simple key-value
      let environmentObj = null;
      if (values.environment) {
        try {
          environmentObj = JSON.parse(values.environment);
        } catch {
          environmentObj = { "info": values.environment };
        }
      }

      const payload = {
        title: values.title,
        description: values.description,
        priority: values.priority,
        severity: values.severity,
        environment: environmentObj,
        reproduction_steps: values.reproduction_steps || null,
        expected_behavior: values.expected_behavior || null,
        actual_behavior: values.actual_behavior || null,
        repository_id: values.repository_id !== "none" ? values.repository_id : undefined,
        frequency: values.frequency || null,
        affected_version_or_commit: values.affected_version_or_commit || null,
      };

      const bug = await fetcher<Bug>(`/api/v1/workspaces/${activeWorkspaceId}/bugs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      return bug;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["workspace", activeWorkspaceId, "bugs"] });
      router.push(`/workspaces/${workspaces?.[0]?.slug}/bugs/${data.id}`);
    },
    onError: (err: any) => {
      setError(err.message || "Failed to report bug.");
    },
  });

  const onSubmit = (values: BugFormValues) => {
    setError(null);
    createBugMutation.mutate(values);
  };

  return (
    <div className="flex flex-col gap-8 pb-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d]">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#e6edf3] mb-2">Report a Bug</h1>
          <p className="text-[#7d8590]">Create a new bug directly in this workspace.</p>
        </div>
      </div>

      <Card className="bg-[#161b22] border-[#30363d] shadow-sm rounded-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#e6edf3]">
            <BugIcon className="w-5 h-5 text-[#2f81f7]" />
            Bug Details
          </CardTitle>
          <CardDescription className="text-[#7d8590]">
            Provide as much detail as possible to help the team resolve this issue quickly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-6 p-4 rounded-md bg-rose-500/10 border border-rose-500/20 flex items-center gap-3 text-rose-400">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#e6edf3] mb-1.5">Title <span className="text-rose-500">*</span></label>
                <Input 
                  {...form.register("title")}
                  placeholder="Summarize the issue"
                  className="bg-[#0d1117] border-[#30363d] text-[#e6edf3] placeholder:text-[#7d8590]"
                />
                {form.formState.errors.title && (
                  <p className="text-rose-400 text-xs mt-1.5">{form.formState.errors.title.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[#e6edf3] mb-1.5">Description <span className="text-rose-500">*</span></label>
                <Textarea 
                  {...form.register("description")}
                  placeholder="Provide a detailed description of the bug..."
                  className="bg-[#0d1117] border-[#30363d] text-[#e6edf3] placeholder:text-[#7d8590] min-h-[120px]"
                />
                {form.formState.errors.description && (
                  <p className="text-rose-400 text-xs mt-1.5">{form.formState.errors.description.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-[#e6edf3] mb-1.5">Priority</label>
                  <Select 
                    defaultValue={form.getValues("priority")}
                    onValueChange={(val) => form.setValue("priority", val as any)}
                  >
                    <SelectTrigger className="bg-[#0d1117] border-[#30363d] text-[#e6edf3]">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#161b22] border-[#30363d] text-[#e6edf3]">
                      <SelectItem value="P0">P0 - Critical</SelectItem>
                      <SelectItem value="P1">P1 - High</SelectItem>
                      <SelectItem value="P2">P2 - Medium</SelectItem>
                      <SelectItem value="P3">P3 - Low</SelectItem>
                      <SelectItem value="P4">P4 - Trivial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-[#e6edf3] mb-1.5">Severity</label>
                  <Select 
                    defaultValue={form.getValues("severity")}
                    onValueChange={(val) => form.setValue("severity", val as any)}
                  >
                    <SelectTrigger className="bg-[#0d1117] border-[#30363d] text-[#e6edf3]">
                      <SelectValue placeholder="Select severity" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#161b22] border-[#30363d] text-[#e6edf3]">
                      <SelectItem value="CRITICAL">Critical</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="LOW">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#e6edf3] mb-1.5">Reproduction Steps</label>
                <Textarea 
                  {...form.register("reproduction_steps")}
                  placeholder="1. Go to...\n2. Click on...\n3. See error..."
                  className="bg-[#0d1117] border-[#30363d] text-[#e6edf3] placeholder:text-[#7d8590] min-h-[100px]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-[#e6edf3] mb-1.5">Expected Behavior</label>
                  <Textarea 
                    {...form.register("expected_behavior")}
                    placeholder="What should have happened?"
                    className="bg-[#0d1117] border-[#30363d] text-[#e6edf3] placeholder:text-[#7d8590] min-h-[100px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#e6edf3] mb-1.5">Actual Behavior</label>
                  <Textarea 
                    {...form.register("actual_behavior")}
                    placeholder="What actually happened?"
                    className="bg-[#0d1117] border-[#30363d] text-[#e6edf3] placeholder:text-[#7d8590] min-h-[100px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-[#e6edf3] mb-1.5">Repository (Optional)</label>
                  <Select 
                    defaultValue={form.getValues("repository_id")}
                    onValueChange={(val) => form.setValue("repository_id", val)}
                  >
                    <SelectTrigger className="bg-[#0d1117] border-[#30363d] text-[#e6edf3]">
                      <SelectValue placeholder="Select repository" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#161b22] border-[#30363d] text-[#e6edf3]">
                      <SelectItem value="none">No repository</SelectItem>
                      {repositories?.map((repo: any) => (
                        <SelectItem key={repo.id} value={repo.id}>{repo.full_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#e6edf3] mb-1.5">Affected Version / Commit (Optional)</label>
                  <Input 
                    {...form.register("affected_version_or_commit")}
                    placeholder="e.g. v1.2.3 or 1a2b3c4"
                    className="bg-[#0d1117] border-[#30363d] text-[#e6edf3] placeholder:text-[#7d8590]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#e6edf3] mb-1.5">Frequency (Optional)</label>
                <Input 
                  {...form.register("frequency")}
                  placeholder="e.g. Always, Sometimes, Rare"
                  className="bg-[#0d1117] border-[#30363d] text-[#e6edf3] placeholder:text-[#7d8590]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#e6edf3] mb-1.5">Environment Details (Optional)</label>
                <Input 
                  {...form.register("environment")}
                  placeholder="e.g. Chrome 114, Windows 11, Staging"
                  className="bg-[#0d1117] border-[#30363d] text-[#e6edf3] placeholder:text-[#7d8590]"
                />
              </div>
            </div>

            <div className="pt-6 border-t border-[#21262d] flex justify-end gap-3">
              <Button type="button" variant="outline" className="bg-[#21262d] border-[#30363d] text-[#e6edf3] hover:bg-[#30363d]" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="bg-[#238636] hover:bg-[#2ea043] text-white border border-[#238636] min-w-[120px]"
                disabled={createBugMutation.isPending || !activeWorkspaceId}
              >
                {createBugMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                {createBugMutation.isPending ? "Submitting..." : "Submit Bug"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
