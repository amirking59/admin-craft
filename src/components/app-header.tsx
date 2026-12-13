import { m } from "@/paraglide/messages.js";
import { Fragment } from "react";
import { Link, useMatches } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { CommandMenu } from "@/components/command-menu";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

/** Where the page is: Home, then each route with a `staticData.title`, the last one being this page. */
function Breadcrumbs() {
  const pages = useMatches().filter((match) => match.staticData.title);
  const linkClassName = "transition-colors hover:text-foreground";

  return (
    <nav aria-label={m.breadcrumbs()} className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <li>
          {pages.length ? (
            <Link to="/" className={linkClassName}>
              {m.home()}
            </Link>
          ) : (
            <span aria-current="page" className="font-medium text-foreground">
              {m.home()}
            </span>
          )}
        </li>
        {pages.map((page, index) => (
          <Fragment key={page.id}>
            <li aria-hidden>
              <ChevronRight className="size-3.5 rtl:rotate-180" />
            </li>
            <li className="truncate">
              {index === pages.length - 1 ? (
                <span aria-current="page" className="font-medium text-foreground">
                  {page.staticData.title?.()}
                </span>
              ) : (
                <Link to={page.pathname} className={linkClassName}>
                  {page.staticData.title?.()}
                </Link>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

/** The bar above every page: the sidebar toggle, the breadcrumbs, and the command menu's search box. */
export function AppHeader() {
  return (
    // Stays at the top as the page scrolls under it.
    <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b bg-background px-4 md:px-6">
      {/* Opens the sidebar on a phone; on a desktop it stays open. */}
      <SidebarTrigger className="-ms-1 md:hidden" />
      {/* `self-auto`: centred like the rest of the bar, not stretched (from the top) to its 16px. */}
      <Separator orientation="vertical" className="me-2 md:hidden data-vertical:h-4 data-vertical:self-auto" />
      <Breadcrumbs />
      <div className="flex-1" />
      <CommandMenu />
    </header>
  );
}
