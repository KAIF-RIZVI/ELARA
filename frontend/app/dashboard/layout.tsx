"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { useSidebar } from "@/contexts/sidebar-context";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isMobileOpen, setIsMobileOpen, isCollapsed, width, isDragging } = useSidebar();

  return (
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
          <Sidebar />
        </div>
      </aside>

      {/* Mobile Slide-out Drawer */}
      <div 
        className={`
          fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] transform transition-transform duration-300 ease-in-out md:hidden
          ${isMobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"}
        `}
      >
        <Sidebar onClose={() => setIsMobileOpen(false)} />
      </div>

      {/* Main Content */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto bg-black relative">
          <div className="container mx-auto p-4 md:p-6 lg:p-8 max-w-7xl relative z-10">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm md:hidden animate-in fade-in duration-200"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
    </div>
  );
}
