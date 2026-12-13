import { m } from "@/paraglide/messages.js";
import { ChevronsUpDown, LogOut } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";

import { ThemeSwitcher } from "@/components/app-sidebar/nav-user/theme-switcher";
import { LocaleSelect } from "@/components/app-sidebar/nav-user/locale-select";
import { logout, useProfile } from "@/features/auth/services";
import { User } from "@/features/auth/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";

function UserSummary({ user }: { user?: User }) {
  if (!user) {
    return (
      <>
        <Skeleton className="size-8 rounded-lg" />
        <div className="grid flex-1 gap-1">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
      </>
    );
  }

  return (
    <>
      <Avatar className="size-8 rounded-lg">
        <AvatarImage src={user.image} alt="" className="rounded-lg" />
        <AvatarFallback className="rounded-lg">
          {user.firstName[0]}
          {user.lastName[0]}
        </AvatarFallback>
      </Avatar>
      <div className="grid flex-1 text-start text-sm leading-tight">
        <span className="truncate-auto font-medium">
          {user.firstName} {user.lastName}
        </span>
        <span className="truncate-auto text-xs">{user.email}</span>
      </div>
    </>
  );
}

/** The menu's trigger, one slim line as in Vercel's sidebar: a small round avatar and the name. The email is in the menu. */
function UserLine({ user }: { user?: User }) {
  if (!user) {
    return (
      <>
        <Skeleton className="size-5 rounded-full" />
        <Skeleton className="h-3.5 w-24" />
      </>
    );
  }

  return (
    <>
      <Avatar className="size-5">
        <AvatarImage src={user.image} alt="" />
        <AvatarFallback className="text-[10px]">
          {user.firstName[0]}
          {user.lastName[0]}
        </AvatarFallback>
      </Avatar>
      <span className="truncate-auto text-[13px] font-medium">
        {user.firstName} {user.lastName}
      </span>
    </>
  );
}

export function NavUser() {
  const { data: user } = useProfile();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton className="ps-1.5 data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground" />
            }
          >
            <UserLine user={user} />
            <ChevronsUpDown className="ms-auto size-3.5! text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-(--anchor-width)" side="top" align="start" sideOffset={4}>
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-2 p-1.5 font-normal">
                <UserSummary user={user} />
              </DropdownMenuLabel>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            <LocaleSelect />

            <DropdownMenuSeparator />

            <ThemeSwitcher />

            <DropdownMenuSeparator />

            <DropdownMenuGroup>
              <DropdownMenuItem onSelect={logout}>
                <LogOut />
                {m.logout()}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
