import { useId, type ReactNode } from "react";
import { cn } from "@/core/lib/utils";
import { FieldContext } from "./fieldContext";
import { Label } from "./primitives/label";

interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  helperText?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({
  label,
  required,
  error,
  helperText,
  className,
  children,
}: FormFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error || helperText;

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="gap-0.5">
        {label}
        {required ? (
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        ) : null}
      </Label>
      <FieldContext.Provider
        value={{ id, invalid: Boolean(error), describedBy: message ? messageId : undefined }}
      >
        {children}
      </FieldContext.Provider>
      {message ? (
        <p
          id={messageId}
          className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
