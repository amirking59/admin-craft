import { m } from "@/paraglide/messages.js";
import { NavMain } from "@/components/app-sidebar/nav-main";
import { NavUser } from "@/components/app-sidebar/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Link } from "@tanstack/react-router";
import { getTextDirection } from "@/paraglide/runtime.js";
import { LayoutDashboard } from "lucide-react";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { setOpenMobile } = useSidebar();

  return (
    // `inset`: no edge of its own, on the darker ground the page's panel is set into (see the _main layout).
    <Sidebar variant="inset" side={getTextDirection() === "rtl" ? "right" : "left"} {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            {/* Centred on the panel's header line beside it; the mark over the nav icons. */}
            <SidebarMenuButton className="ps-1.5" render={<Link onClick={() => setOpenMobile(false)} to="/" />}>
              <div className="flex size-5 shrink-0 items-center justify-center rounded-[5px] bg-sidebar-primary text-sidebar-primary-foreground">
                <LayoutDashboard className="size-3" />
              </div>
              <span className="truncate text-[13px] font-semibold text-sidebar-accent-foreground">{m.app_name()}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
