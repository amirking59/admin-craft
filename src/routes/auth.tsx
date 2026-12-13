import { m } from "@/paraglide/messages.js";
import { LayoutDashboard } from "lucide-react";

import { LoginForm } from "@/features/auth/components/login-form";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { getAccessToken } from "@/features/auth/services";

export const Route = createFileRoute("/auth")({
  // Already logged in: nothing to do here.
  beforeLoad: () => {
    if (getAccessToken()) throw redirect({ to: "/" });
  },
  head: () => ({ meta: [{ title: `${m.auth_login()} · ${m.app_name()}` }] }),
  component: LoginPage,
});

/** One centred column: the app's mark, then the form. */
function LoginPage() {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="flex w-full max-w-xs flex-col items-center gap-6">
        <div
          className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"
          role="img"
          aria-label={m.app_name()}
        >
          <LayoutDashboard className="size-5" />
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
