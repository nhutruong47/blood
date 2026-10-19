import { useState, useMemo, useEffect } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Droplet,
  AlertCircle,
  Calendar,
  Settings,
  Inbox,
  Loader2,
} from "lucide-react";
import { EmptyState } from "@/shared/components/EmptyState";
import { formatRelativeTime } from "@/shared/utils/format";
import { customInstance } from "@/shared/api/axios-instance";
import { toast } from "sonner";

type NotificationType = "request" | "emergency" | "appointment" | "system";

interface NotificationItem {
  id: number;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  type: NotificationType;
}

type FilterType = "all" | "unread" | "request" | "emergency" | "appointment" | "system";

const FILTER_LABELS: Record<FilterType, string> = {
  all: "All",
  unread: "Unread",
  request: "Requests",
  emergency: "Alerts",
  appointment: "Appointments",
  system: "System",
};

const TYPE_ICON: Record<NotificationType, typeof Bell> = {
  request: Droplet,
  emergency: AlertCircle,
  appointment: Calendar,
  system: Settings,
};

const TYPE_COLOR: Record<NotificationType, string> = {
  request: "bg-red-100 text-red-700",
  emergency: "bg-orange-100 text-orange-700",
  appointment: "bg-blue-100 text-blue-700",
  system: "bg-slate-100 text-slate-700",
};

function inferType(refType?: string, title?: string): NotificationType {
  const t = (refType || "").toLowerCase() + " " + (title || "").toLowerCase();
  if (t.includes("emergency") || t.includes("urgent")) return "emergency";
  if (t.includes("request")) return "request";
  if (t.includes("appointment") || t.includes("schedule")) return "appointment";
  return "system";
}

export function NotificationInbox() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");

  const fetchNotifications = () => {
    customInstance<{ data?: { content?: any[] } }>({ url: "/api/notifications", method: "GET" })
      .then((res: any) => {
        const content = res?.data?.content || res?.content || (Array.isArray(res?.data) ? res.data : []);
        const mapped: NotificationItem[] = content.map((n: any) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          createdAt: n.createdAt,
          read: Boolean(n.read || n.status === "READ"),
          type: inferType(n.referenceType, n.title),
        }));
        setNotifications(mapped);
      })
      .catch(() => {
        setNotifications([]);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const filtered = useMemo(() => {
    if (filter === "all") return notifications;
    if (filter === "unread") return notifications.filter((n) => !n.read);
    return notifications.filter((n) => n.type === filter);
  }, [notifications, filter]);

  const markAllRead = async () => {
    try {
      await customInstance({ url: "/api/notifications/read-all", method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success("All notifications marked as read");
    } catch {
      toast.error("Could not mark all notifications as read");
    }
  };

  const markRead = async (id: number) => {
    try {
      await customInstance({ url: `/api/notifications/${id}/read`, method: "POST" });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      toast.error("Could not mark notification as read");
    }
  };

  const counts: Record<FilterType, number> = {
    all: notifications.length,
    unread: unreadCount,
    request: notifications.filter((n) => n.type === "request").length,
    emergency: notifications.filter((n) => n.type === "emergency").length,
    appointment: notifications.filter((n) => n.type === "appointment").length,
    system: notifications.filter((n) => n.type === "system").length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
            <Bell className="w-5 h-5 text-red-600" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
            {unreadCount > 0 && (
              <p className="text-sm text-slate-500">
                <span className="font-semibold text-red-600">{unreadCount}</span> unread
              </p>
            )}
          </div>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 border border-red-200 rounded-xl hover:bg-red-50 transition-colors"
          >
            <CheckCheck className="w-4 h-4" aria-hidden="true" />
            Mark all as read
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-1.5 flex flex-wrap gap-1" role="tablist" aria-label="Filter notifications">
        {(Object.keys(FILTER_LABELS) as FilterType[]).map((f) => {
          const isActive = filter === f;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              role="tab"
              aria-selected={isActive}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2 ${
                isActive
                  ? "bg-red-50 text-red-700"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              {FILTER_LABELS[f]}
              {counts[f] > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-xs rounded-full ${
                    isActive ? "bg-red-200 text-red-800" : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {counts[f]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Notifications list */}
      {loading ? (
        <div className="p-12 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
          <p>Loading notifications...</p>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No notifications"
          description={
            filter === "unread"
              ? "You're all caught up! No unread notifications."
              : "No notifications yet. You will receive updates about your appointments, requests, and alerts here."
          }
          icon={<Inbox className="w-8 h-8 text-slate-400" aria-hidden="true" />}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {filtered.map((notif) => {
            const Icon = TYPE_ICON[notif.type];
            const colorClass = TYPE_COLOR[notif.type];
            return (
              <article
                key={notif.id}
                className={`p-4 hover:bg-slate-50 transition-colors ${!notif.read ? "bg-blue-50/30" : ""}`}
                aria-label={`${notif.title}, ${notif.read ? "read" : "unread"}`}
              >
                <div className="flex items-start gap-3">
                  {!notif.read && (
                    <span
                      className="w-2 h-2 bg-red-500 rounded-full mt-2 flex-shrink-0"
                      aria-label="Unread indicator"
                    />
                  )}
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${colorClass}`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1">
                      <h3
                        className={`font-semibold ${!notif.read ? "text-slate-900" : "text-slate-700"}`}
                      >
                        {notif.title}
                      </h3>
                      {notif.createdAt && (
                        <time
                          className="text-xs text-slate-500 flex-shrink-0"
                          dateTime={notif.createdAt}
                        >
                          {formatRelativeTime(notif.createdAt)}
                        </time>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{notif.body}</p>
                    {!notif.read && (
                      <button
                        onClick={() => markRead(notif.id)}
                        className="mt-2 text-xs text-red-600 hover:text-red-700 inline-flex items-center gap-1 font-medium"
                        aria-label={`Mark "${notif.title}" as read`}
                      >
                        <Check className="w-3 h-3" aria-hidden="true" />
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
