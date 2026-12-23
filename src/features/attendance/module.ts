import { createElement } from "react";
import { CalendarCheck } from "lucide-react";
import type { AppModule } from "../../app/moduleTypes";
import { AttendanceLayout } from "./components/AttendanceLayout";
import LabourersPage from "./pages/LabourersPage";
import MarkAttendancePage from "./pages/MarkAttendancePage";
import ReportsPage from "./pages/ReportsPage";

export const attendanceModule: AppModule = {
  id: "attendance",
  nav: {
    label: "Labour Attendance",
    path: "/attendance",
    icon: CalendarCheck,
    order: 50,
  },
  routes: [
    {
      path: "attendance",
      element: createElement(AttendanceLayout),
      children: [
        { index: true, element: createElement(MarkAttendancePage) },
        { path: "labourers", element: createElement(LabourersPage) },
        { path: "reports", element: createElement(ReportsPage) },
      ],
    },
  ],
};
