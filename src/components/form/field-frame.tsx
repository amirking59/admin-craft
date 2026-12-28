import { m } from "@/paraglide/messages.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { useFieldContext } from "@/components/form/form-context";

/** What every field takes besides its own props. */
export interface FieldFrameProps {
  label?: string;
  /** Marks the label as required. The form's schema still decides what's valid. */
  required?: boolean;
  /** Help text under the field. */
  description?: React.ReactNode;
}

/**
 * The label's "required" mark: an asterisk to see, the word for a screen reader. The word is absolute (sr-only), so the
 * mark is `relative` to hold it: placed against a box further up, under a scroller's fold it stretches the window.
 */
export const RequiredMark = () => (
  <span className="relative -ms-1">
    <span aria-hidden>*</span>
    <span className="sr-only">{m.required()}</span>
  </span>
);

/** A field's label (with its required mark), then the control, its help text, and its error once touched. */
export function FieldFrame({
  label,
  required,
  description,
  children,
}: FieldFrameProps & { children: React.ReactNode }) {
  const field = useFieldContext<unknown>();
  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

  return (
    <Field data-invalid={isInvalid}>
      {label && (
        // Small and muted, as the table's column names and the totals' labels are; red once the field is invalid.
        <FieldLabel
          htmlFor={field.name}
          className="text-xs text-muted-foreground group-data-[invalid=true]/field:text-destructive"
        >
          {label}
          {required && <RequiredMark />}
        </FieldLabel>
      )}

      {children}

      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  );
}
