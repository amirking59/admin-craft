import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";
import { z } from "zod";

type Issue = Parameters<NonNullable<ReturnType<typeof z.config>["customError"]>>[0];

/** Nothing typed, or nothing picked, in a field that needs it. */
const isLeftEmpty = ({ code, input }: Issue) => {
  if (code === "too_small") return input === "" || (Array.isArray(input) && input.length === 0);
  return code === "invalid_type" && (input == null || Number.isNaN(input));
};

/**
 * What a form's broken rule says when its schema doesn't word it: "Required" for a field left empty (Zod would say
 * "expected string to have >=1 characters"), else Zod's own words in the page's language.
 */
export const wordZodErrors = () =>
  z.config({
    ...z.locales[getLocale()](),
    customError: (issue) => (isLeftEmpty(issue) ? m.field_required() : undefined),
  });
