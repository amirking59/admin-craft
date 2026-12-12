import { m } from "@/paraglide/messages.js";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useTheme } from "next-themes";
import { House, Languages, LogOut, Moon, Search, Sun } from "lucide-react";
import { getLocale, locales, setLocale } from "@/paraglide/runtime.js";
import { navItems } from "@/components/app-sidebar/nav-main";
import { localeLabels } from "@/components/app-sidebar/nav-user/locale-select";
import { logout } from "@/features/auth/services";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);
const shortcut = isMac ? "⌘K" : "Ctrl K";

/**
 * The search box in the header, and the command palette it opens (also with Ctrl+K, or ⌘K on a Mac): go to a page,
 * search the products for what's typed, switch the theme or language, log out.
 */
export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { resolvedTheme, setTheme } = useTheme();
  const query = search.trim();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // Closes the palette (and clears its search line), then runs the command.
  const run = (command: () => void) => {
    setOpen(false);
    setSearch("");
    command();
  };

  return (
    <>
      {/* A field to type in on a desktop; on a phone, an icon like the menu button beside it. */}
      {isMobile ? (
        <Button variant="ghost" size="icon-sm" aria-label={m.search()} onClick={() => setOpen(true)}>
          <Search />
        </Button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="w-56 justify-start text-muted-foreground"
          onClick={() => setOpen(true)}
        >
          <Search />
          <span className="flex-1 text-start">{m.search()}…</span>
          <kbd className="rounded border bg-muted px-1.5 font-sans text-xs">{shortcut}</kbd>
        </Button>
      )}

      <CommandDialog open={open} onOpenChange={setOpen} title={m.command_title()} description={m.command_placeholder()}>
        <Command query={search} onQueryChange={setSearch}>
          <CommandInput placeholder={m.command_placeholder()} />
          <CommandList>
            <CommandEmpty>{m.no_items_found()}</CommandEmpty>

            <CommandGroup heading={m.navigation()}>
              <CommandItem onSelect={() => run(() => navigate({ to: "/" }))}>
                <House />
                {m.home()}
              </CommandItem>
              {navItems.map((page) => (
                <CommandItem key={page.route} onSelect={() => run(() => navigate({ to: page.route }))}>
                  <page.icon />
                  {page.label()}
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandGroup heading={m.preferences()}>
              <CommandItem onSelect={() => run(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"))}>
                {resolvedTheme === "dark" ? <Sun /> : <Moon />}
                {resolvedTheme === "dark" ? m.light() : m.dark()}
              </CommandItem>
              {locales
                .filter((locale) => locale !== getLocale())
                .map((locale) => (
                  <CommandItem key={locale} onSelect={() => run(() => setLocale(locale))}>
                    <Languages />
                    {localeLabels[locale]}
                  </CommandItem>
                ))}
              <CommandItem onSelect={() => run(logout)}>
                <LogOut />
                {m.logout()}
              </CommandItem>
            </CommandGroup>

            {query && (
              <CommandGroup heading={m.products_title()}>
                {/* Its keywords hold what's typed, so it always matches; it's last, so a page or setting that matches wins Enter. */}
                <CommandItem
                  value="search-products"
                  keywords={[query]}
                  onSelect={() => run(() => navigate({ to: "/products", search: { filters: { q: query } } }))}
                >
                  <Search />
                  {m.search_products_for({ x: query })}
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
