import { m } from "@/paraglide/messages.js";
import { LucideProps, ShoppingCart, Package } from "lucide-react";

import { SidebarGroup, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { Link, useLocation } from "@tanstack/react-router";
import { ForwardRefExoticComponent, RefAttributes } from "react";
import type { FileRouteTypes } from "@/routeTree.gen";

type Icon = ForwardRefExoticComponent<Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>>;
type Route = FileRouteTypes["to"];

// Labels are message functions, called at render time, so they follow the current language.
interface NavItem {
  label: () => string;
  icon: Icon;
  route: Route;
}

export const navItems: NavItem[] = [
  {
    icon: Package,
    label: m.products_title,
    route: "/products",
  },
  {
    icon: ShoppingCart,
    label: m.orders_title,
    route: "/orders",
  },
];

export function NavMain() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { setOpenMobile } = useSidebar();

  const closeMobile = () => setOpenMobile(false);

  return (
    <SidebarGroup>
      <SidebarMenu>
        {navItems.map((item) => {
          const label = item.label();

          return (
            <SidebarMenuItem key={item.route}>
              <SidebarMenuButton
                isActive={pathname.startsWith(item.route)}
                render={<Link onClick={closeMobile} to={item.route} />}
              >
                <item.icon />
                <span>{label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
