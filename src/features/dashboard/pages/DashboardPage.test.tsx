import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChakraProvider, createSystem, defaultConfig } from "@chakra-ui/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { render } from "@testing-library/react";

const apiMocks = vi.hoisted(() => ({
  fetchWorksStats: vi.fn(),
  fetchBillingTotals: vi.fn(),
  fetchTodayAttendance: vi.fn(),
  fetchSitesStats: vi.fn(),
  fetchBillingTrend: vi.fn(),
  fetchAttendanceTrend: vi.fn(),
  fetchWorksByStatus: vi.fn(),
  fetchStockBySite: vi.fn(),
  fetchRecentActivity: vi.fn(),
}));

vi.mock("../api", () => apiMocks);

import DashboardPage from "./DashboardPage";

const system = createSystem(defaultConfig);

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname + location.search}</div>;
}

function renderDashboard() {
  return render(
    <ChakraProvider value={system}>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/works" element={<div>Works list route</div>} />
        </Routes>
        <LocationDisplay />
      </MemoryRouter>
    </ChakraProvider>
  );
}

describe("DashboardPage", () => {
  beforeEach(() => {
    Object.values(apiMocks).forEach((mock) => mock.mockReset());
    apiMocks.fetchWorksStats.mockRejectedValue(new Error("works failed"));
    apiMocks.fetchBillingTotals.mockResolvedValue({
      billed: 1000,
      approved: 500,
      pending: 500,
    });
    apiMocks.fetchTodayAttendance.mockResolvedValue({
      activeLabourers: 3,
      marked: 3,
      present: 1,
      absent: 1,
      halfDay: 0,
      overtime: 1,
      estimatedLabourCost: 1000,
    });
    apiMocks.fetchSitesStats.mockResolvedValue({ activeSites: 1, totalSites: 2 });
    apiMocks.fetchBillingTrend.mockResolvedValue([]);
    apiMocks.fetchAttendanceTrend.mockResolvedValue([]);
    apiMocks.fetchWorksByStatus.mockResolvedValue({
      active: 1,
      expiring: 1,
      expired: 0,
      unscheduled: 0,
    });
    apiMocks.fetchStockBySite.mockResolvedValue([]);
    apiMocks.fetchRecentActivity.mockResolvedValue([]);
  });

  it("counts overtime as working in Today's Attendance", async () => {
    renderDashboard();
    expect(await screen.findByText("2 / 3")).toBeInTheDocument();
  });

  it("does not navigate when retrying a failed expiring-works KPI", async () => {
    const user = userEvent.setup();
    renderDashboard();

    const errorMessages = await screen.findAllByText("works failed");
    expect(errorMessages.length).toBeGreaterThan(0);

    // The expiring KPI must not be wrapped in a clickable link while in error state.
    expect(
      screen.queryByRole("link", { name: /Works Expiring in 30 Days/i })
    ).not.toBeInTheDocument();

    apiMocks.fetchWorksStats.mockResolvedValue({
      totalWorks: 2,
      activeWorks: 1,
      totalContractValue: 1000,
      expiringWorks: [],
    });

    const expiringLabel = screen.getByText("Works Expiring in 30 Days");
    const card = expiringLabel.closest("div")?.parentElement as HTMLElement;
    const retryButton = within(card).getByRole("button", { name: /retry/i });
    await user.click(retryButton);

    expect(screen.getByTestId("location")).toHaveTextContent("/");
    await waitFor(() => expect(apiMocks.fetchWorksStats).toHaveBeenCalledTimes(2));
  });
});
