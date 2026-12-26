import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../core/auth/useAuth";
import { cn } from "../core/lib/utils";
import { BrandMark } from "../core/ui/Brand";
import { ConfirmDialog } from "../core/ui/ConfirmDialog";
import { Avatar, AvatarFallback } from "../core/ui/primitives/avatar";
import { Button } from "../core/ui/primitives/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "../core/ui/primitives/sidebar";
import { modules } from "./modules";

const navItems = modules
  .flatMap((module) =>
    module.nav
      ? [
          {
            id: module.id,
            label: module.nav.label,
            path: module.nav.path,
            icon: module.nav.icon,
            order: module.nav.order,
          },
        ]
      : []
  )
  .sort((a, b) => a.order - b.order);

function Brand() {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <BrandMark className="size-8" />
      <div className="min-w-0 group-data-[collapsible=icon]:hidden">
        <p className="truncate text-sm leading-tight font-semibold">BuildSphere</p>
        <p className="truncate text-xs text-muted-foreground">Sai Surya Construction</p>
      </div>
    </div>
  );
}

export function AppLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, signOut } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const email = user?.email ?? "Signed in";
  const initial = (user?.email ?? "U").charAt(0).toUpperCase();
  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);

  const handleSignOut = async () => {
    await signOut();
    setConfirmOpen(false);
    navigate("/signin", { replace: true });
  };

  return (
    <SidebarProvider defaultOpen={!document.cookie.includes("sidebar_state=false")}>
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-14 justify-center border-b">
          <Brand />
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <nav aria-label="Primary">
              <SidebarMenu className="gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive(item.path)}
                        tooltip={item.label}
                        className="h-9"
                      >
                        <NavLink to={item.path}>
                          <Icon aria-hidden="true" />
                          <span>{item.label}</span>
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </nav>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="border-t">
          <div className="flex min-w-0 items-center gap-2 group-data-[collapsible=icon]:hidden">
            <Avatar>
              <AvatarFallback className="bg-accent font-medium text-accent-foreground">
                {initial}
              </AvatarFallback>
            </Avatar>
            <p className="min-w-0 truncate text-sm" title={email}>
              {email}
            </p>
          </div>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Sign Out" onClick={() => setConfirmOpen(true)}>
                <LogOut aria-hidden="true" />
                <span>Sign Out</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b bg-card px-4">
          <SidebarTrigger className="hidden md:inline-flex" />
          <div className="md:hidden">
            <Brand />
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Sign out"
            onClick={() => setConfirmOpen(true)}
          >
            <LogOut aria-hidden="true" />
          </Button>
        </header>

        <div className="mx-auto w-full max-w-[1440px] flex-1 p-4 pb-24 md:p-6">
          <Outlet />
        </div>
      </SidebarInset>

      <nav
        aria-label="Primary mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-card pb-[env(safe-area-inset-bottom,0px)] md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const shortLabel = item.id === "attendance" ? "Attendance" : item.label;
          const active = isActive(item.path);
          return (
            <NavLink
              key={item.id}
              to={item.path}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-2 text-[10px] leading-tight",
                active ? "font-semibold text-primary" : "text-muted-foreground"
              )}
            >
              <span className={cn("rounded-full px-3 py-0.5", active && "bg-accent")}>
                <Icon className="size-4.5" aria-hidden="true" />
              </span>
              <span className="max-w-full truncate">{shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Sign out?"
        description="You will be signed out on this device and returned to the Sign In page."
        confirmLabel="Sign Out"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={handleSignOut}
      />
    </SidebarProvider>
  );
}
