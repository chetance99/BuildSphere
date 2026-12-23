import { Box, Button, Flex, Text } from "@chakra-ui/react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  compact?: boolean;
}

export function ErrorState({ message, onRetry, compact = false }: ErrorStateProps) {
  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      textAlign="center"
      py={compact ? 4 : 8}
      px={4}
      gap={2}
    >
      <Box color="#dc2626">
        <AlertTriangle size={22} />
      </Box>
      <Text fontSize="sm" color="gray.600" wordBreak="break-word">
        {message}
      </Text>
      {onRetry ? (
        <Button size="xs" variant="outline" onClick={onRetry}>
          <RotateCcw size={13} />
          Retry
        </Button>
      ) : null}
    </Flex>
  );
}
