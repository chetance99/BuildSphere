import { useCallback, useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Flex,
  Heading,
  Input,
  NativeSelect,
  SimpleGrid,
  Spinner,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react";
import { Check, Plus, X } from "lucide-react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { usePagination } from "../../../core/hooks/pagination";
import { Checkbox } from "../../../core/ui/Checkbox";
import { EmptyState } from "../../../core/ui/EmptyState";
import { ErrorState } from "../../../core/ui/ErrorState";
import { FormField } from "../../../core/ui/FormField";
import { Modal } from "../../../core/ui/Modal";
import { Pagination } from "../../../core/ui/Pagination";
import { useToast } from "../../../core/ui/toaster/useToast";
import { formatIndianNumber } from "../../../core/utils/format";
import {
  addStock,
  getResource,
  getResourceStock,
  isResourceReferenced,
  listSiteOptions,
  saveResource,
  transferResource,
} from "../api";
import type { ResourceStockRow, SiteOption } from "../types";

interface ResourceFormModalProps {
  resourceId: string | null;
  isNew: boolean;
  onClose: () => void;
  onSaved: () => void;
}

interface StockFormState {
  siteId: string;
  type: string;
  unit: string;
  quantity: string;
}

type StockFormErrors = Partial<Record<keyof StockFormState, string>>;

function stockKey(row: { site_id: string; type: string; unit: string }): string {
  return JSON.stringify([row.site_id, row.type, row.unit]);
}

function splitValues(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ResourceFormModal({
  resourceId,
  isNew,
  onClose,
  onSaved,
}: ResourceFormModalProps) {
  const toast = useToast();

  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [saving, setSaving] = useState(false);

  const [resourceName, setResourceName] = useState("");
  const [types, setTypes] = useState<string[]>([""]);
  const [units, setUnits] = useState<string[]>([""]);
  const [initialTypesCount, setInitialTypesCount] = useState(0);
  const [initialUnitsCount, setInitialUnitsCount] = useState(0);
  const [isReferenced, setIsReferenced] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const [sites, setSites] = useState<SiteOption[]>([]);
  const [stockRows, setStockRows] = useState<ResourceStockRow[]>([]);
  const [stockLoading, setStockLoading] = useState(false);
  const [stockError, setStockError] = useState<string | null>(null);
  const stockPagination = usePagination({
    totalItems: stockRows.length,
    initialPageSize: 10,
    resetKey: resourceId ?? "new",
  });
  const pagedStockRows = stockRows.slice(
    stockPagination.startIndex,
    stockPagination.endIndex
  );

  const [addStockOpen, setAddStockOpen] = useState(false);
  const [stockForm, setStockForm] = useState<StockFormState>({
    siteId: "",
    type: "",
    unit: "",
    quantity: "",
  });
  const [stockFormErrors, setStockFormErrors] = useState<StockFormErrors>({});
  const [addingStock, setAddingStock] = useState(false);

  const [transferEnabled, setTransferEnabled] = useState(false);
  const [fromKey, setFromKey] = useState("");
  const [toSiteId, setToSiteId] = useState("");
  const [transferQuantity, setTransferQuantity] = useState("");
  const [transferError, setTransferError] = useState<string | null>(null);
  const [transferring, setTransferring] = useState(false);
  const transferringRef = useRef(false);

  useEffect(() => {
    let active = true;
    listSiteOptions()
      .then((items) => {
        if (active) setSites(items);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isNew || !resourceId) return;
    let active = true;

    const load = async () => {
      try {
        const resource = await getResource(resourceId);
        const [referenced, stock] = await Promise.all([
          isResourceReferenced(resource.name),
          getResourceStock(resourceId),
        ]);
        if (!active) return;
        const loadedTypes = splitValues(resource.types);
        const loadedUnits = splitValues(resource.units);
        setResourceName(resource.name);
        setTypes(loadedTypes.length > 0 ? loadedTypes : [""]);
        setUnits(loadedUnits.length > 0 ? loadedUnits : [""]);
        setInitialTypesCount(loadedTypes.length);
        setInitialUnitsCount(loadedUnits.length);
        setIsReferenced(referenced);
        setStockRows(stock);
        setLoadError(null);
        setFormError(null);
        setDirty(false);
      } catch (err) {
        if (active) setLoadError(getErrorMessage(err, "Could not load resource."));
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [isNew, resourceId, reloadToken]);

  const refreshStock = useCallback(async () => {
    if (!resourceId) return;
    setStockLoading(true);
    setStockError(null);
    try {
      const rows = await getResourceStock(resourceId);
      setStockRows(rows);
    } catch (err) {
      setStockError(getErrorMessage(err, "Could not load site stock."));
    } finally {
      setStockLoading(false);
    }
  }, [resourceId]);

  const activeSites = sites.filter((site) => site.is_active);
  const typeOptions = types.map((type) => type.trim()).filter(Boolean);
  const unitOptions = units.map((unit) => unit.trim()).filter(Boolean);
  const availableStock = stockRows.filter((row) => row.quantity > 0);
  const selectedStock = availableStock.find((row) => stockKey(row) === fromKey) ?? null;
  const transferTargetSites = activeSites.filter(
    (site) => !selectedStock || site.id !== selectedStock.site_id
  );

  const quantityNumber = Number(transferQuantity);
  let quantityError = "";
  if (transferEnabled) {
    if (transferQuantity.trim() === "") {
      quantityError = "Quantity is required";
    } else if (!Number.isFinite(quantityNumber) || quantityNumber <= 0) {
      quantityError = "Quantity must be greater than 0";
    } else if (selectedStock && quantityNumber > selectedStock.quantity) {
      const unitSuffix = selectedStock.unit ? ` ${selectedStock.unit}` : "";
      quantityError = `Quantity cannot exceed assigned quantity (${formatIndianNumber(
        selectedStock.quantity,
        "0"
      )}${unitSuffix})`;
    }
  }

  const transferValid =
    transferEnabled &&
    selectedStock !== null &&
    toSiteId !== "" &&
    quantityError === "" &&
    transferTargetSites.some((site) => site.id === toSiteId) &&
    !transferring;

  const handleSave = async () => {
    const trimmedName = resourceName.trim();
    if (!trimmedName) {
      setErrors({ resourceName: "Resource Name is required" });
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await saveResource({
        id: isNew ? undefined : resourceId ?? undefined,
        name: trimmedName,
        types: types.map((type) => type.trim()).filter(Boolean).join(","),
        units: units.map((unit) => unit.trim()).filter(Boolean).join(","),
      });
      setDirty(false);
      toast({
        title: isNew ? "Resource created" : "Resource saved",
        status: "success",
      });
      onSaved();
    } catch (err) {
      const message = getErrorMessage(err, "Could not save resource.");
      if (message.toLowerCase().includes("already exists")) {
        setErrors({ resourceName: message });
      } else {
        setFormError(message);
      }
    } finally {
      setSaving(false);
    }
  };

  const updateArrayValue = (
    values: string[],
    index: number,
    value: string,
    setter: (next: string[]) => void
  ) => {
    setter(values.map((item, itemIndex) => (itemIndex === index ? value : item)));
  };

  const validateStockForm = (): StockFormErrors => {
    const nextErrors: StockFormErrors = {};
    if (!stockForm.siteId) nextErrors.siteId = "Site is required";
    if (!stockForm.quantity.trim()) {
      nextErrors.quantity = "Quantity is required";
    } else {
      const quantity = Number(stockForm.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        nextErrors.quantity = "Quantity must be greater than 0";
      }
    }
    return nextErrors;
  };

  const handleAddStock = async () => {
    if (!resourceId) return;
    const nextErrors = validateStockForm();
    setStockFormErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setAddingStock(true);
    try {
      await addStock({
        resourceId,
        siteId: stockForm.siteId,
        type: stockForm.type.trim(),
        unit: stockForm.unit.trim(),
        quantity: Number(stockForm.quantity),
      });
      toast({ title: "Stock added", status: "success" });
      setAddStockOpen(false);
      setStockForm({ siteId: "", type: "", unit: "", quantity: "" });
      setStockFormErrors({});
      await refreshStock();
    } catch (err) {
      toast({
        title: "Could not add stock",
        description: getErrorMessage(err),
        status: "error",
      });
    } finally {
      setAddingStock(false);
    }
  };

  const handleTransfer = async () => {
    if (!resourceId || !selectedStock || !transferValid || transferringRef.current) return;
    transferringRef.current = true;
    setTransferring(true);
    setTransferError(null);
    try {
      const toSiteName =
        transferTargetSites.find((site) => site.id === toSiteId)?.name ?? "the selected site";
      await transferResource({
        resourceId,
        type: selectedStock.type,
        unit: selectedStock.unit,
        fromSiteId: selectedStock.site_id,
        toSiteId,
        quantity: quantityNumber,
      });
      const unitSuffix = selectedStock.unit ? ` ${selectedStock.unit}` : "";
      toast({
        title: "Stock transferred",
        description: `${formatIndianNumber(quantityNumber, "0")}${unitSuffix} moved to ${toSiteName}.`,
        status: "success",
      });
      setTransferEnabled(false);
      setFromKey("");
      setToSiteId("");
      setTransferQuantity("");
      setTransferError(null);
      await refreshStock();
    } catch (err) {
      const message = getErrorMessage(err, "Transfer failed.");
      setTransferError(message);
      toast({ title: "Transfer failed", description: message, status: "error" });
    } finally {
      transferringRef.current = false;
      setTransferring(false);
    }
  };

  return (
    <Modal
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
      title={isNew ? "New Resource" : "Resource Details"}
      size="xl"
      dirty={dirty}
      busy={saving}
      footer={
        <Flex justify="flex-end" gap={2}>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button colorPalette="blue" onClick={() => void handleSave()} loading={saving} disabled={loading || Boolean(loadError)}>
            Save
          </Button>
        </Flex>
      }
    >
      {loading ? (
        <Flex justify="center" py={10}>
          <Spinner size="lg" />
        </Flex>
      ) : loadError ? (
        <ErrorState
          message={loadError}
          onRetry={() => {
            setLoadError(null);
            setLoading(true);
            setReloadToken((token) => token + 1);
          }}
        />
      ) : (
        <Stack gap={5}>
          {formError ? (
            <Box bg="#fff5f5" border="1px solid" borderColor="#fecaca" rounded="md" p={3}>
              <Text fontSize="sm" color="red.700" role="alert">
                {formError}
              </Text>
            </Box>
          ) : null}
          {isReferenced ? (
            <Box bg="#fef3c7" border="1px solid" borderColor="#fcd34d" rounded="md" p={3}>
              <Text fontSize="sm" color="#92400e">
                This resource is already referenced in work items. Existing types and units
                stay read-only; you can only add new ones.
              </Text>
            </Box>
          ) : null}

          <FormField label="Resource Name" required error={errors.resourceName}>
            <Input
              value={resourceName}
              readOnly={isReferenced}
              bg={isReferenced ? "gray.50" : undefined}
              onChange={(event) => {
                setDirty(true);
                setFormError(null);
                setResourceName(event.target.value);
                if (errors.resourceName) {
                  setErrors((previous) => ({ ...previous, resourceName: "" }));
                }
              }}
              placeholder="Cement / Steel"
            />
          </FormField>

          <Box>
            <Heading size="sm" mb={2}>
              Types
            </Heading>
            <SimpleGrid columns={{ base: 1, md: 3 }} gap={3}>
              {types.map((type, index) => (
                <Input
                  key={index}
                  value={type}
                  placeholder="PPC / OPC / 8mm"
                  readOnly={isReferenced && index < initialTypesCount}
                  bg={isReferenced && index < initialTypesCount ? "gray.50" : undefined}
                  onChange={(event) => {
                    setDirty(true);
                    setFormError(null);
                    updateArrayValue(types, index, event.target.value, setTypes);
                  }}
                />
              ))}
            </SimpleGrid>
            <Button
              mt={3}
              size="sm"
              variant="outline"
              onClick={() => {
                setDirty(true);
                setTypes([...types, ""]);
              }}
            >
              <Plus size={14} />
              Add Type
            </Button>
          </Box>

          <Box>
            <Heading size="sm" mb={2}>
              Units
            </Heading>
            <SimpleGrid columns={{ base: 1, md: 3 }} gap={3}>
              {units.map((unit, index) => (
                <Input
                  key={index}
                  value={unit}
                  placeholder="Bag / Tonne"
                  readOnly={isReferenced && index < initialUnitsCount}
                  bg={isReferenced && index < initialUnitsCount ? "gray.50" : undefined}
                  onChange={(event) => {
                    setDirty(true);
                    setFormError(null);
                    updateArrayValue(units, index, event.target.value, setUnits);
                  }}
                />
              ))}
            </SimpleGrid>
            <Button
              mt={3}
              size="sm"
              variant="outline"
              onClick={() => {
                setDirty(true);
                setUnits([...units, ""]);
              }}
            >
              <Plus size={14} />
              Add Unit
            </Button>
          </Box>

          {!isNew && resourceId ? (
            <Box borderTop="1px solid" borderColor="gray.200" pt={5}>
              <Flex justify="space-between" align="center" mb={3} gap={2} wrap="wrap">
                <Heading size="sm">Stock by Site</Heading>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setAddStockOpen((open) => !open)}
                >
                  {addStockOpen ? <X size={14} /> : <Plus size={14} />}
                  {addStockOpen ? "Close" : "Add stock"}
                </Button>
              </Flex>

              {addStockOpen ? (
                <Box
                  border="1px solid"
                  borderColor="gray.200"
                  rounded="md"
                  p={3}
                  mb={4}
                  bg="gray.50"
                >
                  <Text fontSize="sm" fontWeight="600" mb={3}>
                    Add stock to a site
                  </Text>
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                    <FormField label="Site" required error={stockFormErrors.siteId}>
                      <NativeSelect.Root size="sm">
                        <NativeSelect.Field
                          value={stockForm.siteId}
                          onChange={(event) => {
                            setStockForm((previous) => ({
                              ...previous,
                              siteId: event.target.value,
                            }));
                            setStockFormErrors((previous) => ({ ...previous, siteId: undefined }));
                          }}
                        >
                          <option value="">Select site</option>
                          {activeSites.map((site) => (
                            <option key={site.id} value={site.id}>
                              {site.name}
                            </option>
                          ))}
                        </NativeSelect.Field>
                      </NativeSelect.Root>
                    </FormField>

                    <FormField label="Quantity" required error={stockFormErrors.quantity}>
                      <Input
                        size="sm"
                        type="number"
                        value={stockForm.quantity}
                        onChange={(event) => {
                          setStockForm((previous) => ({
                            ...previous,
                            quantity: event.target.value,
                          }));
                          setStockFormErrors((previous) => ({ ...previous, quantity: undefined }));
                        }}
                      />
                    </FormField>

                    <FormField label="Type">
                      {typeOptions.length > 0 ? (
                        <NativeSelect.Root size="sm">
                          <NativeSelect.Field
                            value={stockForm.type}
                            onChange={(event) =>
                              setStockForm((previous) => ({
                                ...previous,
                                type: event.target.value,
                              }))
                            }
                          >
                            <option value="">Select type</option>
                            {typeOptions.map((type) => (
                              <option key={type} value={type}>
                                {type}
                              </option>
                            ))}
                          </NativeSelect.Field>
                        </NativeSelect.Root>
                      ) : (
                        <Input
                          size="sm"
                          value={stockForm.type}
                          placeholder="Type (optional)"
                          onChange={(event) =>
                            setStockForm((previous) => ({
                              ...previous,
                              type: event.target.value,
                            }))
                          }
                        />
                      )}
                    </FormField>

                    <FormField label="Unit">
                      {unitOptions.length > 0 ? (
                        <NativeSelect.Root size="sm">
                          <NativeSelect.Field
                            value={stockForm.unit}
                            onChange={(event) =>
                              setStockForm((previous) => ({
                                ...previous,
                                unit: event.target.value,
                              }))
                            }
                          >
                            <option value="">Select unit</option>
                            {unitOptions.map((unit) => (
                              <option key={unit} value={unit}>
                                {unit}
                              </option>
                            ))}
                          </NativeSelect.Field>
                        </NativeSelect.Root>
                      ) : (
                        <Input
                          size="sm"
                          value={stockForm.unit}
                          placeholder="Unit (optional)"
                          onChange={(event) =>
                            setStockForm((previous) => ({
                              ...previous,
                              unit: event.target.value,
                            }))
                          }
                        />
                      )}
                    </FormField>
                  </SimpleGrid>
                  {activeSites.length === 0 ? (
                    <Text fontSize="xs" color="red.600" mt={2}>
                      No active sites available. Create an active site from the Sites page first.
                    </Text>
                  ) : null}
                  <Flex justify="flex-end" gap={2} mt={3}>
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => {
                        setAddStockOpen(false);
                        setStockFormErrors({});
                      }}
                      disabled={addingStock}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="xs"
                      colorPalette="blue"
                      onClick={() => void handleAddStock()}
                      loading={addingStock}
                      disabled={activeSites.length === 0}
                    >
                      <Check size={14} />
                      Add Stock
                    </Button>
                  </Flex>
                </Box>
              ) : null}

              {stockLoading ? (
                <Flex align="center" gap={2} py={2} color="gray.500" fontSize="sm">
                  <Spinner size="sm" />
                  Loading stock...
                </Flex>
              ) : stockError ? (
                <ErrorState message={stockError} onRetry={() => void refreshStock()} compact />
              ) : stockRows.length === 0 ? (
                <EmptyState
                  compact
                  title="No stock assigned yet"
                  description="Add stock to a site to enable site-to-site transfers."
                />
              ) : (
                <Box>
                  <Box overflowX="auto" border="1px solid" borderColor="gray.200" rounded="md">
                    <Table.Root size="sm" bg="white" minW="420px">
                      <Table.Header>
                        <Table.Row>
                          <Table.ColumnHeader>Site</Table.ColumnHeader>
                          <Table.ColumnHeader>Type</Table.ColumnHeader>
                          <Table.ColumnHeader>Unit</Table.ColumnHeader>
                          <Table.ColumnHeader textAlign="end">Quantity</Table.ColumnHeader>
                        </Table.Row>
                      </Table.Header>
                      <Table.Body>
                        {pagedStockRows.map((row) => (
                          <Table.Row key={row.id}>
                            <Table.Cell>
                              {row.site_name}
                              {!row.site_active ? (
                                <Text as="span" fontSize="xs" color="gray.500">
                                  {" "}
                                  (inactive)
                                </Text>
                              ) : null}
                            </Table.Cell>
                            <Table.Cell>{row.type || "-"}</Table.Cell>
                            <Table.Cell>{row.unit || "-"}</Table.Cell>
                            <Table.Cell textAlign="end" fontWeight="600">
                              {formatIndianNumber(row.quantity, "0")}
                            </Table.Cell>
                          </Table.Row>
                        ))}
                      </Table.Body>
                    </Table.Root>
                  </Box>
                  <Box mt={3}>
                    <Pagination
                      page={stockPagination.page}
                      pageCount={stockPagination.pageCount}
                      pageSize={stockPagination.pageSize}
                      totalItems={stockPagination.totalItems}
                      startIndex={stockPagination.startIndex}
                      endIndex={stockPagination.endIndex}
                      itemLabel="stock rows"
                      onPageChange={stockPagination.setPage}
                      onPageSizeChange={stockPagination.setPageSize}
                    />
                  </Box>
                </Box>
              )}

              <Box mt={5} borderTop="1px solid" borderColor="gray.200" pt={4}>
                <Box mb={3}>
                  <Checkbox
                    checked={transferEnabled}
                    onChange={(checked) => {
                      setTransferEnabled(checked);
                      setTransferError(null);
                    }}
                    label="Transfer to Site"
                  />
                </Box>

                {transferEnabled ? (
                  <Stack gap={3}>
                    {availableStock.length === 0 ? (
                      <Text fontSize="sm" color="gray.600">
                        No stock available to transfer. Use Add stock first.
                      </Text>
                    ) : (
                      <>
                        <SimpleGrid columns={{ base: 1, md: 2 }} gap={3}>
                          <FormField label="From site" required>
                            <NativeSelect.Root size="sm">
                              <NativeSelect.Field
                                value={fromKey}
                                onChange={(event) => {
                                  const nextKey = event.target.value;
                                  setFromKey(nextKey);
                                  setTransferError(null);
                                  const nextStock =
                                    availableStock.find((row) => stockKey(row) === nextKey) ?? null;
                                  if (nextStock && nextStock.site_id === toSiteId) {
                                    setToSiteId("");
                                  }
                                }}
                              >
                                <option value="">Select stock</option>
                                {availableStock.map((row) => {
                                  const unitSuffix = row.unit ? ` ${row.unit}` : "";
                                  return (
                                    <option key={stockKey(row)} value={stockKey(row)}>
                                      {row.site_name} — {row.type || "-"} / {row.unit || "-"} (Available:{" "}
                                      {formatIndianNumber(row.quantity, "0")}
                                      {unitSuffix})
                                    </option>
                                  );
                                })}
                              </NativeSelect.Field>
                            </NativeSelect.Root>
                          </FormField>

                          <FormField label="To site" required>
                            <NativeSelect.Root size="sm" disabled={!selectedStock || transferTargetSites.length === 0}>
                              <NativeSelect.Field
                                value={toSiteId}
                                onChange={(event) => {
                                  setToSiteId(event.target.value);
                                  setTransferError(null);
                                }}
                              >
                                <option value="">Select destination site</option>
                                {transferTargetSites.map((site) => (
                                  <option key={site.id} value={site.id}>
                                    {site.name}
                                  </option>
                                ))}
                              </NativeSelect.Field>
                            </NativeSelect.Root>
                          </FormField>
                        </SimpleGrid>

                        {selectedStock ? (
                          <Box bg="blue.50" border="1px solid" borderColor="blue.100" rounded="md" px={3} py={2}>
                            <Text fontSize="sm" color="blue.800">
                              Available at {selectedStock.site_name}:{" "}
                              <strong>
                                {formatIndianNumber(selectedStock.quantity, "0")}
                                {selectedStock.unit ? ` ${selectedStock.unit}` : ""}
                              </strong>
                            </Text>
                          </Box>
                        ) : null}

                        <Box maxW={{ base: "none", md: "280px" }}>
                          <FormField label="Quantity" required error={quantityError}>
                            <Input
                              size="sm"
                              type="number"
                              step="any"
                              value={transferQuantity}
                              onChange={(event) => {
                                setTransferQuantity(event.target.value);
                                setTransferError(null);
                              }}
                              placeholder="Enter quantity"
                            />
                          </FormField>
                        </Box>

                        {selectedStock && transferTargetSites.length === 0 ? (
                          <Text fontSize="sm" color="red.600">
                            No other active site is available as a destination.
                          </Text>
                        ) : null}

                        {transferError ? (
                          <Text fontSize="sm" color="red.600">
                            {transferError}
                          </Text>
                        ) : null}

                        <Flex justify="flex-end">
                          <Button
                            size="sm"
                            colorPalette="purple"
                            onClick={() => void handleTransfer()}
                            disabled={!transferValid}
                            loading={transferring}
                          >
                            Submit Transfer
                          </Button>
                        </Flex>
                      </>
                    )}
                  </Stack>
                ) : null}
              </Box>
            </Box>
          ) : (
            <Box borderTop="1px solid" borderColor="gray.200" pt={4}>
              <Text fontSize="sm" color="gray.500">
                Save this resource first, then reopen it to add site stock and make transfers.
              </Text>
            </Box>
          )}
        </Stack>
      )}
    </Modal>
  );
}
