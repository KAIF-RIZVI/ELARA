"use client";

import React from "react";
import { WorkspaceProvider } from "@/contexts/workspace-context";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { useSidebar } from "@/contexts/sidebar-context";

export default function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { slug: string };
}) {
  const { isMobileOpen, setIsMobileOpen, isCollapsed, width, isDragging } = useSidebar();

  return (
    <WorkspaceProvider slug={params.slug}>
      <div className={`flex h-screen overflow-hidden bg-black ${isDragging ? "select-none" : ""}`}>
        {/* Desktop Movable Resizable Sidebar */}
        <aside
          style={{ width: isCollapsed ? 0 : `${width}px` }}
          className={`
            hidden md:block flex-shrink-0 h-full relative z-20
            ${isDragging ? "" : "transition-[width] duration-200 ease-out"}
            ${isCollapsed ? "border-r-0 overflow-hidden" : ""}
          `}
        >
          <div className="h-full w-full overflow-hidden" style={{ width: `${width}px` }}>
            <Sidebar workspaceSlug={params.slug} />
          </div>
        </aside>

        {/* Mobile Slide-out Drawer */}
        <div 
          className={`
            fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] transform transition-transform duration-300 ease-in-out md:hidden
            ${isMobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"}
          `}
        >
          <Sidebar onClose={() => setIsMobileOpen(false)} workspaceSlug={params.slug} />
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto bg-black p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl w-full">
              {children}
            </div>
          </main>
        </div>

        {/* Mobile Backdrop Overlay */}
        {isMobileOpen && (
          <div 
            className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm md:hidden animate-in fade-in duration-200"
            onClick={() => setIsMobileOpen(false)}
            aria-hidden="true"
          />
        )}
      </div>
    </WorkspaceProvider>
  );
}
