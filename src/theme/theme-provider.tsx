import { ThemeProvider as NextThemeProvider } from "next-themes";

// next-themes persists the choice under localStorage "theme" and toggles the `dark`/`light` class on <html>.
// Dark by default: the premium minimal look is drawn dark first (light is there for whoever picks it).
// `dir`/`lang` on <html> are set in src/routes/__root.tsx; UI SDK components read the direction from there.
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemeProvider defaultTheme="dark" attribute="class" disableTransitionOnChange>
      {children}
    </NextThemeProvider>
  );
}
