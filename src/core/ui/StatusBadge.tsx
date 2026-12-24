import type { ReactNode } from "react";
import { Box } from "@chakra-ui/react";

interface StatusBadgeProps {
  children: ReactNode;
  bg: string;
  color: string;
}

export function StatusBadge({ children, bg, color }: StatusBadgeProps) {
  return (
    <Box
      as="span"
      display="inline-block"
      px={2}
      py={0.5}
      rounded="full"
      fontSize="xs"
      fontWeight="600"
      bg={bg}
      color={color}
      whiteSpace="nowrap"
    >
      {children}
    </Box>
  );
}
