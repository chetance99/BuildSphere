import { useCallback, useEffect, useState } from "react";
import { useBlocker, useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Button,
  Flex,
  HStack,
  Spinner,
  Tabs,
  Text,
} from "@chakra-ui/react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { ConfirmDialog } from "../../../core/ui/ConfirmDialog";
import { PageHeader } from "../../../core/ui/PageHeader";
import { useToast } from "../../../core/ui/toaster/useToast";
import { formatIndianNumber, toISODate } from "../../../core/utils/format";
import { hasErrors } from "../../../core/utils/validation";
import {
  getWorkFinances,
  getWorkItem,
  getWorkResources,
  saveWorkWithChildren,
} from "../api";
import { WorkAttachmentsSection } from "../components/WorkAttachmentsSection";
import { WorkFinancialsTab } from "../components/WorkFinancialsTab";
import {
  WorkForm,
  type WorkFormErrors,
  type WorkFormValues,
} from "../components/WorkForm";
import { WorkResourcesTab } from "../components/WorkResourcesTab";
import { useResourcesMaster, useWorkAttachments } from "../hooks";
import type { BillRow, WorkItemPayload, WorkResourceRow } from "../types";
import {
  hasRowErrors,
  validateWorkFinances,
  validateWorkResources,
  type BillRowErrors,
  type WorkResourceRowErrors,
} from "../validation";

const EMPTY_FORM: WorkFormValues = {
  workName: "",
  tenderId: null,
  cost: null,
  costDisplay: "",
  appliedDifference: null,
  workDate: "",
  validity: null,
};

