import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger } from "../../../core/ui/primitives/tabs";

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
    <div>
      {/* Manual activation: focus returning to a tab must not navigate again. */}
      <Tabs
        value={active}
        activationMode="manual"
        onValueChange={(value) => {
          const next = TABS.find((tab) => tab.value === value);
          if (next) navigate(next.path);
        }}
        className="mb-5"
      >
        <div className="hide-scrollbar overflow-x-auto border-b">
          <TabsList variant="line" className="h-10">
            {TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>
      <Outlet />
    </div>
  );
}
