import type { ReactNode } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}

export function EmptyState({ title, description, action, compact = false }: EmptyStateProps) {
  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      textAlign="center"
      py={compact ? 4 : 10}
      px={4}
      gap={2}
    >
      <Text fontWeight="600" color="gray.700" fontSize="sm">
        {title}
      </Text>
      {description ? (
        <Text fontSize="sm" color="gray.500" maxW="420px">
          {description}
        </Text>
      ) : null}
      {action ? <Box mt={2}>{action}</Box> : null}
    </Flex>
  );
}
