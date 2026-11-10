"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { useParams } from "next/navigation";
import { OrganizationProvider } from "@/contexts/organization-context";
import { useSidebar } from "@/contexts/sidebar-context";

export default function OrganizationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isMobileOpen, setIsMobileOpen, isCollapsed, width, isDragging } = useSidebar();
  const params = useParams();
  const slug = params.slug as string;

  return (
    <OrganizationProvider slug={slug}>
      <div className={`flex h-screen bg-black overflow-hidden selection:bg-[#2f81f7]/30 ${isDragging ? "select-none" : ""}`}>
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
            <Sidebar orgSlug={slug} />
          </div>
        </aside>

        {/* Mobile Slide-out Drawer */}
        <div 
          className={`
            fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] transform transition-transform duration-300 ease-in-out md:hidden
            ${isMobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"}
          `}
        >
          <Sidebar onClose={() => setIsMobileOpen(false)} orgSlug={slug} />
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Header />
          <main className="flex-1 overflow-auto bg-black relative">
            <div className="relative z-10">
              {children}
            </div>
          </main>
        </div>

        {/* Mobile Sidebar Overlay */}
        {isMobileOpen && (
          <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 md:hidden animate-in fade-in duration-200"
            onClick={() => setIsMobileOpen(false)}
          />
        )}
      </div>
    </OrganizationProvider>
  );
}
