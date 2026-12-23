import type { ReactNode } from "react";
import { Box, Dialog } from "@chakra-ui/react";

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "full" | "cover";
}

export function Modal({ open, onOpenChange, title, children, footer, size = "md" }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(details) => onOpenChange(details.open)} size={size}>
      <Dialog.Backdrop />
      <Dialog.Positioner>
        <Dialog.Content maxH="90vh" display="flex" flexDirection="column">
          <Dialog.Header>
            <Dialog.Title>{title}</Dialog.Title>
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
  );
}
