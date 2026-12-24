import { useState, type ReactNode } from "react";
import { Box, Dialog, IconButton } from "@chakra-ui/react";
import { X } from "lucide-react";
import { ConfirmDialog } from "./ConfirmDialog";

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "full" | "cover";
  dirty?: boolean;
  busy?: boolean;
  closeDisabled?: boolean;
}

export function Modal({
  open,
  onOpenChange,
  title,
  children,
  footer,
  size = "md",
  dirty = false,
  busy = false,
  closeDisabled = false,
}: ModalProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(open);

  if (previousOpen !== open) {
    setPreviousOpen(open);
    if (!open) setConfirmOpen(false);
  }

  const requestClose = () => {
    if (busy || closeDisabled) return;
    if (dirty) {
      setConfirmOpen(true);
      return;
    }
    onOpenChange(false);
  };

  return (
    <>
      <Dialog.Root
        open={open}
        onOpenChange={(details) => {
          if (details.open) onOpenChange(true);
          else requestClose();
        }}
        size={size}
        closeOnInteractOutside={!dirty && !busy}
        closeOnEscape={!busy}
      >
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content maxH="90vh" display="flex" flexDirection="column">
            <Dialog.Header
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              gap={3}
            >
              <Dialog.Title>{title}</Dialog.Title>
              {!closeDisabled ? (
                <IconButton
                  aria-label="Close dialog"
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={requestClose}
                >
                  <X size={18} />
                </IconButton>
              ) : null}
            </Dialog.Header>
            <Dialog.Body overflowY="auto" flex="1" py={4}>
              {children}
            </Dialog.Body>
            {footer ? (
              <Dialog.Footer>
                <Box w="100%">{footer}</Box>
              </Dialog.Footer>
            ) : null}
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Discard unsaved changes?"
        description="You have unsaved changes. Closing this dialog will discard them."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={() => {
          setConfirmOpen(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}
