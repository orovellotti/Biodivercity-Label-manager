import * as React from "react";
import { Link, useLocation } from "wouter";
import { useGetMe } from "@workspace/api-client-react";
import { useLogoutMutation, useMarkNotificationReadMutation } from "@/hooks/use-api";
import { useListNotifications } from "@workspace/api-client-react";
import { 
  LayoutDashboard, FolderOpen, FileCheck, ShieldCheck, 
  Users, Bell, LogOut, Menu, X, ChevronDown, Mail, Download
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Badge } from "./ui";

export function Layout({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading } = useGetMe();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  if (isLoading) return <div className="min-h-screen bg-background flex items-center justify-center"><img src={`${import.meta.env.BASE_URL}images/biodivercity-logo.png`} alt="BiodiverCity" className="h-12 animate-pulse" /></div>;
  if (!user) {
    const base = import.meta.env.BASE_URL.replace(/\/$/, "");
    window.location.href = `${base}/login`;
    return null;
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-card border-r flex flex-col transition-transform duration-300 lg:translate-x-0 lg:static",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="h-16 flex items-center px-6 border-b">
          <img src={`${import.meta.env.BASE_URL}images/biodivercity-logo.png`} alt="BiodiverCity" className="h-9" />
          <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>
        
        <div className="p-4 flex-1 overflow-y-auto space-y-1">
          <div className="mb-4 px-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Navigation</p>
          </div>
          
          <NavItem href="/" icon={<LayoutDashboard size={18} />} label="Tableau de bord" />
          <NavItem href="/projects" icon={<FolderOpen size={18} />} label="Dossiers" />
          
          {(user.role === 'admin' || user.role === 'evaluator') && (
            <NavItem href="/evaluations" icon={<FileCheck size={18} />} label="Mes Évaluations" />
          )}

          {user.role === 'admin' && (
            <>
              <div className="mt-8 mb-4 px-3 pt-4 border-t">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Administration</p>
              </div>
              <NavItem href="/referentials" icon={<ShieldCheck size={18} />} label="Référentiels" />
              <NavItem href="/users" icon={<Users size={18} />} label="Utilisateurs" />
              <NavItem href="/email-templates" icon={<Mail size={18} />} label="Modèles d'e-mail" />
              <NavItem href="/exports" icon={<Download size={18} />} label="Exports" />
            </>
          )}
        </div>

        <div className="p-4 border-t bg-muted/30">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="h-9 w-9 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold">
              {user.fullName.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{user.fullName}</p>
              <p className="text-xs text-muted-foreground capitalize truncate">{user.role}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-card border-b flex items-center justify-between px-4 sm:px-6 sticky top-0 z-30 shadow-sm shadow-black/5">
          <button className="lg:hidden p-2 -ml-2 text-muted-foreground" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-6 w-6" />
          </button>
          
          <div className="flex-1" />
          
          <div className="flex items-center gap-4">
            <NotificationsMenu />
            <UserMenu userName={user.fullName} />
          </div>
        </header>
        
        <div className="flex-1 overflow-auto p-4 sm:p-8">
          <div className="max-w-6xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

function NavItem({ href, icon, label }: { href: string, icon: React.ReactNode, label: string }) {
  const [location] = useLocation();
  const isActive = location === href || (href !== '/' && location.startsWith(href));
  
  return (
    <Link 
      href={href} 
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
        isActive 
          ? "bg-primary/10 text-primary" 
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      {icon}
      {label}
    </Link>
  );
}

function NotificationsMenu() {
  const [open, setOpen] = React.useState(false);
  const { data: notifications } = useListNotifications({ unreadOnly: true });
  const markRead = useMarkNotificationReadMutation();
  
  const count = notifications?.length || 0;

  return (
    <div className="relative">
      <button 
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-full hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
      >
        <Bell className="h-5 w-5" />
        {count > 0 && (
          <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 bg-destructive rounded-full ring-2 ring-card" />
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 bg-card border rounded-2xl shadow-xl z-50 overflow-hidden py-2">
            <div className="px-4 py-2 border-b flex justify-between items-center">
              <h4 className="font-semibold text-sm">Notifications</h4>
              {count > 0 && <Badge variant="secondary">{count} nouvelles</Badge>}
            </div>
            <div className="max-h-96 overflow-y-auto">
              {count === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                  Aucune notification
                </div>
              ) : (
                notifications?.map(n => (
                  <div key={n.id} className="px-4 py-3 hover:bg-muted/50 cursor-pointer border-b last:border-0 transition-colors" onClick={() => { markRead.mutate({ id: n.id }); setOpen(false); }}>
                    <p className="text-sm font-medium text-foreground">{n.title}</p>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{n.message}</p>
                    <p className="text-[10px] text-muted-foreground/70 mt-2">{new Date(n.createdAt).toLocaleDateString('fr-FR')}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function UserMenu({ userName }: { userName: string }) {
  const [open, setOpen] = React.useState(false);
  const logout = useLogoutMutation();

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 hover:bg-muted py-1.5 px-2 rounded-xl transition-colors">
        <div className="h-8 w-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-sm">
          {userName.charAt(0)}
        </div>
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-48 bg-card border rounded-xl shadow-xl z-50 py-1">
            <button 
              onClick={() => logout.mutate()}
              className="w-full flex items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Déconnexion
            </button>
          </div>
        </>
      )}
    </div>
  );
}
