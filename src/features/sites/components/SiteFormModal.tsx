import { useState } from "react";
import { Box, Button, Flex, Input, Stack, Text } from "@chakra-ui/react";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { Checkbox } from "../../../core/ui/Checkbox";
import { FormField } from "../../../core/ui/FormField";
import { Modal } from "../../../core/ui/Modal";
import { useToast } from "../../../core/ui/toaster/useToast";
import { saveSite } from "../api";
import type { Site } from "../types";

interface SiteFormModalProps {
  site: Site | null;
  onClose: () => void;
  onSaved: () => void;
}

export function SiteFormModal({ site, onClose, onSaved }: SiteFormModalProps) {
  const toast = useToast();
  const isEdit = site !== null;

  const [name, setName] = useState(site?.name ?? "");
  const [location, setLocation] = useState(site?.location ?? "");
  const [isActive, setIsActive] = useState(site?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      setErrors({ name: "Site name is required" });
      return;
    }
    setErrors({});
    setFormError(null);
    setSaving(true);
    try {
      await saveSite({
        id: site?.id,
        name,
        location,
        is_active: isActive,
      });
      setDirty(false);
      toast({
        title: isEdit ? "Site updated" : "Site created",
        status: "success",
      });
      onSaved();
    } catch (err) {
      const message = getErrorMessage(err, "Could not save site.");
      if (message.toLowerCase().includes("already exists")) {
        setErrors({ name: message });
      } else {
        setFormError(message);
      }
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
      title={isEdit ? "Edit Site" : "Add Site"}
      size="md"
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
        {formError ? (
          <Box bg="#fff5f5" border="1px solid" borderColor="#fecaca" rounded="md" p={3}>
            <Text fontSize="sm" color="red.700" role="alert">
              {formError}
            </Text>
          </Box>
        ) : null}

        <FormField label="Site Name" required error={errors.name}>
          <Input
            value={name}
            onChange={(event) => {
              setDirty(true);
              setFormError(null);
              setName(event.target.value);
              if (errors.name) setErrors({});
            }}
            placeholder="e.g. Kothapet Site"
          />
        </FormField>

        <FormField label="Location">
          <Input
            value={location}
            onChange={(event) => {
              setDirty(true);
              setFormError(null);
              setLocation(event.target.value);
            }}
            placeholder="Area, city or landmark"
          />
        </FormField>

        <Checkbox
          checked={isActive}
          onChange={(checked) => {
            setDirty(true);
            setIsActive(checked);
          }}
          label="Active site"
          hint="Sites with labour, attendance or stock history are deactivated, not deleted."
        />
      </Stack>
    </Modal>
  );
}
