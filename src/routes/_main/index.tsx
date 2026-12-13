import { Dashboard } from "@/features/dashboard/components/dashboard";
import { m } from "@/paraglide/messages.js";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_main/")({
  head: () => ({ meta: [{ title: `${m.dashboard_overview()} · ${m.app_name()}` }] }),
  component: Dashboard,
});
