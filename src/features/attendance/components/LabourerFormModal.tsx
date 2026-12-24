import { useState } from "react";
import {
  Box,
  Button,
  Flex,
  Input,
  NativeSelect,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { Checkbox } from "../../../core/ui/Checkbox";
import { FormField } from "../../../core/ui/FormField";
import { Modal } from "../../../core/ui/Modal";
import { useToast } from "../../../core/ui/toaster/useToast";
import { isValidPhone } from "../../../core/utils/validation";
import { saveLabourer } from "../api";
import type { AttendanceSite, Labourer } from "../types";

interface LabourerFormModalProps {
  labourer: Labourer | null;
  sites: AttendanceSite[];
  onClose: () => void;
  onSaved: () => void;
}

export function LabourerFormModal({
  labourer,
  sites,
  onClose,
  onSaved,
}: LabourerFormModalProps) {
  const toast = useToast();
  const isEdit = labourer !== null;

  const [name, setName] = useState(labourer?.name ?? "");
  const [phone, setPhone] = useState(labourer?.phone ?? "");
  const [trade, setTrade] = useState(labourer?.trade ?? "");
  const [dailyWage, setDailyWage] = useState(
    labourer !== null ? String(labourer.daily_wage) : ""
  );
  const [siteId, setSiteId] = useState(labourer?.site_id ?? "");
  const [isActive, setIsActive] = useState(labourer?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = "Labourer name is required";
    if (phone.trim() && !isValidPhone(phone)) {
      nextErrors.phone = "Enter a valid phone number (7-15 digits)";
    }
    if (!dailyWage.trim()) {
      nextErrors.dailyWage = "Daily wage is required";
    } else {
      const wage = Number(dailyWage);
      if (!Number.isFinite(wage) || wage < 0) {
        nextErrors.dailyWage = "Daily wage cannot be negative";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await saveLabourer({
        id: labourer?.id,
        name,
        phone,
        trade,
        daily_wage: Number(dailyWage),
        site_id: siteId || null,
        is_active: isActive,
      });
      setDirty(false);
      toast({
        title: isEdit ? "Labourer updated" : "Labourer added",
        status: "success",
      });
      onSaved();
    } catch (err) {
      setErrors({ form: getErrorMessage(err, "Could not save labourer.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
      title={isEdit ? "Edit Labourer" : "Add Labourer"}
      size="lg"
      dirty={dirty}
      busy={saving}
      footer={
        <Flex justify="flex-end" gap={2}>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button colorPalette="blue" onClick={() => void handleSave()} loading={saving}>
            Save
          </Button>
        </Flex>
      }
    >
      <Stack gap={4}>
        {errors.form ? (
          <Box bg="#fff5f5" border="1px solid" borderColor="#fecaca" rounded="md" p={3}>
            <Text fontSize="sm" color="red.700">
              {errors.form}
            </Text>
          </Box>
        ) : null}

        <FormField label="Full Name" required error={errors.name}>
          <Input
            value={name}
            onChange={(event) => {
              setDirty(true);
              setName(event.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
            }}
            placeholder="e.g. Ramesh Kumar"
          />
        </FormField>

        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
          <FormField label="Phone" error={errors.phone}>
            <Input
              value={phone}
              onChange={(event) => {
                setDirty(true);
                setPhone(event.target.value);
                if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
              }}
              placeholder="e.g. 98765 43210"
            />
          </FormField>

          <FormField label="Trade">
            <Input
              value={trade}
              onChange={(event) => {
                setDirty(true);
                setTrade(event.target.value);
              }}
              placeholder="e.g. Mason / Helper"
            />
          </FormField>
        </SimpleGrid>

        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
          <FormField label="Daily Wage (₹)" required error={errors.dailyWage}>
            <Input
              type="number"
              min={0}
              step="any"
              value={dailyWage}
              onChange={(event) => {
                setDirty(true);
                setDailyWage(event.target.value);
                if (errors.dailyWage) setErrors((prev) => ({ ...prev, dailyWage: "" }));
              }}
              placeholder="e.g. 700"
            />
          </FormField>

          <FormField label="Home Site">
            <NativeSelect.Root size="sm" h="40px">
              <NativeSelect.Field
                value={siteId}
                onChange={(event) => {
                  setDirty(true);
                  setSiteId(event.target.value);
                }}
                height="40px"
              >
                <option value="">No site assigned</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                    {!site.is_active ? " (inactive)" : ""}
                  </option>
                ))}
              </NativeSelect.Field>
            </NativeSelect.Root>
          </FormField>
        </SimpleGrid>

        <Checkbox
          checked={isActive}
          onChange={(checked) => {
            setDirty(true);
            setIsActive(checked);
          }}
          label="Active labourer"
          hint="Inactive labourers are hidden from the attendance sheet but their history is kept."
        />
      </Stack>
    </Modal>
  );
}
