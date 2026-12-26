import { Button } from "../../../core/ui/primitives/button";
import { Input } from "../../../core/ui/primitives/input";
import {
  ATTENDANCE_STATUS_OPTIONS,
  type AttendanceStatus,
} from "../types";

interface AttendanceStatusSelectorProps {
  status: AttendanceStatus | "";
  overtimeHours: string;
  error?: string;
  onStatusChange: (status: AttendanceStatus | "") => void;
  onOvertimeHoursChange: (value: string) => void;
}

export function AttendanceStatusSelector({
  status,
  overtimeHours,
  error,
  onStatusChange,
  onOvertimeHoursChange,
}: AttendanceStatusSelectorProps) {
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {ATTENDANCE_STATUS_OPTIONS.map((option) => {
          const selected = status === option.value;
          return (
            <Button
              key={option.value}
              type="button"
              size="sm"
              variant="outline"
              className={selected ? "font-semibold" : "text-muted-foreground"}
              style={
                selected
                  ? { background: option.bg, color: option.color, borderColor: option.color }
                  : undefined
              }
              onClick={() => onStatusChange(option.value)}
              aria-pressed={selected}
            >
              {option.label}
            </Button>
          );
        })}
        {status !== "" ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="text-muted-foreground"
            aria-label="Clear status for this labourer"
            onClick={() => onStatusChange("")}
          >
            Clear
          </Button>
        ) : null}
      </div>

      {status === "overtime" ? (
        <div className="mt-2 max-w-44">
          <div className="flex items-center gap-2">
            <span className="text-xs whitespace-nowrap text-muted-foreground">OT hours</span>
            <Input
              type="number"
              min={0}
              max={16}
              step={0.5}
              value={overtimeHours}
              onChange={(event) => onOvertimeHoursChange(event.target.value)}
              placeholder="e.g. 2"
              aria-label="Overtime hours"
              aria-invalid={error ? true : undefined}
            />
          </div>
          {error ? <p className="mt-1 text-xs text-destructive">{error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
