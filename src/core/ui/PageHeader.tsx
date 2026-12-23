import type { ReactNode } from "react";
import { Box, Flex, Heading, Text } from "@chakra-ui/react";

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <Flex
      align={{ base: "flex-start", sm: "center" }}
      justify="space-between"
      direction={{ base: "column", sm: "row" }}
      gap={3}
      mb={4}
    >
      <Box>
        <Heading size="lg" color="gray.800">
          {title}
        </Heading>
        {description ? (
          <Text fontSize="sm" color="gray.600" mt={1}>
            {description}
          </Text>
        ) : null}
      </Box>
      {actions ? <Flex gap={2} wrap="wrap">{actions}</Flex> : null}
    </Flex>
  );
}
