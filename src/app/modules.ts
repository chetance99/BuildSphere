import { attendanceModule } from "../features/attendance/module";
import { authModule } from "../features/auth/module";
import { dashboardModule } from "../features/dashboard/module";
import { resourcesModule } from "../features/resources/module";
import { sitesModule } from "../features/sites/module";
import { worksModule } from "../features/works/module";
import type { AppModule } from "./moduleTypes";

export const modules: AppModule[] = [
  dashboardModule,
  worksModule,
  resourcesModule,
  sitesModule,
  attendanceModule,
  authModule,
];
