import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  FileText,
  LayoutDashboard,
  LogOut,
  Receipt,
  Sparkles,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Skeleton } from "./ui/skeleton";

const NAV_ITEMS = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Transactions", href: "/transactions", icon: Receipt },
  { label: "Invoices", href: "/invoices", icon: FileText },
];

function Sidebar() {
  const [location] = useLocation();
  const { user, isAuthenticated, loading } = useAuth();
  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      window.location.href = "/";
    },
    onError: () => toast.error("Failed to log out"),
  });

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";

  return (
    <aside
      className="fixed inset-y-0 left-0 z-40 flex flex-col"
      style={{ width: 240, background: "var(--sidebar)" }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-6 py-6 border-b" style={{ borderColor: "var(--sidebar-border)" }}>
        <div
          className="flex items-center justify-center w-8 h-8 rounded-lg"
          style={{ background: "oklch(47% 0.2 264)" }}
        >
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <span
          className="text-lg font-semibold tracking-tight"
          style={{ color: "var(--sidebar-foreground)", fontFamily: "'Playfair Display', serif" }}
        >
          FlowDesk
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-6 space-y-1">
        <p
          className="px-3 mb-3 text-xs font-semibold uppercase tracking-widest"
          style={{ color: "var(--sidebar-muted, oklch(55% 0.03 264))" }}
        >
          Menu
        </p>
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const isActive = href === "/" ? location === "/" : location.startsWith(href);
          return (
            <Link key={href} href={href}>
              <div
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer",
                  isActive
                    ? "text-white"
                    : "hover:bg-white/5"
                )}
                style={
                  isActive
                    ? {
                        background: "oklch(47% 0.2 264)",
                        color: "white",
                      }
                    : { color: "var(--sidebar-foreground)" }
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="px-3 py-4 border-t" style={{ borderColor: "var(--sidebar-border)" }}>
        {loading ? (
          <div className="flex items-center gap-3 px-3 py-2">
            <Skeleton className="w-8 h-8 rounded-full" style={{ background: "oklch(25% 0.05 264)" }} />
            <Skeleton className="h-3 w-24" style={{ background: "oklch(25% 0.05 264)" }} />
          </div>
        ) : isAuthenticated && user ? (
          <div className="flex items-center gap-3 px-3 py-2">
            <Avatar className="w-8 h-8 shrink-0">
              <AvatarFallback
                className="text-xs font-semibold"
                style={{ background: "oklch(47% 0.2 264)", color: "white" }}
              >
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: "var(--sidebar-foreground)" }}>
                {user.name || "User"}
              </p>
              <p className="text-xs truncate" style={{ color: "oklch(55% 0.03 264)" }}>
                {user.email || ""}
              </p>
            </div>
            <button
              onClick={() => logoutMutation.mutate()}
              className="p-1.5 rounded-md transition-colors hover:bg-white/10 cursor-pointer"
              style={{ color: "oklch(55% 0.03 264)" }}
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <Button
            className="w-full"
            size="sm"
            onClick={() => (window.location.href = getLoginUrl())}
            style={{ background: "oklch(47% 0.2 264)", color: "white" }}
          >
            Sign In
          </Button>
        )}
      </div>
    </aside>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto" style={{ marginLeft: 240 }}>
        {children}
      </main>
    </div>
  );
}
