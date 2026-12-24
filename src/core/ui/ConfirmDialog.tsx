import { useState, type ReactNode } from "react";
import { Button, Dialog, Flex, Text } from "@chakra-ui/react";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "primary",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm();
    } catch {
      // Callers surface their own errors (usually via toast). Keep the dialog
      // mounted and release the busy state instead of throwing unhandled.
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = () => {
    if (busy) return;
    onOpenChange(false);
    onCancel?.();
  };

  return (
    <Dialog.Root open={open} onOpenChange={(details) => { if (!details.open) handleCancel(); }} size="sm">
      <Dialog.Backdrop />
      <Dialog.Positioner>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>{title}</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>
            {typeof description === "string" ? (
              <Text fontSize="sm" color="gray.600">
                {description}
              </Text>
            ) : (
              description
            )}
          </Dialog.Body>
          <Dialog.Footer>
            <Flex gap={2} justify="flex-end" w="100%">
              <Button variant="outline" onClick={handleCancel} disabled={busy}>
                {cancelLabel}
              </Button>
              <Button
                colorPalette={tone === "danger" ? "red" : "blue"}
                onClick={() => void handleConfirm()}
                loading={busy}
              >
                {confirmLabel}
              </Button>
            </Flex>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  );
}
