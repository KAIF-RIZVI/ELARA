"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Bell, Check, Inbox, CircleDot, UserPlus, FileSignature, AlertCircle,
  CheckCircle2, Info, AlertTriangle, Bug, Code, Zap, CreditCard, ShieldAlert,
  Clock
} from "lucide-react";
import { formatDistanceToNow, isToday, isYesterday } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  fetchNotifications, 
  fetchUnreadCount, 
  markNotificationRead, 
  markAllNotificationsRead,
  NotificationResponse,
  NotificationType,
  NotificationPriority
} from "@/lib/api-client";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function NotificationsDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();

  const { data: unreadData } = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: fetchUnreadCount,
    refetchInterval: 30000 // Poll every 30s
  });

  const { data: notificationsData, isLoading } = useQuery({
    queryKey: ["notifications", "list"],
    queryFn: () => fetchNotifications(20),
    enabled: isOpen
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    }
  });

  const markAllReadMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    }
  });

  const handleNotificationClick = (notif: NotificationResponse) => {
    if (!notif.is_read) {
      markReadMutation.mutate(notif.id);
    }
    if (notif.action_url) {
      router.push(notif.action_url);
      setIsOpen(false);
    }
  };

  const notifications = notificationsData?.items || [];
  const unreadCount = unreadData?.unread_count || 0;

  // Group notifications
  const today = notifications.filter(n => isToday(new Date(n.created_at)));
  const yesterday = notifications.filter(n => isYesterday(new Date(n.created_at)));
  const earlier = notifications.filter(n => !isToday(new Date(n.created_at)) && !isYesterday(new Date(n.created_at)));

  const getIcon = (type: NotificationType) => {
    if (type.includes("JOIN") || type.includes("INVIT")) return UserPlus;
    if (type.includes("BUG")) return Bug;
    if (type.includes("REPOS")) return Code;
    if (type.includes("AI")) return Zap;
    if (type.includes("PAYMENT") || type.includes("SUBSCRIPTION")) return CreditCard;
    if (type.includes("SECURITY")) return ShieldAlert;
    if (type.includes("ALERT")) return AlertCircle;
    return Info;
  };

  const getPriorityColor = (priority: NotificationPriority) => {
    switch(priority) {
      case "CRITICAL": return "text-rose-500 bg-rose-500/10 border-rose-500/20";
      case "WARNING": return "text-orange-500 bg-orange-500/10 border-orange-500/20";
      case "SUCCESS": return "text-emerald-500 bg-emerald-500/10 border-emerald-500/20";
      default: return "text-blue-500 bg-blue-500/10 border-blue-500/20";
    }
  };

  const renderGroup = (title: string, group: NotificationResponse[]) => {
    if (group.length === 0) return null;
    return (
      <div className="mb-4 last:mb-0">
        <h4 className="text-xs font-medium text-[#7d8590] uppercase tracking-wider mb-2 px-1">{title}</h4>
        <div className="space-y-1">
          {group.map(n => {
            const Icon = getIcon(n.type);
            const priorityClasses = getPriorityColor(n.priority);
            
            return (
              <div 
                key={n.id}
                onClick={() => handleNotificationClick(n)}
                className={`p-3 rounded-md border flex gap-3 cursor-pointer transition-all ${
                  n.is_read 
                    ? "bg-transparent border-transparent hover:bg-[#21262d]/50" 
                    : "bg-[#21262d]/30 border-[#30363d] hover:bg-[#21262d]/70"
                }`}
              >
                <div className="shrink-0 mt-0.5 relative">
                  <div className={`p-2 rounded-full border ${priorityClasses}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  {!n.is_read && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#2f81f7] border-2 border-[#161b22]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2 mb-0.5">
                    <p className={`text-sm font-medium truncate ${n.is_read ? "text-[#7d8590]" : "text-[#e6edf3]"}`}>
                      {n.title}
                    </p>
                    <span className="text-[10px] text-[#7d8590] shrink-0 whitespace-nowrap mt-0.5">
                      {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-xs text-[#7d8590] line-clamp-2 leading-relaxed">
                    {n.message}
                  </p>
                  {n.action_label && (
                    <div className="mt-2 text-xs font-medium text-[#2f81f7] hover:text-[#58a6ff] transition-colors flex items-center">
                      {n.action_label} &rarr;
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger className="inline-flex items-center justify-center rounded-md h-8 w-8 border border-[#30363d] bg-[#161b22] hover:bg-[#21262d] text-[#7d8590] hover:text-[#e6edf3] transition-all relative group focus:outline-none focus:ring-0 cursor-pointer">
        <Bell className="w-4 h-4 transition-transform group-hover:scale-110" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#2f81f7] border border-[#010409]" />
        )}
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-[380px] p-0 bg-[#161b22] border-[#30363d] shadow-2xl overflow-hidden rounded-lg">
        <div className="flex items-center justify-between p-4 border-b border-[#21262d] bg-[#161b22]">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-[#e6edf3]">Notifications</h3>
            {unreadCount > 0 && (
              <span className="bg-[#2f81f7]/20 text-[#2f81f7] text-xs font-medium px-2 py-0.5 rounded-full border border-[#2f81f7]/30">
                {unreadCount} new
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => markAllReadMutation.mutate()}
              className="h-8 px-2 text-xs text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d]"
            >
              <Check className="w-3 h-3 mr-1" />
              Mark all read
            </Button>
          )}
        </div>
        
        <ScrollArea className="h-[400px]">
          <div className="p-2">
            {isLoading ? (
              <div className="p-4 text-center text-sm text-[#7d8590] flex flex-col items-center">
                <Clock className="w-5 h-5 mb-2 animate-spin opacity-50" />
                Loading...
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-[#21262d] border border-[#30363d] flex items-center justify-center mb-3">
                  <Inbox className="w-5 h-5 text-[#7d8590]" />
                </div>
                <p className="text-sm font-medium text-[#e6edf3] mb-1">You're all caught up</p>
                <p className="text-xs text-[#7d8590]">No new notifications.</p>
              </div>
            ) : (
              <>
                {renderGroup("Today", today)}
                {renderGroup("Yesterday", yesterday)}
                {renderGroup("Earlier", earlier)}
              </>
            )}
          </div>
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
