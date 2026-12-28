import { AppHeader } from "@/components/app-header";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getAccessToken } from "@/features/auth/services";

// Every page under this layout needs a login.
export const Route = createFileRoute("/_main")({
  beforeLoad: () => {
    if (!getAccessToken()) throw redirect({ to: "/auth" });
  },
  component: Layout,
});

function Layout() {
  return (
    // Always open on a desktop (no collapsing); on a phone it's a sheet the header's button opens.
    <SidebarProvider open style={{ "--sidebar-width": "15rem" } as React.CSSProperties}>
      <AppSidebar />
      {/* On a desktop the page is a panel set into the sidebar's darker ground, as in Linear and Vercel: a hairline
          edge, and it scrolls inside itself, so its corners and header stay put. A phone scrolls the window. */}
      <SidebarInset className="md:h-[calc(100svh-1rem)] md:border md:peer-data-[variant=inset]:rounded-lg md:peer-data-[variant=inset]:shadow-none">
        <AppHeader />

        {/*
          The panel's whole width, and the height under the header: a table fills it (and only its rows scroll), a
          longer page scrolls here, under the header. The scrollbar's lane is kept on both sides, shown or not, so
          nothing moves when it comes or goes and the page stays centred: 10px of lane + 14px = the header's 24px.
          `relative` makes it the box its absolute children are placed in (e.g. sr-only text), so they scroll with it
          instead of stretching the window below the panel.
        */}
        <div
          id="content"
          className="relative flex min-h-0 flex-1 flex-col px-4 pt-6 md:[scrollbar-gutter:stable_both-edges] md:overflow-y-auto md:px-3.5"
        >
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
