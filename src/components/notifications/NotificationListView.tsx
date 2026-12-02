import { useState, useEffect, useCallback, useRef } from "react";
import {
  Bell,
  CheckCheck,
  Check,
  ShieldAlert,
  FileText,
  FlaskConical,
  Pill,
  KeyRound,
  RefreshCw,
  Building,
  Trash2,
} from "lucide-react";
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotificationItem,
} from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { PageHeader } from "../ui/PageHeader";
import { Button } from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";
import type { NotificationItem, NotificationCategory } from "../../types/api";
import type { NavigationRoute } from "../layout/navigation";

interface NotificationListViewProps {
  onNavigate?: (route: NavigationRoute) => void;
}

export function NotificationListView({ onNavigate }: NotificationListViewProps) {
  const { user, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [unreadOnly, setUnreadOnly] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const activeUserIdRef = useRef<string | null>(null);

  const loadNotifications = useCallback(async () => {
    const currentUserId = user?.id || null;
    activeUserIdRef.current = currentUserId;

    if (!isAuthenticated || !currentUserId) {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications({
        limit: 50,
        unreadOnly: unreadOnly || undefined,
      });
      if (activeUserIdRef.current === currentUserId) {
        if (data?.notifications && data.notifications.length > 0) {
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount ?? data.notifications.filter((n) => !n.isRead).length);
        } else {
          setNotifications([]);
          setUnreadCount(0);
        }
      }
    } catch (err: any) {
      if (activeUserIdRef.current === currentUserId) {
        setNotifications([]);
        setUnreadCount(0);
        setError(err instanceof Error ? err.message : "Unable to load notifications. Please try again.");
      }
    } finally {
      if (activeUserIdRef.current === currentUserId) {
        setLoading(false);
      }
    }
  }, [isAuthenticated, user?.id, unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Synchronize with bell dropdown updates
  useEffect(() => {
    const handleUpdate = () => {
      loadNotifications();
    };
    window.addEventListener("swaasthsaarthi-notification-update", handleUpdate);
    return () => {
      window.removeEventListener("swaasthsaarthi-notification-update", handleUpdate);
    };
  }, [loadNotifications]);

  const handleMarkOne = async (id: string) => {
    const target = notifications.find((n) => n.notificationId === id || n._id === id);
    setError(null);
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.notificationId === id ? { ...n, isRead: true } : n))
      );
      if (target && !target.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      window.dispatchEvent(new CustomEvent("swaasthsaarthi-notification-update"));
    } catch (err: any) {
      setError(err instanceof Error ? err.message : "Failed to mark notification read.");
    }
  };

  const handleDismiss = async (id: string) => {
    const target = notifications.find((n) => n.notificationId === id || n._id === id);
    setError(null);
    try {
      await deleteNotificationItem(id);
      setNotifications((prev) => prev.filter((n) => n.notificationId !== id && n._id !== id));
      if (target && !target.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      window.dispatchEvent(new CustomEvent("swaasthsaarthi-notification-update"));
    } catch (err: any) {
      setError(err instanceof Error ? err.message : "Failed to dismiss notification.");
    }
  };

  const handleMarkAll = async () => {
    setError(null);
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      window.dispatchEvent(new CustomEvent("swaasthsaarthi-notification-update"));
    } catch (err: any) {
      setError(err instanceof Error ? err.message : "Failed to mark all notifications as read.");
    }
  };

  const getCategoryIcon = (cat: NotificationCategory) => {
    switch (cat) {
      case "CONSENT":
        return <FileText className="w-4 h-4 text-[#0F766E]" />;
      case "RECORD_ACCESS":
      case "CLINICAL_ACCESS":
        return <ShieldAlert className="w-4 h-4 text-indigo-600" />;
      case "LAB_REPORT":
        return <FlaskConical className="w-4 h-4 text-cyan-600" />;
      case "PRESCRIPTION":
      case "PHARMACY_DISPENSE":
        return <Pill className="w-4 h-4 text-emerald-600" />;
      case "ONBOARDING":
        return <Building className="w-4 h-4 text-blue-600" />;
      case "SECURITY":
        return <KeyRound className="w-4 h-4 text-amber-600" />;
      default:
        return <Bell className="w-4 h-4 text-[#7A746B]" />;
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (selectedCategory === "ALL") return true;
    if (n.category === selectedCategory) return true;
    if (selectedCategory === "RECORD_ACCESS" && (n.category === ("CLINICAL_ACCESS" as NotificationCategory) || n.category === "RECORD_ACCESS")) return true;
    if (selectedCategory === "PRESCRIPTION" && (n.category === ("PHARMACY_DISPENSE" as NotificationCategory) || n.category === "PRESCRIPTION")) return true;
    return false;
  });

  return (
    <div className="space-y-6 font-editorial-sans">
      {/* Header */}
      <PageHeader
        title="Notifications &amp; Alerts"
        description="Updates regarding consent requests, clinical reviews, lab findings, and prescriptions."
        actions={
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<CheckCheck className="w-3.5 h-3.5" />}
                onClick={handleMarkAll}
              >
                Mark all as read ({unreadCount})
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />}
              onClick={loadNotifications}
              disabled={loading}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {/* Toolbar & Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 border border-[#D0E5E1] shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs border border-[#D0E5E1] rounded-none px-3 py-1.5 bg-[#F0F7F6] text-[#191817] font-medium cursor-pointer focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#1A1918]"
          >
            <option value="ALL">All Categories</option>
            <option value="CONSENT">Consent Requests</option>
            <option value="RECORD_ACCESS">Record Access</option>
            <option value="LAB_REPORT">Lab Reports</option>
            <option value="PRESCRIPTION">Prescriptions</option>
            <option value="ONBOARDING">Care Context / Updates</option>
            <option value="SECURITY">Security &amp; Auth</option>
          </select>

          <label className="flex items-center gap-2 text-xs text-[#5C574F] cursor-pointer">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
              className="rounded-none border-[#B6D6D0] text-[#1A1918] focus:ring-[#1A1918] w-3.5 h-3.5 cursor-pointer"
            />
            <span>Unread only</span>
          </label>
        </div>

        <div className="text-xs text-[#7A746B] text-right">
          Showing <strong className="text-[#191817] font-semibold">{filteredNotifications.length}</strong> {filteredNotifications.length === 1 ? "alert" : "alerts"}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-none text-rose-800 text-xs">
          {error}
        </div>
      )}

      {/* Notifications Inbox */}
      <div className="bg-white rounded-none border border-[#D0E5E1] shadow-[0_4px_20px_rgba(26,25,24,0.04)] overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-[#7A746B] text-xs space-y-2">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#0F766E]" />
            <p>Loading notifications...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <EmptyState
            title="No Notifications"
            description="You're all caught up. Updates regarding consent authorizations, lab reports, and prescriptions will appear here."
            icon={<Bell className="w-5 h-5 text-[#0F766E]" />}
          />
        ) : (
          <div className="divide-y divide-[#D0E5E1]">
            {filteredNotifications.map((n) => (
              <div
                key={n._id}
                className={`p-4 sm:p-5 transition-colors flex items-start justify-between gap-4 ${!n.isRead ? "bg-[#F0F7F6] font-medium" : "hover:bg-[#F0F7F6]/50"
                  }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-2 rounded-none bg-white border border-[#D0E5E1] text-[#0F766E] mt-0.5 shrink-0 shadow-2xs">
                    {getCategoryIcon(n.category)}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[#191817]">
                        {n.title}
                      </span>
                      {!n.isRead && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] shrink-0" />
                      )}
                      <span className="px-2 py-0.5 rounded-none text-[10px] font-mono font-medium tracking-wider bg-[#F0F7F6] text-[#0F766E] border border-[#0F766E]/25 uppercase">
                        {n.category}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C574F] leading-relaxed font-normal">
                      {n.message}
                    </p>
                    <div className="text-[10px] text-[#7A746B] pt-0.5 font-mono">
                      {new Date(n.createdAt).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {n.relatedResourceId && (
                        <span className="ml-2 font-mono text-[#7A746B]">
                          Ref: {n.relatedResourceId}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {n.category === "CONSENT" && user?.role === "patient" && onNavigate && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={async () => {
                        if (!n.isRead) {
                          await handleMarkOne(n.notificationId);
                        }
                        onNavigate("consents");
                      }}
                    >
                      Review &amp; Approve
                    </Button>
                  )}
                  {!n.isRead && (
                    <button
                      onClick={() => handleMarkOne(n.notificationId)}
                      className="p-1.5 text-[#7A746B] hover:text-[#0F766E] hover:bg-[#F0F7F6] rounded-none transition-colors cursor-pointer border border-transparent hover:border-[#B6D6D0]"
                      title="Mark as read"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDismiss(n.notificationId)}
                    className="p-1.5 text-[#7A746B] hover:text-rose-600 hover:bg-rose-50 rounded-none transition-colors cursor-pointer border border-transparent hover:border-rose-200"
                    title="Dismiss notification"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>


    </div>
  );
}
