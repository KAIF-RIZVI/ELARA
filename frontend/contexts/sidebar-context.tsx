"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

interface SidebarContextType {
  width: number;
  isCollapsed: boolean;
  isMobileOpen: boolean;
  isDragging: boolean;
  setWidth: (width: number) => void;
  setIsCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
  setIsMobileOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  toggleSidebar: () => void;
  resetWidth: () => void;
  startDragging: (e: React.MouseEvent) => void;
}

const DEFAULT_WIDTH = 256;
const MIN_WIDTH = 200;
const MAX_WIDTH = 480;
const STORAGE_KEY = "elara_sidebar_width";
const COLLAPSED_STORAGE_KEY = "elara_sidebar_collapsed";

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [width, setWidthState] = useState<number>(DEFAULT_WIDTH);
  const [isCollapsed, setIsCollapsedState] = useState<boolean>(false);
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Initialize from localStorage safely on client mount
  useEffect(() => {
    try {
      const savedWidth = localStorage.getItem(STORAGE_KEY);
      if (savedWidth) {
        const parsed = parseInt(savedWidth, 10);
        if (!isNaN(parsed) && parsed >= MIN_WIDTH && parsed <= MAX_WIDTH) {
          setWidthState(parsed);
        }
      }

      const savedCollapsed = localStorage.getItem(COLLAPSED_STORAGE_KEY);
      if (savedCollapsed !== null) {
        setIsCollapsedState(savedCollapsed === "true");
      }
    } catch {
      // Ignore localStorage errors (e.g. incognito)
    }
  }, []);

  const setWidth = useCallback((newWidth: number) => {
    const clamped = Math.min(Math.max(newWidth, MIN_WIDTH), MAX_WIDTH);
    setWidthState(clamped);
    try {
      localStorage.setItem(STORAGE_KEY, clamped.toString());
    } catch {}
  }, []);

  const setIsCollapsed = useCallback((action: boolean | ((prev: boolean) => boolean)) => {
    setIsCollapsedState((prev) => {
      const next = typeof action === "function" ? action(prev) : action;
      try {
        localStorage.setItem(COLLAPSED_STORAGE_KEY, next.toString());
      } catch {}
      return next;
    });
  }, []);

  const resetWidth = useCallback(() => {
    setWidth(DEFAULT_WIDTH);
    setIsCollapsed(false);
  }, [setWidth, setIsCollapsed]);

  const toggleSidebar = useCallback(() => {
    // If on mobile (viewport < 768), toggle mobile drawer
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setIsMobileOpen((prev) => !prev);
    } else {
      // On desktop, toggle collapse
      setIsCollapsed((prev) => !prev);
    }
  }, [setIsCollapsed]);

  // Handle drag-to-resize
  const startDragging = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);

    const startX = e.clientX;
    const initialWidth = width;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const targetWidth = initialWidth + deltaX;

      if (targetWidth < MIN_WIDTH - 40) {
        // Snap to collapsed if dragged very small
        setIsCollapsed(true);
      } else {
        if (isCollapsed) {
          setIsCollapsed(false);
        }
        const clamped = Math.min(Math.max(targetWidth, MIN_WIDTH), MAX_WIDTH);
        setWidthState(clamped);
      }
    };

    const onMouseUp = (upEvent: MouseEvent) => {
      setIsDragging(false);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";

      const finalDeltaX = upEvent.clientX - startX;
      const finalWidth = initialWidth + finalDeltaX;
      if (finalWidth >= MIN_WIDTH) {
        const clamped = Math.min(Math.max(finalWidth, MIN_WIDTH), MAX_WIDTH);
        try {
          localStorage.setItem(STORAGE_KEY, clamped.toString());
        } catch {}
      }
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  }, [width, isCollapsed, setIsCollapsed]);

  // Universal shortcut (Ctrl+B / Cmd+B) to toggle sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleSidebar();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  return (
    <SidebarContext.Provider
      value={{
        width,
        isCollapsed,
        isMobileOpen,
        isDragging,
        setWidth,
        setIsCollapsed,
        setIsMobileOpen,
        toggleSidebar,
        resetWidth,
        startDragging,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
}

