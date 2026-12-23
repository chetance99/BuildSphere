import { useState } from "react";
import { Box, Button, Flex, Input, Stack, Text } from "@chakra-ui/react";
import { getErrorMessage } from "../../../core/errors/toAppError";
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
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      setErrors({ name: "Site name is required" });
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await saveSite({
        id: site?.id,
        name,
        location,
        is_active: isActive,
      });
      toast({
        title: isEdit ? "Site updated" : "Site created",
        status: "success",
      });
      onSaved();
    } catch (err) {
      setErrors({ name: getErrorMessage(err, "Could not save site.") });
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
        <FormField label="Site Name" required error={errors.name}>
          <Input
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (errors.name) setErrors({});
            }}
            placeholder="e.g. Kothapet Site"
          />
        </FormField>

        <FormField label="Location">
          <Input
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Area, city or landmark"
          />
        </FormField>

        <Box>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            <Text fontSize="sm" fontWeight="600" color="gray.800">
              Active site
            </Text>
          </label>
          <Text fontSize="xs" color="gray.500" mt={1}>
            Sites with labour, attendance or stock history are deactivated, not deleted.
          </Text>
        </Box>
      </Stack>
    </Modal>
  );
}
