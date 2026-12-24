import type { ReactNode } from "react";
import { Box, Flex, Spinner, Text } from "@chakra-ui/react";
import { EmptyState } from "../../../core/ui/EmptyState";
import { ErrorState } from "../../../core/ui/ErrorState";

interface DashboardWidgetProps {
  title: string;
  subtitle?: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  children: ReactNode;
  minH?: string;
}

export function DashboardWidget({
  title,
  subtitle,
  loading,
  error,
  onRetry,
  isEmpty = false,
  emptyTitle = "No data yet",
  emptyDescription,
  children,
  minH = "240px",
}: DashboardWidgetProps) {
  return (
    <Box
      bg="white"
      rounded="md"
      shadow="sm"
      p={{ base: 3, md: 4 }}
      h="100%"
      display="flex"
      flexDirection="column"
    >
      <Flex justify="space-between" align="flex-start" gap={2} mb={3}>
        <Box minW={0}>
          <Text fontWeight="700" color="gray.800" fontSize="md">
            {title}
          </Text>
          {subtitle ? (
            <Text fontSize="xs" color="gray.500" mt={0.5}>
              {subtitle}
            </Text>
          ) : null}
        </Box>
      </Flex>

      <Box flex="1" minH={minH} display="flex" flexDirection="column" justifyContent="center">
        {loading ? (
          <Flex align="center" justify="center" gap={2} color="gray.500" py={8}>
            <Spinner size="sm" />
            <Text fontSize="sm">Loading...</Text>
          </Flex>
        ) : error ? (
          <ErrorState message={error} onRetry={onRetry} compact />
        ) : isEmpty ? (
          <EmptyState compact title={emptyTitle} description={emptyDescription} />
        ) : (
          <Box w="100%">{children}</Box>
        )}
      </Box>
    </Box>
  );
}
