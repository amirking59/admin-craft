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
    <SidebarProvider open>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />

        <div className="flex flex-1 flex-col px-4 pb-4 md:px-6">
          <div className="container mx-auto py-6">
            <Outlet />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
