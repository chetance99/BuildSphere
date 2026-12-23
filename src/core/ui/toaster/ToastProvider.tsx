import { useCallback, useRef, useState, type ReactNode } from "react";
import { Box, Flex, IconButton, Text } from "@chakra-ui/react";
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { ToastContext, type ToastInput, type ToastStatus } from "./toastContext";

interface ToastItem extends ToastInput {
  id: number;
  status: ToastStatus;
}

const STATUS_STYLES: Record<ToastStatus, { border: string; iconColor: string }> = {
  success: { border: "#16a34a", iconColor: "#16a34a" },
  error: { border: "#dc2626", iconColor: "#dc2626" },
  warning: { border: "#d97706", iconColor: "#d97706" },
  info: { border: "#2563eb", iconColor: "#2563eb" },
};

function ToastIcon({ status }: { status: ToastStatus }) {
  const color = STATUS_STYLES[status].iconColor;
  if (status === "success") return <CheckCircle2 size={18} color={color} />;
  if (status === "error") return <AlertCircle size={18} color={color} />;
  if (status === "warning") return <TriangleAlert size={18} color={color} />;
  return <Info size={18} color={color} />;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (input: ToastInput) => {
      const id = nextId.current;
      nextId.current += 1;
      const item: ToastItem = { ...input, id, status: input.status ?? "info" };
      setToasts((current) => [...current.slice(-3), item]);
      const duration = input.duration ?? 4000;
      window.setTimeout(() => dismiss(id), duration);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <Box
        position="fixed"
        top={{ base: "auto", md: "16px" }}
        bottom={{ base: "84px", md: "auto" }}
        right={{ base: "12px", md: "16px" }}
        left={{ base: "12px", md: "auto" }}
        zIndex={10050}
        display="flex"
        flexDirection="column"
        gap={2}
        pointerEvents="none"
        maxW={{ base: "none", md: "360px" }}
      >
        {toasts.map((item) => (
          <Box
            key={item.id}
            role={item.status === "error" ? "alert" : "status"}
            pointerEvents="auto"
            bg="white"
            borderLeft="4px solid"
            borderLeftColor={STATUS_STYLES[item.status].border}
            borderRadius="8px"
            boxShadow="0 8px 24px rgba(0,0,0,0.14)"
            px={3}
            py={2.5}
          >
            <Flex align="flex-start" gap={2}>
              <Box mt="1px" flexShrink={0}>
                <ToastIcon status={item.status} />
              </Box>
              <Box flex="1" minW={0}>
                <Text fontWeight="600" fontSize="sm" color="gray.800">
                  {item.title}
                </Text>
                {item.description ? (
                  <Text fontSize="xs" color="gray.600" mt={0.5} wordBreak="break-word">
                    {item.description}
                  </Text>
                ) : null}
              </Box>
              <IconButton
                aria-label="Dismiss notification"
                size="xs"
                variant="ghost"
                colorPalette="gray"
                onClick={() => dismiss(item.id)}
              >
                <X size={14} />
              </IconButton>
            </Flex>
          </Box>
        ))}
      </Box>
    </ToastContext.Provider>
  );
}
