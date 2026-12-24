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

  return (
    <Flex
      align="center"
      justify="space-between"
      gap={3}
      wrap="wrap"
      pt={3}
      mt={1}
      borderTop="1px solid"
      borderColor="gray.100"
    >
      <Text fontSize="xs" color="gray.600" aria-live="polite">
        Showing <strong>{firstItem}</strong>–<strong>{endIndex}</strong> of{" "}
        <strong>{totalItems}</strong> {itemLabel}
      </Text>

      <Flex align="center" gap={2} wrap="wrap">
        <Flex align="center" gap={1.5}>
          <Text as="span" fontSize="xs" color="gray.600" whiteSpace="nowrap">
            Rows
          </Text>
          <NativeSelect.Root size="xs" w="64px">
            <NativeSelect.Field
              aria-label="Rows per page"
              value={String(pageSize)}
              height="28px"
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

        <Box as="nav" aria-label="Pagination">
          <Flex align="center" gap={1}>
            <IconButton
              aria-label="First page"
              size="xs"
              variant="outline"
              disabled={page <= 1}
              onClick={() => onPageChange(1)}
            >
              <ChevronsLeft size={14} />
            </IconButton>
            <IconButton
              aria-label="Previous page"
              size="xs"
              variant="outline"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft size={14} />
            </IconButton>

            {items.map((item) =>
              typeof item === "number" ? (
                <Button
                  key={item}
                  size="xs"
                  minW="28px"
                  variant={item === page ? "solid" : "ghost"}
                  colorPalette={item === page ? "purple" : "gray"}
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
                  fontSize="xs"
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
              size="xs"
              variant="outline"
              disabled={page >= pageCount}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRight size={14} />
            </IconButton>
            <IconButton
              aria-label="Last page"
              size="xs"
              variant="outline"
              disabled={page >= pageCount}
              onClick={() => onPageChange(pageCount)}
            >
              <ChevronsRight size={14} />
            </IconButton>
          </Flex>
        </Box>
      </Flex>
    </Flex>
  );
}
