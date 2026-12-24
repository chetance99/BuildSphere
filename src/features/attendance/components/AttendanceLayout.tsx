import { Box, Tabs } from "@chakra-ui/react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

const TABS = [
  { value: "mark", label: "Mark Attendance", path: "/attendance" },
  { value: "labourers", label: "Labourers", path: "/attendance/labourers" },
  { value: "reports", label: "Reports", path: "/attendance/reports" },
];

export function AttendanceLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const active =
    TABS.find((tab) => tab.path !== "/attendance" && location.pathname.startsWith(tab.path))
      ?.value ?? "mark";

  return (
    <Box>
      <Tabs.Root
        value={active}
        colorPalette="purple"
        variant="line"
        onValueChange={(details) => {
          const next = TABS.find((tab) => tab.value === details.value);
          if (next) navigate(next.path);
        }}
        mb={5}
      >
        <Tabs.List
          className="hide-scrollbar"
          w="100%"
          gap={1}
          borderBottom="1px solid"
          borderColor="gray.200"
          overflowX="auto"
          overflowY="hidden"
        >
          {TABS.map((tab) => (
            <Tabs.Trigger
              key={tab.value}
              value={tab.value}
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
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </Tabs.Root>
      <Outlet />
    </Box>
  );
}
