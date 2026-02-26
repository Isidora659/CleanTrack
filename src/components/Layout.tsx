import { ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, WashingMachine, Shield, CalendarPlus, LayoutDashboard, UserPlus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

export default function Layout({ children }: { children: ReactNode }) {
  const { profile, isAdmin, signOut } = useAuth();
  const location = useLocation();

  const studentLinks = [
    { to: "/dashboard", label: "Pregled", icon: LayoutDashboard },
    { to: "/booking", label: "Zakaži", icon: CalendarPlus },
  ];

  const adminLinks = [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/machines", label: "Mašine", icon: WashingMachine },
    { to: "/admin/users", label: "Korisnici", icon: UserPlus },
  ];

  const links = isAdmin ? adminLinks : studentLinks;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-card/80 backdrop-blur-sm">
        <div className="container mx-auto flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <WashingMachine className="w-4 h-4 text-primary" />
            </div>
            <span className="font-bold text-lg tracking-tight">CleanTrack</span>
            {isAdmin && (
              <span className="ml-1 px-2 py-0.5 rounded-full bg-accent/10 text-accent text-xs font-medium flex items-center gap-1">
                <Shield className="w-3 h-3" /> Admin
              </span>
            )}
          </div>
          <nav className="hidden sm:flex items-center gap-1">
            {links.map((l) => (
              <Link key={l.to} to={l.to}>
                <Button
                  variant={location.pathname === l.to ? "secondary" : "ghost"}
                  size="sm"
                  className="gap-1.5"
                >
                  <l.icon className="w-4 h-4" />
                  {l.label}
                </Button>
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">
              {profile?.broj_kartice} · {profile?.dom}
            </span>
            <Button variant="ghost" size="icon" onClick={signOut}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
        {/* Mobile nav */}
        <nav className="sm:hidden flex border-t">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="flex-1">
              <Button
                variant={location.pathname === l.to ? "secondary" : "ghost"}
                className="w-full rounded-none gap-1.5 h-12"
                size="sm"
              >
                <l.icon className="w-4 h-4" />
                {l.label}
              </Button>
            </Link>
          ))}
        </nav>
      </header>
      <main className="container mx-auto px-4 py-6 max-w-5xl">{children}</main>
    </div>
  );
}
