import { Input } from "@chakra-ui/react";

interface DateInputProps {
  value: string;
  onChange: (value: string) => void;
  max?: string;
  min?: string;
  disabled?: boolean;
  "aria-label"?: string;
}

export function DateInput({ value, onChange, max, min, disabled, ...rest }: DateInputProps) {
  return (
    <Input
      type="date"
      size="sm"
      h="36px"
      w="100%"
      bg="white"
      value={value}
      max={max}
      min={min}
      disabled={disabled}
      aria-label={rest["aria-label"]}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
