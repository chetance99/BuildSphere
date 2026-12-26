import { useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/core/lib/utils";
import { useIsMobile } from "../hooks/use-mobile";
import { ConfirmDialog } from "./ConfirmDialog";
import { Button } from "./primitives/button";
import { Drawer, DrawerContent, DrawerTitle } from "./primitives/drawer";
import { Sheet, SheetContent, SheetTitle } from "./primitives/sheet";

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

const WIDTHS = {
  xs: "data-[side=right]:sm:max-w-sm",
  sm: "data-[side=right]:sm:max-w-sm",
  md: "data-[side=right]:sm:max-w-md",
  lg: "data-[side=right]:sm:max-w-xl",
  xl: "data-[side=right]:sm:max-w-3xl",
  full: "data-[side=right]:sm:max-w-5xl",
  cover: "data-[side=right]:sm:max-w-5xl",
} as const;

/** Toasts sit outside the panel; clicking one must not close it. */
function isToastEvent(event: Event) {
  const target = event.target;
  return target instanceof Element && Boolean(target.closest("[data-sonner-toaster]"));
}

/** Side panel on desktop, bottom drawer on phones. */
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
  const isMobile = useIsMobile();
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

  const handleOpenChange = (next: boolean) => {
    if (next) onOpenChange(true);
    else requestClose();
  };

  const contentProps = {
    "aria-describedby": undefined,
    onEscapeKeyDown: (event: KeyboardEvent) => {
      if (busy) event.preventDefault();
    },
    onInteractOutside: (event: Event) => {
      if (dirty || busy || isToastEvent(event)) event.preventDefault();
    },
  };

  const renderBody = (Title: typeof SheetTitle) => (
    <>
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <Title className="text-base font-semibold">{title}</Title>
        {!closeDisabled ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Close dialog"
            disabled={busy}
            onClick={requestClose}
          >
            <X aria-hidden="true" />
          </Button>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
      {footer ? <div className="w-full border-t bg-muted/50 p-4">{footer}</div> : null}
    </>
  );

  return (
    <>
      {isMobile ? (
        <Drawer
          open={open}
          onOpenChange={handleOpenChange}
          dismissible={!dirty && !busy && !closeDisabled}
        >
          <DrawerContent
            {...contentProps}
            onEscapeKeyDown={(event) => {
              event.preventDefault();
              requestClose();
            }}
            className="outline-none data-[vaul-drawer-direction=bottom]:max-h-[92dvh]"
          >
            {renderBody(DrawerTitle)}
          </DrawerContent>
        </Drawer>
      ) : (
        <Sheet open={open} onOpenChange={handleOpenChange}>
          <SheetContent
            {...contentProps}
            showCloseButton={false}
            className={cn("gap-0 outline-none data-[side=right]:w-full", WIDTHS[size])}
          >
            {renderBody(SheetTitle)}
          </SheetContent>
        </Sheet>
      )}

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
