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
        onValueChange={(details) => {
          const next = TABS.find((tab) => tab.value === details.value);
          if (next) navigate(next.path);
        }}
        mb={4}
      >
        <Tabs.List overflowX="auto" w="100%">
          {TABS.map((tab) => (
            <Tabs.Trigger key={tab.value} value={tab.value} whiteSpace="nowrap">
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </Tabs.Root>
      <Outlet />
    </Box>
  );
}
