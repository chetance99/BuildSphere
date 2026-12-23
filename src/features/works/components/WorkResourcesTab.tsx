import { Box, Button, HStack, IconButton, Input, NativeSelect, Table } from "@chakra-ui/react";
import { Plus, Trash2 } from "lucide-react";
import { toISODate } from "../../../core/utils/format";
import type { WorkResourceMaster, WorkResourceRow } from "../types";

interface WorkResourcesTabProps {
  rows: WorkResourceRow[];
  resourcesMaster: WorkResourceMaster[];
  onChange: (rows: WorkResourceRow[]) => void;
}

function splitOptions(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function WorkResourcesTab({ rows, resourcesMaster, onChange }: WorkResourcesTabProps) {
  const addRow = () => {
    onChange([
      ...rows,
      {
        name: "",
        type: "",
        unit: "",
        quantity: "",
        resource_added_date: toISODate(new Date()),
      },
    ]);
  };

  const updateRow = (index: number, patch: Partial<WorkResourceRow>) => {
    onChange(
      rows.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        const next = { ...row, ...patch };
        if (patch.name !== undefined) {
          next.type = "";
          next.unit = "";
        }
        return next;
      })
    );
  };

  const removeRow = (index: number) => {
    onChange(rows.filter((_, rowIndex) => rowIndex !== index));
  };

  return (
    <Box>
      <HStack justify="flex-end" mb={3}>
        <Button size="sm" onClick={addRow}>
          <Plus size={15} />
          Add Resource
        </Button>
      </HStack>

      <Box overflowX="auto">
        <Table.Root size="sm">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader whiteSpace="nowrap">Resource</Table.ColumnHeader>
              <Table.ColumnHeader whiteSpace="nowrap">Type</Table.ColumnHeader>
              <Table.ColumnHeader whiteSpace="nowrap">Quantity</Table.ColumnHeader>
              <Table.ColumnHeader whiteSpace="nowrap">Unit</Table.ColumnHeader>
              <Table.ColumnHeader whiteSpace="nowrap">Resource Added Date</Table.ColumnHeader>
              <Table.ColumnHeader />
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rows.length === 0 ? (
              <Table.Row>
                <Table.Cell colSpan={6} textAlign="center" color="gray.500" py={6}>
                  No resources added yet
                </Table.Cell>
              </Table.Row>
            ) : (
              rows.map((row, index) => {
                const resource = resourcesMaster.find((item) => item.name === row.name);
                const types = splitOptions(resource?.types);
                const units = splitOptions(resource?.units);
                return (
                  <Table.Row key={index}>
                    <Table.Cell minW="160px">
                      <NativeSelect.Root size="sm">
                        <NativeSelect.Field
                          value={row.name}
                          onChange={(event) => updateRow(index, { name: event.target.value })}
                        >
                          <option value="" disabled hidden>
                            Select
                          </option>
                          {resourcesMaster.map((item) => (
                            <option key={item.id} value={item.name}>
                              {item.name}
                            </option>
                          ))}
                        </NativeSelect.Field>
                      </NativeSelect.Root>
                    </Table.Cell>
                    <Table.Cell minW="120px">
                      <NativeSelect.Root size="sm" disabled={!resource}>
                        <NativeSelect.Field
                          value={row.type}
                          onChange={(event) => updateRow(index, { type: event.target.value })}
                        >
                          <option value="" disabled hidden>
                            Select
                          </option>
                          {types.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </NativeSelect.Field>
                      </NativeSelect.Root>
                    </Table.Cell>
                    <Table.Cell minW="100px">
                      <Input
                        size="sm"
                        type="number"
                        value={row.quantity}
                        onChange={(event) => updateRow(index, { quantity: event.target.value })}
                      />
                    </Table.Cell>
                    <Table.Cell minW="120px">
                      <NativeSelect.Root size="sm" disabled={!resource}>
                        <NativeSelect.Field
                          value={row.unit}
                          onChange={(event) => updateRow(index, { unit: event.target.value })}
                        >
                          <option value="" disabled hidden>
                            Select
                          </option>
                          {units.map((unit) => (
                            <option key={unit} value={unit}>
                              {unit}
                            </option>
                          ))}
                        </NativeSelect.Field>
                      </NativeSelect.Root>
                    </Table.Cell>
                    <Table.Cell minW="150px">
                      <Input
                        size="sm"
                        type="date"
                        value={row.resource_added_date}
                        onChange={(event) =>
                          updateRow(index, { resource_added_date: event.target.value })
                        }
                      />
                    </Table.Cell>
                    <Table.Cell>
                      <IconButton
                        aria-label="Remove resource row"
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
    </Box>
  );
}
