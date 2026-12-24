import type { ReactNode } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";

interface StatCardProps {
  label: string;
  value: ReactNode;
  helper?: ReactNode;
  icon?: ReactNode;
  tone?: "default" | "danger" | "success" | "warning";
  loading?: boolean;
}

const TONES = {
  default: { accent: "#0f4866", value: "#1a202c", bg: "white" },
  danger: { accent: "#dc2626", value: "#b91c1c", bg: "#fff5f5" },
  success: { accent: "#16a34a", value: "#15803d", bg: "white" },
  warning: { accent: "#d97706", value: "#b45309", bg: "#fffbeb" },
} as const;

export function StatCard({ label, value, helper, icon, tone = "default", loading }: StatCardProps) {
  const colors = TONES[tone];
  return (
    <Box
      bg={colors.bg}
      border="1px solid"
      borderColor={tone === "danger" ? "#fecaca" : "gray.200"}
      borderTop="3px solid"
      borderTopColor={colors.accent}
      rounded="md"
      p={4}
      shadow="sm"
      minH="112px"
      display="flex"
      flexDirection="column"
      justifyContent="space-between"
    >
      <Flex justify="space-between" align="flex-start" gap={2}>
        <Text
          fontSize="xs"
          fontWeight="600"
          color="gray.500"
          textTransform="uppercase"
          letterSpacing="0.04em"
          minW={0}
          wordBreak="break-word"
        >
          {label}
        </Text>
        {icon ? (
          <Box color={colors.accent} flexShrink={0}>
            {icon}
          </Box>
        ) : null}
      </Flex>
      {loading ? (
        <Box h="30px" w="90px" bg="gray.100" rounded="md" />
      ) : (
        <Text fontSize={{ base: "xl", md: "2xl" }} fontWeight="700" color={colors.value} mt={2} lineHeight="1.2">
          {value}
        </Text>
      )}
      {helper ? (
        <Text fontSize="xs" color="gray.500" mt={1} wordBreak="break-word">
          {helper}
        </Text>
      ) : null}
    </Box>
  );
}
