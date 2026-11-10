import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bug, reanalyzeOrganizationBug, reanalyzeWorkspaceBug } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Zap, BrainCircuit, AlertCircle, FileCode2, Info } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface BugIntelligenceProps {
  bug: Bug;
  organizationId?: string;
  workspaceId?: string;
}

export function BugIntelligence({ bug, organizationId, workspaceId }: BugIntelligenceProps) {
  const queryClient = useQueryClient();
  const [isReanalyzing, setIsReanalyzing] = useState(false);

  const reanalyzeMutation = useMutation({
    mutationFn: async () => {
      if (workspaceId) {
        await reanalyzeWorkspaceBug(workspaceId, bug.id);
      } else if (organizationId) {
        await reanalyzeOrganizationBug(organizationId, bug.id);
      }
    },
    onSuccess: () => {
      if (workspaceId) {
        queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId, "bugs"] });
      } else if (organizationId) {
        queryClient.invalidateQueries({ queryKey: ["organization", organizationId, "bugs"] });
      }
      // Invalidate specific bug if we have a detail endpoint
    },
    onSettled: () => {
      setIsReanalyzing(false);
    }
  });

  const handleReanalyze = () => {
    setIsReanalyzing(true);
    reanalyzeMutation.mutate();
  };

  if (!bug.classification_status || bug.classification_status === "PENDING") {
    return (
      <Card className="bg-zinc-950/50 border-white/5 backdrop-blur-sm">
        <CardHeader className="pb-3 border-b border-white/5">
          <CardTitle className="text-lg font-medium text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-indigo-400" />
              ELARA Intelligence
            </div>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={handleReanalyze} 
              disabled={isReanalyzing}
              className="bg-zinc-950 border-white/10 text-xs h-7"
            >
              {isReanalyzing ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Zap className="w-3 h-3 mr-1" />}
              Force Re-Analyze
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 flex flex-col items-center justify-center py-8">
          <div className="flex items-center gap-2 text-zinc-400 mb-4">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Analysis pending...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (bug.classification_status === "ANALYZING") {
    return (
      <Card className="bg-zinc-950/50 border-white/5 backdrop-blur-sm">
        <CardHeader className="pb-3 border-b border-white/5">
          <CardTitle className="text-lg font-medium text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-indigo-400" />
              ELARA Intelligence
            </div>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={handleReanalyze} 
              disabled={isReanalyzing}
              className="bg-zinc-950 border-white/10 text-xs h-7"
            >
              {isReanalyzing ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Zap className="w-3 h-3 mr-1" />}
              Force Re-Analyze
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 flex flex-col items-center justify-center py-8">
          <div className="flex items-center gap-2 text-indigo-400 mb-4">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm font-medium">ELARA is currently analyzing this bug...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (bug.classification_status === "FAILED") {
    return (
      <Card className="bg-rose-950/10 border-rose-500/20 backdrop-blur-sm">
        <CardHeader className="pb-3 border-b border-rose-500/10">
          <CardTitle className="text-lg font-medium text-rose-400 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Analysis Failed
            </div>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={handleReanalyze} 
              disabled={isReanalyzing}
              className="bg-zinc-950 border-white/10 text-xs h-7"
            >
              {isReanalyzing ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Zap className="w-3 h-3 mr-1" />}
              Retry Analysis
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <p className="text-sm text-zinc-400">
            The AI engine encountered an error while trying to classify this bug.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (bug.classification_status === "INSUFFICIENT_EVIDENCE") {
    return (
      <Card className="bg-amber-950/10 border-amber-500/20 backdrop-blur-sm">
        <CardHeader className="pb-3 border-b border-amber-500/10">
          <CardTitle className="text-lg font-medium text-amber-400 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Info className="w-5 h-5" />
              Insufficient Evidence
            </div>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={handleReanalyze} 
              disabled={isReanalyzing}
              className="bg-zinc-950 border-white/10 text-xs h-7"
            >
              {isReanalyzing ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Zap className="w-3 h-3 mr-1" />}
              Re-Analyze
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <p className="text-sm text-zinc-400">
            ELARA could not find enough contextual evidence (e.g. stack traces, logs, linked code) to make a definitive classification. Please add more details to the bug description or link relevant repositories.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-zinc-950/50 border-white/5 backdrop-blur-sm overflow-hidden">
      <CardHeader className="pb-3 border-b border-white/5 bg-indigo-500/5">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-medium text-indigo-400 flex items-center gap-2">
            <BrainCircuit className="w-5 h-5" />
            ELARA Intelligence
          </CardTitle>
          <div className="flex items-center gap-3">
            {bug.classification_confidence && (
              <Badge variant="outline" className="bg-indigo-500/10 text-indigo-300 border-indigo-500/20 font-mono text-xs">
                Confidence: {Math.round(bug.classification_confidence * 100)}%
              </Badge>
            )}
            <Button 
              size="sm" 
              variant="outline" 
              onClick={handleReanalyze} 
              disabled={isReanalyzing}
              className="bg-zinc-950 border-white/10 text-xs h-7"
            >
              {isReanalyzing ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Zap className="w-3 h-3 mr-1 text-indigo-400" />}
              Re-Analyze
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pt-5 space-y-6">
        {/* Taxonomy Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">Primary Taxonomy</h4>
            {bug.primary_bug_type ? (
              <div className="inline-flex items-center px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-sm font-medium text-white">
                {bug.primary_bug_type.replace(/_/g, ' ')}
              </div>
            ) : (
              <span className="text-sm text-zinc-500">None identified</span>
            )}
          </div>
          
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">Secondary Types</h4>
            <div className="flex flex-wrap gap-2">
              {bug.secondary_bug_types && bug.secondary_bug_types.length > 0 ? (
                bug.secondary_bug_types.map(t => (
                  <Badge key={t} variant="secondary" className="bg-zinc-800 text-zinc-300 hover:bg-zinc-700">
                    {t.replace(/_/g, ' ')}
                  </Badge>
                ))
              ) : (
                <span className="text-sm text-zinc-500">None</span>
              )}
            </div>
          </div>
        </div>

        {/* Tags */}
        {bug.ai_tags && bug.ai_tags.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">Semantic Tags</h4>
            <div className="flex flex-wrap gap-1.5">
              {bug.ai_tags.map(tag => (
                <Badge key={tag} variant="outline" className="border-indigo-500/20 text-indigo-300 bg-indigo-500/5 px-1.5 py-0 text-xs">
                  #{tag}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Reasoning */}
        {bug.classification_reasoning && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">Reasoning</h4>
            <div className="text-sm text-zinc-300 leading-relaxed bg-zinc-900/50 p-3 rounded-md border border-white/5">
              {bug.classification_reasoning}
            </div>
          </div>
        )}

        {/* Root Cause Hypothesis */}
        {bug.root_cause_hypothesis && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">Root Cause Hypothesis</h4>
            <div className="text-sm text-indigo-200/80 leading-relaxed bg-indigo-950/20 p-3 rounded-md border border-indigo-500/10">
              {bug.root_cause_hypothesis}
            </div>
          </div>
        )}

        {/* Evidence */}
        {bug.classification_evidence && bug.classification_evidence.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">Retrieved Evidence</h4>
            <Accordion type="single" collapsible className="w-full">
              {bug.classification_evidence.map((evidence, idx) => (
                <AccordionItem key={idx} value={`item-${idx}`} className="border-white/5">
                  <AccordionTrigger className="text-sm hover:no-underline py-2 text-zinc-300 hover:text-white">
                    <div className="flex items-center gap-2">
                      <FileCode2 className="w-4 h-4 text-zinc-500" />
                      {evidence.source === 'code' ? (
                        <span>{evidence.file_path || "Code"} {evidence.start_line ? `(L${evidence.start_line}-L${evidence.end_line})` : ''}</span>
                      ) : (
                        <span className="capitalize">{evidence.source.replace(/_/g, ' ')}</span>
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-zinc-400 text-sm">
                    <div className="bg-zinc-900/80 p-3 rounded border border-white/5 mt-1">
                      <div className="font-medium text-zinc-300 mb-1">Description:</div>
                      {evidence.description}
                      {evidence.symbol && (
                        <div className="mt-2">
                          <span className="text-zinc-500">Symbol: </span>
                          <span className="font-mono text-xs bg-zinc-800 px-1 py-0.5 rounded text-zinc-300">{evidence.symbol}</span>
                        </div>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        )}
        
        {bug.classified_at && (
          <div className="text-[10px] text-zinc-600 flex justify-end">
            Classified at {new Date(bug.classified_at).toLocaleString()} (v{bug.classification_version || "1.0"})
          </div>
        )}
      </CardContent>
    </Card>
  );
}
