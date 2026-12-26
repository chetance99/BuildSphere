import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { cn } from "@/core/lib/utils";
import { formatDate, parseISODate, toISODate } from "../utils/format";
import { useFieldControl } from "./fieldContext";
import { Button } from "./primitives/button";
import { Calendar } from "./primitives/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./primitives/popover";

interface DateInputProps {
  value: string;
  onChange: (value: string) => void;
  max?: string;
  min?: string;
  disabled?: boolean;
  clearable?: boolean;
  id?: string;
  className?: string;
  "aria-label"?: string;
}

/** Calendar date picker. Values are ISO `yyyy-mm-dd` strings, "" when empty. */
export function DateInput({
  value,
  onChange,
  max,
  min,
  disabled,
  clearable = true,
  className,
  ...rest
}: DateInputProps) {
  const [open, setOpen] = useState(false);
  const field = useFieldControl(rest);
  const selected = parseISODate(value) ?? undefined;
  const minDate = (min && parseISODate(min)) || undefined;
  const maxDate = (max && parseISODate(max)) || undefined;

  const year = new Date().getFullYear();
  const startMonth = minDate ?? new Date(Math.min(1990, selected?.getFullYear() ?? 1990), 0);
  const endMonth =
    maxDate ?? new Date(Math.max(year + 15, selected?.getFullYear() ?? year), 11);

  const disabledDays = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
  ];

  const select = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          {...field}
          aria-label={
            rest["aria-label"]
              ? `${rest["aria-label"]}: ${value ? formatDate(value) : "not set"}`
              : undefined
          }
          className={cn(
            "w-full justify-between border-input bg-card font-normal aria-invalid:border-destructive",
            !value && "text-muted-foreground",
            className
          )}
        >
          {value ? formatDate(value) : "Select date"}
          <CalendarDays className="text-muted-foreground" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          captionLayout="dropdown"
          selected={selected}
          defaultMonth={selected ?? maxDate}
          startMonth={startMonth}
          endMonth={endMonth}
          disabled={disabledDays}
          onSelect={(date) => {
            if (date) select(toISODate(date));
            else setOpen(false);
          }}
        />
        {clearable && value ? (
          <div className="border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => select("")}
            >
              Clear date
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
