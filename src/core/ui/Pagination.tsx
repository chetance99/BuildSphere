import { Box, Button, Flex, IconButton, NativeSelect, Text } from "@chakra-ui/react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { PAGE_SIZE_OPTIONS } from "../hooks/pagination";
import { getPaginationItems } from "./paginationItems";

interface PaginationProps {
  page: number;
  pageCount: number;
  pageSize: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  itemLabel?: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
}

export function Pagination({
  page,
  pageCount,
  pageSize,
  totalItems,
  startIndex,
  endIndex,
  itemLabel = "items",
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const items = getPaginationItems(page, pageCount);
  const firstItem = totalItems === 0 ? 0 : startIndex + 1;
  const isFirst = page <= 1;
  const isLast = page >= pageCount;

  return (
    <Flex
      w="100%"
      align={{ base: "stretch", lg: "center" }}
      justify="space-between"
      direction={{ base: "column", lg: "row" }}
      gap={{ base: 2.5, lg: 4 }}
    >
      <Text
        fontSize="xs"
        color="gray.600"
        aria-live="polite"
        flexShrink={0}
      >
        Showing{" "}
        <Text as="strong" color="gray.800">
          {firstItem}–{endIndex}
        </Text>{" "}
        of{" "}
        <Text as="strong" color="gray.800">
          {totalItems}
        </Text>{" "}
        {itemLabel}
      </Text>

      <Flex
        align="center"
        justify="space-between"
        gap={{ base: 2, sm: 3 }}
        wrap="wrap"
        w={{ base: "100%", lg: "auto" }}
      >
        <Flex align="center" gap={1.5} flexShrink={0}>
          <Text as="span" fontSize="xs" color="gray.500" whiteSpace="nowrap">
            Rows
          </Text>
          <NativeSelect.Root size="xs" w="68px">
            <NativeSelect.Field
              aria-label="Rows per page"
              value={String(pageSize)}
              height="32px"
              rounded="md"
              bg="white"
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </NativeSelect.Field>
          </NativeSelect.Root>
        </Flex>

        <Box as="nav" aria-label="Pagination" ml={{ base: "auto", lg: 0 }}>
          <Flex align="center" justify="center" wrap="wrap" gap={{ base: 1, sm: 1.5 }}>
            <IconButton
              aria-label="First page"
              size="sm"
              variant="outline"
              disabled={isFirst}
              onClick={() => onPageChange(1)}
            >
              <ChevronsLeft size={15} />
            </IconButton>
            <IconButton
              aria-label="Previous page"
              size="sm"
              variant="outline"
              disabled={isFirst}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft size={15} />
            </IconButton>

            {items.map((item) =>
              typeof item === "number" ? (
                <Button
                  key={item}
                  size="sm"
                  minW="32px"
                  px={0}
                  variant={item === page ? "solid" : "ghost"}
                  colorPalette={item === page ? "purple" : "gray"}
                  fontWeight={item === page ? "700" : "500"}
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? "page" : undefined}
                  onClick={() => onPageChange(item)}
                >
                  {item}
                </Button>
              ) : (
                <Text
                  key={item}
                  as="span"
                  fontSize="sm"
                  color="gray.400"
                  px={1}
                  aria-hidden="true"
                >
                  …
                </Text>
              )
            )}

            <IconButton
              aria-label="Next page"
              size="sm"
              variant="outline"
              disabled={isLast}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRight size={15} />
            </IconButton>
            <IconButton
              aria-label="Last page"
              size="sm"
              variant="outline"
              disabled={isLast}
              onClick={() => onPageChange(pageCount)}
            >
              <ChevronsRight size={15} />
            </IconButton>
          </Flex>
        </Box>
      </Flex>
    </Flex>
  );
}
