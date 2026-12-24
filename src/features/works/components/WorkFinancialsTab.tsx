import { Box, Button, Flex, HStack, IconButton, Input, Stack, Table, Text } from "@chakra-ui/react";
import { Plus, Trash2 } from "lucide-react";
import { formatCurrency, formatIndianNumber, toISODate } from "../../../core/utils/format";
import type { BillRow } from "../types";
import type { BillRowErrors } from "../validation";

interface WorkFinancialsTabProps {
  rows: BillRow[];
  onChange: (rows: BillRow[]) => void;
  errors?: Record<number, BillRowErrors>;
}

export function WorkFinancialsTab({ rows, onChange, errors = {} }: WorkFinancialsTabProps) {
  const totals = rows.reduce(
    (acc, row) => {
      acc.submitted += Number(row.submitted_bill || 0);
      acc.approved += Number(row.approved_bill || 0);
      acc.pending += Number(row.pending_amount || 0);
      return acc;
    },
    { submitted: 0, approved: 0, pending: 0 }
  );

  const addRow = () => {
    onChange([
      ...rows,
      {
        submitted_bill: "",
        submitted_date: toISODate(new Date()),
        approved_bill: "",
        approved_date: "",
        pending_amount: "",
      },
    ]);
  };

  const updateRow = (index: number, key: keyof BillRow, value: string) => {
    onChange(
      rows.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        const next = { ...row, [key]: value };
        const submitted = Number(next.submitted_bill || 0);
        const approved = Number(next.approved_bill || 0);
        next.pending_amount = (submitted - approved).toString();
        return next;
      })
    );
  };

  const removeRow = (index: number) => {
    onChange(rows.filter((_, rowIndex) => rowIndex !== index));
  };

  return (
    <Stack gap={4}>
      <Flex justify="space-between" align="flex-start" gap={3} wrap="wrap" direction={{ base: "column", sm: "row" }}>
        <Box
          border="1px solid"
          borderColor="gray.200"
          borderRadius="md"
          px={3}
          py={2}
          fontSize="sm"
          bg="gray.50"
        >
          <Stack gap={1}>
            <Text>
              Submitted: <strong>{formatCurrency(totals.submitted)}</strong>
            </Text>
            <Text>
              Approved: <strong>{formatCurrency(totals.approved)}</strong>
            </Text>
            <Text>
              Pending: <strong>{formatCurrency(totals.pending)}</strong>
            </Text>
          </Stack>
        </Box>
        <HStack>
          <Button size="sm" onClick={addRow}>
            <Plus size={15} />
            Add Bill
          </Button>
        </HStack>
      </Flex>

      <Box overflowX="auto" w="100%" border="1px solid" borderColor="gray.200" rounded="md">
        <Table.Root size="sm" bg="white">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader whiteSpace="nowrap">Submitted Bill</Table.ColumnHeader>
              <Table.ColumnHeader whiteSpace="nowrap">Submitted Date</Table.ColumnHeader>
              <Table.ColumnHeader whiteSpace="nowrap">Approved Bill</Table.ColumnHeader>
              <Table.ColumnHeader whiteSpace="nowrap">Approved Date</Table.ColumnHeader>
              <Table.ColumnHeader whiteSpace="nowrap">Pending Bill</Table.ColumnHeader>
              <Table.ColumnHeader />
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rows.length === 0 ? (
              <Table.Row>
                <Table.Cell colSpan={6} textAlign="center" color="gray.500" py={6}>
                  No bills added yet
                </Table.Cell>
              </Table.Row>
            ) : (
              rows.map((row, index) => {
                const rowErrors = errors[index] ?? {};
                return (
                <Table.Row key={index}>
                  <Table.Cell minW="120px">
                    <Input
                      size="sm"
                      type="number"
                      min={0}
                      step="any"
                      value={row.submitted_bill}
                      aria-invalid={Boolean(rowErrors.submitted_bill) || undefined}
                      borderColor={rowErrors.submitted_bill ? "red.400" : undefined}
                      onChange={(event) => updateRow(index, "submitted_bill", event.target.value)}
                    />
                    {rowErrors.submitted_bill ? (
                      <Text fontSize="xs" color="red.600" mt={1}>
                        {rowErrors.submitted_bill}
                      </Text>
                    ) : null}
                  </Table.Cell>
                  <Table.Cell minW="150px">
                    <Input
                      size="sm"
                      type="date"
                      value={row.submitted_date}
                      aria-invalid={Boolean(rowErrors.submitted_date) || undefined}
                      borderColor={rowErrors.submitted_date ? "red.400" : undefined}
                      onChange={(event) => updateRow(index, "submitted_date", event.target.value)}
                    />
                  </Table.Cell>
                  <Table.Cell minW="120px">
                    <Input
                      size="sm"
                      type="number"
                      min={0}
                      step="any"
                      value={row.approved_bill}
                      aria-invalid={Boolean(rowErrors.approved_bill) || undefined}
                      borderColor={rowErrors.approved_bill ? "red.400" : undefined}
                      onChange={(event) => updateRow(index, "approved_bill", event.target.value)}
                    />
                    {rowErrors.approved_bill ? (
                      <Text fontSize="xs" color="red.600" mt={1}>
                        {rowErrors.approved_bill}
                      </Text>
                    ) : null}
                  </Table.Cell>
                  <Table.Cell minW="150px">
                    <Input
                      size="sm"
                      type="date"
                      value={row.approved_date}
                      aria-invalid={Boolean(rowErrors.approved_date) || undefined}
                      borderColor={rowErrors.approved_date ? "red.400" : undefined}
                      onChange={(event) => updateRow(index, "approved_date", event.target.value)}
                    />
                    {rowErrors.approved_date ? (
                      <Text fontSize="xs" color="red.600" mt={1}>
                        {rowErrors.approved_date}
                      </Text>
                    ) : null}
                  </Table.Cell>
                  <Table.Cell minW="120px">
                    <Input
                      size="sm"
                      value={formatIndianNumber(row.pending_amount, "")}
                      readOnly
                      bg="gray.50"
                    />
                  </Table.Cell>
                  <Table.Cell>
                    <IconButton
                      aria-label="Remove bill row"
                      size="sm"
                      variant="ghost"
                      colorPalette="red"
                      onClick={() => removeRow(index)}
                    >
                      <Trash2 size={16} />
                    </IconButton>
                  </Table.Cell>
                </Table.Row>
                );
              })
            )}
          </Table.Body>
        </Table.Root>
      </Box>
    </Stack>
  );
}
