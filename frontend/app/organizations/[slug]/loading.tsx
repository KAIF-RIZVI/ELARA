import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="flex h-full min-h-[50vh] w-full items-center justify-center p-8 animate-in fade-in duration-500">
      <div className="flex flex-col items-center gap-4 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-500" />
        <p className="text-sm text-zinc-400 animate-pulse">Loading organization data...</p>
      </div>
    </div>
  );
}
