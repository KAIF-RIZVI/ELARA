const fs = require('fs');
const path = require('path');

const personalRoutes = ['ai'];
const orgRoutes = ['projects', 'repos', 'bugs', 'ai', 'teams', 'team', 'settings'];

function createPlaceholder(basePath, route, title, desc) {
    const dir = path.join(__dirname, 'app', basePath, route);
    fs.mkdirSync(dir, { recursive: true });
    
    const content = `"use client";

import { Construction } from "lucide-react";

export default function PlaceholderPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center space-y-6">
      <div className="w-20 h-20 rounded-2xl bg-zinc-900 border border-white/5 flex items-center justify-center">
        <Construction className="w-10 h-10 text-muted-foreground" />
      </div>
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-white">${title}</h1>
        <p className="text-muted-foreground max-w-md mx-auto">
          ${desc}
        </p>
      </div>
    </div>
  );
}
`;
    fs.writeFileSync(path.join(dir, 'page.tsx'), content);
}

personalRoutes.forEach(r => createPlaceholder('workspaces/[slug]', r, 'AI Playground (Coming Soon)', 'The personal AI assistant is currently being provisioned.'));

orgRoutes.forEach(r => {
    let title = r.charAt(0).toUpperCase() + r.slice(1);
    createPlaceholder('organizations/[slug]', r, 'Enterprise ' + title + ' (Phase 2)', 'This enterprise capability will be securely migrated and activated in Phase 2.');
});

console.log("Placeholder pages generated successfully.");
