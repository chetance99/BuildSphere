import { useState } from "react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { Checkbox } from "../../../core/ui/Checkbox";
import { FormField } from "../../../core/ui/FormField";
import { Modal } from "../../../core/ui/Modal";
import { Notice } from "../../../core/ui/Notice";
import { Button } from "../../../core/ui/primitives/button";
import { Input } from "../../../core/ui/primitives/input";
import { NativeSelect, NativeSelectOption } from "../../../core/ui/primitives/native-select";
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
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="button" onClick={() => void handleSave()} loading={saving}>
            Save
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {errors.form ? <Notice tone="error">{errors.form}</Notice> : null}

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

        <div className="grid gap-4 sm:grid-cols-2">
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
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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
            <NativeSelect
              value={siteId}
              onChange={(event) => {
                setDirty(true);
                setSiteId(event.target.value);
              }}
            >
              <NativeSelectOption value="">No site assigned</NativeSelectOption>
              {sites.map((site) => (
                <NativeSelectOption key={site.id} value={site.id}>
                  {site.name}
                  {!site.is_active ? " (inactive)" : ""}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
        </div>

        <Checkbox
          checked={isActive}
          onChange={(checked) => {
            setDirty(true);
            setIsActive(checked);
          }}
          label="Active labourer"
          hint="Inactive labourers are hidden from the attendance sheet but their history is kept."
        />
      </div>
    </Modal>
  );
}
