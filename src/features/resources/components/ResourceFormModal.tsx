import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { usePagination } from "../../../core/hooks/pagination";
import { Checkbox } from "../../../core/ui/Checkbox";
import { EmptyState } from "../../../core/ui/EmptyState";
import { ErrorState } from "../../../core/ui/ErrorState";
import { FormField } from "../../../core/ui/FormField";
import { Modal } from "../../../core/ui/Modal";
import { Notice } from "../../../core/ui/Notice";
import { Button } from "../../../core/ui/primitives/button";
import { Input } from "../../../core/ui/primitives/input";
import { NativeSelect, NativeSelectOption } from "../../../core/ui/primitives/native-select";
import { Spinner } from "../../../core/ui/primitives/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../../core/ui/primitives/table";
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

  const renderValueList = (
    label: string,
    values: string[],
    setter: (next: string[]) => void,
    lockedCount: number,
    placeholder: string
  ) => (
    <div>
      <h3 className="mb-2 text-sm font-semibold">{label}s</h3>
      <div className="grid gap-3 sm:grid-cols-3">
        {values.map((value, index) => (
          <Input
            key={index}
            aria-label={`${label} ${index + 1}`}
            value={value}
            placeholder={placeholder}
            readOnly={isReferenced && index < lockedCount}
            className="read-only:bg-muted"
            onChange={(event) => {
              setDirty(true);
              setFormError(null);
              updateArrayValue(values, index, event.target.value, setter);
            }}
          />
        ))}
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="mt-3"
        onClick={() => {
          setDirty(true);
          setter([...values, ""]);
        }}
      >
        <Plus aria-hidden="true" />
        Add {label}
      </Button>
    </div>
  );

  const renderStockChoice = (field: "type" | "unit", options: string[]) =>
    options.length > 0 ? (
      <NativeSelect
        value={stockForm[field]}
        onChange={(event) =>
          setStockForm((previous) => ({ ...previous, [field]: event.target.value }))
        }
      >
        <NativeSelectOption value="">Select {field}</NativeSelectOption>
        {options.map((option) => (
          <NativeSelectOption key={option} value={option}>
            {option}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    ) : (
      <Input
        value={stockForm[field]}
        placeholder={`${field === "type" ? "Type" : "Unit"} (optional)`}
        onChange={(event) =>
          setStockForm((previous) => ({ ...previous, [field]: event.target.value }))
        }
      />
    );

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
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void handleSave()}
            loading={saving}
            disabled={loading || Boolean(loadError)}
          >
            Save
          </Button>
        </div>
      }
    >
      {loading ? (
        <div className="flex justify-center py-10">
          <Spinner className="size-7" />
        </div>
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
        <div className="flex flex-col gap-5">
          {formError ? <Notice tone="error">{formError}</Notice> : null}
          {isReferenced ? (
            <Notice tone="warning">
              This resource is already referenced in work items. Existing types and units stay
              read-only; you can only add new ones.
            </Notice>
          ) : null}

          <FormField label="Resource Name" required error={errors.resourceName}>
            <Input
              value={resourceName}
              readOnly={isReferenced}
              className="read-only:bg-muted"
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

          {renderValueList("Type", types, setTypes, initialTypesCount, "PPC / OPC / 8mm")}
          {renderValueList("Unit", units, setUnits, initialUnitsCount, "Bag / Tonne")}

          {!isNew && resourceId ? (
            <div className="border-t pt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Stock by Site</h3>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setAddStockOpen((open) => !open)}
                >
                  {addStockOpen ? <X aria-hidden="true" /> : <Plus aria-hidden="true" />}
                  {addStockOpen ? "Close" : "Add stock"}
                </Button>
              </div>

              {addStockOpen ? (
                <div className="mb-4 rounded-lg border bg-muted/50 p-3">
                  <p className="mb-3 text-sm font-medium">Add stock to a site</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField label="Site" required error={stockFormErrors.siteId}>
                      <NativeSelect
                        value={stockForm.siteId}
                        onChange={(event) => {
                          setStockForm((previous) => ({
                            ...previous,
                            siteId: event.target.value,
                          }));
                          setStockFormErrors((previous) => ({ ...previous, siteId: undefined }));
                        }}
                      >
                        <NativeSelectOption value="">Select site</NativeSelectOption>
                        {activeSites.map((site) => (
                          <NativeSelectOption key={site.id} value={site.id}>
                            {site.name}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    </FormField>

                    <FormField label="Quantity" required error={stockFormErrors.quantity}>
                      <Input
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

                    <FormField label="Type">{renderStockChoice("type", typeOptions)}</FormField>
                    <FormField label="Unit">{renderStockChoice("unit", unitOptions)}</FormField>
                  </div>
                  {activeSites.length === 0 ? (
                    <p className="mt-2 text-xs text-destructive">
                      No active sites available. Create an active site from the Sites page first.
                    </p>
                  ) : null}
                  <div className="mt-3 flex justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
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
                      type="button"
                      size="sm"
                      onClick={() => void handleAddStock()}
                      loading={addingStock}
                      disabled={activeSites.length === 0}
                    >
                      <Check aria-hidden="true" />
                      Add Stock
                    </Button>
                  </div>
                </div>
              ) : null}

              {stockLoading ? (
                <div className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
                  <Spinner />
                  Loading stock...
                </div>
              ) : stockError ? (
                <ErrorState message={stockError} onRetry={() => void refreshStock()} compact />
              ) : stockRows.length === 0 ? (
                <EmptyState
                  compact
                  title="No stock assigned yet"
                  description="Add stock to a site to enable site-to-site transfers."
                />
              ) : (
                <div>
                  <div className="overflow-hidden rounded-lg border">
                    <Table>
                      <TableHeader className="bg-muted/60">
                        <TableRow>
                          <TableHead>Site</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Unit</TableHead>
                          <TableHead className="text-right">Quantity</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pagedStockRows.map((row) => (
                          <TableRow key={row.id}>
                            <TableCell className="whitespace-normal">
                              {row.site_name}
                              {!row.site_active ? (
                                <span className="text-xs text-muted-foreground"> (inactive)</span>
                              ) : null}
                            </TableCell>
                            <TableCell>{row.type || "-"}</TableCell>
                            <TableCell>{row.unit || "-"}</TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {formatIndianNumber(row.quantity, "0")}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <div className="mt-3">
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
                  </div>
                </div>
              )}

              <div className="mt-5 border-t pt-4">
                <div className="mb-3">
                  <Checkbox
                    checked={transferEnabled}
                    onChange={(checked) => {
                      setTransferEnabled(checked);
                      setTransferError(null);
                    }}
                    label="Transfer to Site"
                  />
                </div>

                {transferEnabled ? (
                  <div className="flex flex-col gap-3">
                    {availableStock.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No stock available to transfer. Use Add stock first.
                      </p>
                    ) : (
                      <>
                        <div className="grid gap-3 md:grid-cols-2">
                          <FormField label="From site" required>
                            <NativeSelect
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
                              <NativeSelectOption value="">Select stock</NativeSelectOption>
                              {availableStock.map((row) => {
                                const unitSuffix = row.unit ? ` ${row.unit}` : "";
                                return (
                                  <NativeSelectOption key={stockKey(row)} value={stockKey(row)}>
                                    {row.site_name} — {row.type || "-"} / {row.unit || "-"}{" "}
                                    (Available: {formatIndianNumber(row.quantity, "0")}
                                    {unitSuffix})
                                  </NativeSelectOption>
                                );
                              })}
                            </NativeSelect>
                          </FormField>

                          <FormField label="To site" required>
                            <NativeSelect
                              disabled={!selectedStock || transferTargetSites.length === 0}
                              value={toSiteId}
                              onChange={(event) => {
                                setToSiteId(event.target.value);
                                setTransferError(null);
                              }}
                            >
                              <NativeSelectOption value="">
                                Select destination site
                              </NativeSelectOption>
                              {transferTargetSites.map((site) => (
                                <NativeSelectOption key={site.id} value={site.id}>
                                  {site.name}
                                </NativeSelectOption>
                              ))}
                            </NativeSelect>
                          </FormField>
                        </div>

                        {selectedStock ? (
                          <Notice tone="info">
                            Available at {selectedStock.site_name}:{" "}
                            <strong>
                              {formatIndianNumber(selectedStock.quantity, "0")}
                              {selectedStock.unit ? ` ${selectedStock.unit}` : ""}
                            </strong>
                          </Notice>
                        ) : null}

                        <div className="md:max-w-70">
                          <FormField label="Quantity" required error={quantityError}>
                            <Input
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
                        </div>

                        {selectedStock && transferTargetSites.length === 0 ? (
                          <p className="text-sm text-destructive">
                            No other active site is available as a destination.
                          </p>
                        ) : null}

                        {transferError ? (
                          <p className="text-sm text-destructive">{transferError}</p>
                        ) : null}

                        <div className="flex justify-end">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => void handleTransfer()}
                            disabled={!transferValid}
                            loading={transferring}
                          >
                            Submit Transfer
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="border-t pt-4">
              <p className="text-sm text-muted-foreground">
                Save this resource first, then reopen it to add site stock and make transfers.
              </p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