export default function WorkFormPage() {
  const params = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const routeId = params.id ?? "";
  const isNew = !routeId || routeId === "new";
  const workId = isNew ? null : routeId;

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState("work");
  const [values, setValues] = useState<WorkFormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<WorkFormErrors>({});
  const [resourceErrors, setResourceErrors] = useState<Record<number, WorkResourceRowErrors>>({});
  const [billErrors, setBillErrors] = useState<Record<number, BillRowErrors>>({});
  const [resourceRows, setResourceRows] = useState<WorkResourceRow[]>([]);
  const [billRows, setBillRows] = useState<BillRow[]>([]);
  const [dirty, setDirty] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const resourcesMaster = useResourcesMaster();
  const attachments = useWorkAttachments(workId);
  const hasUnsavedChanges = dirty || attachments.queue.length > 0;

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasUnsavedChanges && !saving &&
      `${currentLocation.pathname}${currentLocation.search}` !==
        `${nextLocation.pathname}${nextLocation.search}`
  );

  useEffect(() => {
    if (!hasUnsavedChanges || saving) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges, saving]);

  const loadWork = useCallback(async () => {
    if (isNew || !workId) return;
    setLoading(true);
    try {
      const [work, resources, finances] = await Promise.all([
        getWorkItem(workId),
        getWorkResources(workId),
        getWorkFinances(workId),
      ]);

      setValues({
        workName: work.work_name ?? "",
        tenderId: work.tender_id,
        cost: work.cost,
        costDisplay: work.cost !== null ? formatIndianNumber(work.cost, "") : "",
        appliedDifference: work.applied_difference,
        workDate: work.work_date ?? "",
        validity: work.validity,
      });

      setResourceRows(
        resources.map((resource) => ({
          id: resource.id,
          name: resource.resource_name ?? "",
          type: resource.resource_type ?? "",
          unit: resource.resource_unit ?? "",
          quantity: resource.quantity_used !== null ? String(resource.quantity_used) : "",
          resource_added_date: resource.resource_added_date ?? toISODate(new Date()),
        }))
      );

      setBillRows(
        finances.map((bill) => ({
          id: bill.id,
          submitted_bill: bill.submitted_bill !== null ? String(bill.submitted_bill) : "",
          submitted_date: bill.submitted_date ?? toISODate(new Date()),
          approved_bill: bill.approved_bill !== null ? String(bill.approved_bill) : "",
          approved_date: bill.approved_date ?? "",
          pending_amount: bill.pending_amount !== null ? String(bill.pending_amount) : "",
        }))
      );
      setResourceErrors({});
      setBillErrors({});
      setDirty(false);
    } catch (err) {
      toast({
        title: "Could not load work",
        description: getErrorMessage(err),
        status: "error",
      });
      navigate("/works", { replace: true });
    } finally {
      setLoading(false);
    }
  }, [isNew, workId, toast, navigate]);

  useEffect(() => {
    if (!isNew) void loadWork();
  }, [isNew, loadWork]);

  const handleFormChange = (patch: Partial<WorkFormValues>) => {
    setDirty(true);
    setValues((previous) => ({ ...previous, ...patch }));
    setErrors((previous) => {
      const next = { ...previous };
      if (patch.workName !== undefined) next.workName = undefined;
      if (patch.tenderId !== undefined) next.tenderId = undefined;
      if (patch.cost !== undefined) next.cost = undefined;
      if (patch.appliedDifference !== undefined) next.appliedDifference = undefined;
      return next;
    });
  };

  const handleSave = async () => {
    const nextErrors: WorkFormErrors = {};
    if (!values.workName.trim()) nextErrors.workName = "Work Name is required";
    if (values.tenderId === null) nextErrors.tenderId = "Tender ID is required";
    if (values.cost === null) nextErrors.cost = "Cost is required";
    if (values.appliedDifference === null) {
      nextErrors.appliedDifference = "Applied Difference is required";
    }
    const nextResourceErrors = validateWorkResources(resourceRows);
    const nextBillErrors = validateWorkFinances(billRows);

    setErrors(nextErrors);
    setResourceErrors(nextResourceErrors);
    setBillErrors(nextBillErrors);

    if (hasErrors(nextErrors)) {
      setTab("work");
      return;
    }
    if (hasRowErrors(nextResourceErrors)) {
      setTab("resources");
      toast({
        title: "Check resource rows",
        description: "Fix the highlighted resource fields before saving.",
        status: "error",
      });
      return;
    }
    if (hasRowErrors(nextBillErrors)) {
      setTab("financials");
      toast({
        title: "Check bill rows",
        description: "Fix the highlighted financial fields before saving.",
        status: "error",
      });
      return;
    }

    const finalAmount =
      values.cost !== null && values.appliedDifference !== null
        ? values.cost + (values.cost * values.appliedDifference) / 100
        : null;

    const item: WorkItemPayload = {
      work_name: values.workName.trim(),
      tender_id: values.tenderId,
      cost: values.cost,
      applied_difference: values.appliedDifference,
      final_amount: finalAmount,
      work_date: values.workDate || null,
      validity: values.validity,
    };

    setSaving(true);
    try {
      const savedId = await saveWorkWithChildren({
        isNew,
        workId: workId ?? undefined,
        item,
        resources: resourceRows,
        finances: billRows,
      });

      setDirty(false);
      toast({
        title: isNew ? "Work created" : "Work saved",
        status: "success",
      });

      if (isNew) {
        const invalidBeforeUpload = attachments.queue.filter(
          (file) => file.status === "invalid"
        ).length;
        const failedUploads = await attachments.uploadQueue(savedId);
        if (failedUploads > 0 || invalidBeforeUpload > 0) {
          toast({
            title: "Work saved, but some attachments need attention",
            description: "Retry failed uploads or remove invalid files on this page.",
            status: "warning",
          });
          navigate(`/works/${savedId}`, { replace: true });
        } else {
          navigate("/works");
        }
      } else {
        const hasPendingFiles = attachments.queue.some(
          (file) =>
            file.status === "uploading" ||
            file.status === "queued" ||
            file.status === "error" ||
            file.status === "invalid"
        );
        if (hasPendingFiles) {
          toast({
            title: "Work saved",
            description: "Some attachments are still uploading or need attention.",
            status: "warning",
          });
        } else {
          navigate("/works");
        }
      }
    } catch (err) {
      toast({
        title: "Save failed",
        description: getErrorMessage(err),
        status: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Flex direction="column" h="100%">
      {(saving || loading) && (
        <Flex
          position="fixed"
          inset="0"
          bg="rgba(255,255,255,0.8)"
          zIndex={9999}
          align="center"
          justify="center"
        >
          <Spinner size="xl" />
        </Flex>
      )}

      <PageHeader
        title={isNew ? "Create Work" : "Work Details"}
        description={
          isNew
            ? "Add work order details and attachments. Resources and bills unlock after saving."
            : "Update work details, resources, financials and attachments."
        }
      />

      <Box bg="white" rounded="md" shadow="sm" p={{ base: 3, md: 4 }} flex="1">
        <Tabs.Root
          value={tab}
          colorPalette="purple"
          variant="line"
          onValueChange={(details) => {
            if (details.value) setTab(details.value);
          }}
        >
          <Tabs.List
            className="hide-scrollbar"
            w="100%"
            gap={1}
            mb={6}
            borderBottom="1px solid"
            borderColor="gray.200"
            overflowX="auto"
            overflowY="hidden"
          >
            <Tabs.Trigger
              value="work"
              whiteSpace="nowrap"
              flexShrink={0}
              px={{ base: 3, sm: 4 }}
              py={3}
              fontSize="sm"
              fontWeight="600"
              color="gray.500"
              _hover={{ color: "purple.600" }}
              _selected={{ color: "purple.700" }}
            >
              Work Details
            </Tabs.Trigger>
            {!isNew ? (
              <Tabs.Trigger
                value="resources"
                whiteSpace="nowrap"
                flexShrink={0}
                px={{ base: 3, sm: 4 }}
                py={3}
                fontSize="sm"
                fontWeight="600"
                color="gray.500"
                _hover={{ color: "purple.600" }}
                _selected={{ color: "purple.700" }}
              >
                Resource Details
              </Tabs.Trigger>
            ) : null}
            {!isNew ? (
              <Tabs.Trigger
                value="financials"
                whiteSpace="nowrap"
                flexShrink={0}
                px={{ base: 3, sm: 4 }}
                py={3}
                fontSize="sm"
                fontWeight="600"
                color="gray.500"
                _hover={{ color: "purple.600" }}
                _selected={{ color: "purple.700" }}
              >
                Financials
              </Tabs.Trigger>
            ) : null}
            <Tabs.Trigger
              value="attachments"
              whiteSpace="nowrap"
              flexShrink={0}
              px={{ base: 3, sm: 4 }}
              py={3}
              fontSize="sm"
              fontWeight="600"
              color="gray.500"
              _hover={{ color: "purple.600" }}
              _selected={{ color: "purple.700" }}
            >
              Attachments
              {attachments.queue.length + attachments.existing.length > 0
                ? ` (${attachments.queue.length + attachments.existing.length})`
                : ""}
            </Tabs.Trigger>
          </Tabs.List>

          <Tabs.Content value="work">
            <WorkForm values={values} errors={errors} onChange={handleFormChange} />
          </Tabs.Content>

          {!isNew ? (
            <Tabs.Content value="resources">
              {resourcesMaster.error ? (
                <Flex align="center" gap={3} mb={3} wrap="wrap">
                  <Text fontSize="sm" color="red.600">
                    {resourcesMaster.error}
                  </Text>
                  <Button size="xs" variant="outline" onClick={() => void resourcesMaster.reload()}>
                    Retry
                  </Button>
                </Flex>
              ) : null}
              <WorkResourcesTab
                rows={resourceRows}
                resourcesMaster={resourcesMaster.resources}
                errors={resourceErrors}
                onChange={(rows) => {
                  setDirty(true);
                  setResourceRows(rows);
                  setResourceErrors({});
                }}
              />
            </Tabs.Content>
          ) : null}

          {!isNew ? (
            <Tabs.Content value="financials">
              <WorkFinancialsTab
                rows={billRows}
                errors={billErrors}
                onChange={(rows) => {
                  setDirty(true);
                  setBillRows(rows);
                  setBillErrors({});
                }}
              />
            </Tabs.Content>
          ) : null}

          <Tabs.Content value="attachments">
            <WorkAttachmentsSection attachments={attachments} />
          </Tabs.Content>
        </Tabs.Root>
      </Box>

      <Box
        position={{ base: "static", md: "sticky" }}
        bottom="0"
        bg="white"
        borderTop="1px solid"
        borderColor="gray.200"
        px={{ base: 3, md: 6 }}
        py={3}
        mt={3}
        rounded={{ base: "md", md: "none" }}
      >
        <HStack justify="flex-end">
          <Button
            variant="outline"
            onClick={() => {
              if (hasUnsavedChanges) setConfirmCancelOpen(true);
              else navigate("/works");
            }}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button colorPalette="blue" onClick={() => void handleSave()} loading={saving} disabled={loading}>
            Save
          </Button>
        </HStack>
      </Box>

      <ConfirmDialog
        open={confirmCancelOpen}
        onOpenChange={setConfirmCancelOpen}
        title="Discard unsaved changes?"
        description="Your changes to this work have not been saved."
        confirmLabel="Discard and leave"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={() => navigate("/works")}
      />

      <ConfirmDialog
        open={blocker.state === "blocked"}
        onOpenChange={(open) => {
          if (!open && blocker.state === "blocked") blocker.reset();
        }}
        title="Leave with unsaved changes?"
        description="Your work changes have not been saved. If you leave now they will be lost."
        confirmLabel="Leave page"
        cancelLabel="Stay"
        tone="danger"
        onConfirm={() => {
          if (blocker.state === "blocked") blocker.proceed();
        }}
      />
    </Flex>
  );
}
