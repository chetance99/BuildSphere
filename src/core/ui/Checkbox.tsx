import type { ReactNode } from "react";
import { Box, Text } from "@chakra-ui/react";

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  hint?: string;
  disabled?: boolean;
}

export function Checkbox({ checked, onChange, label, hint, disabled }: CheckboxProps) {
  return (
    <Box>
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          style={{
            width: "16px",
            height: "16px",
            accentColor: "#0f4866",
            flexShrink: 0,
            cursor: disabled ? "not-allowed" : "pointer",
          }}
        />
        <Text as="span" fontSize="sm" fontWeight="600" color="gray.800">
          {label}
        </Text>
      </label>
      {hint ? (
        <Text fontSize="xs" color="gray.500" mt={1}>
          {hint}
        </Text>
      ) : null}
    </Box>
  );
}
