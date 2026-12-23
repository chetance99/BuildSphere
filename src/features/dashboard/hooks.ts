import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../../core/errors/toAppError";
import {
  fetchAttendanceTrend,
  fetchBillingTotals,
  fetchBillingTrend,
  fetchRecentActivity,
  fetchSitesStats,
  fetchStockBySite,
  fetchTodayAttendance,
  fetchWorksByStatus,
  fetchWorksStats,
} from "./api";
import type {
  DashboardSectionKey,
  DashboardSections,
  SectionState,
} from "./types";

const INITIAL_SECTIONS: DashboardSections = {
  works: { data: null, loading: true, error: null },
  billing: { data: null, loading: true, error: null },
  todayAttendance: { data: null, loading: true, error: null },
  sites: { data: null, loading: true, error: null },
  billingTrend: { data: null, loading: true, error: null },
  attendanceTrend: { data: null, loading: true, error: null },
  worksByStatus: { data: null, loading: true, error: null },
  stockBySite: { data: null, loading: true, error: null },
  recentActivity: { data: null, loading: true, error: null },
};

const LOADERS: {
  [K in DashboardSectionKey]: () => Promise<NonNullable<DashboardSections[K]["data"]>>;
} = {
  works: fetchWorksStats,
  billing: fetchBillingTotals,
  todayAttendance: fetchTodayAttendance,
  sites: fetchSitesStats,
  billingTrend: fetchBillingTrend,
  attendanceTrend: fetchAttendanceTrend,
  worksByStatus: fetchWorksByStatus,
  stockBySite: fetchStockBySite,
  recentActivity: fetchRecentActivity,
};

const FALLBACKS: Record<DashboardSectionKey, string> = {
  works: "Could not load work stats.",
  billing: "Could not load billing totals.",
  todayAttendance: "Could not load today's attendance.",
  sites: "Could not load site stats.",
  billingTrend: "Could not load billing trend.",
  attendanceTrend: "Could not load attendance trend.",
  worksByStatus: "Could not load works by status.",
  stockBySite: "Could not load stock by site.",
  recentActivity: "Could not load recent activity.",
};

function settleResult<T>(
  result: PromiseSettledResult<T>,
  fallback: string
): SectionState<T> {
  if (result.status === "fulfilled") {
    return { data: result.value, loading: false, error: null };
  }
  return {
    data: null,
    loading: false,
    error: getErrorMessage(result.reason, fallback),
  };
}

export function useDashboardData() {
  const [sections, setSections] = useState<DashboardSections>(INITIAL_SECTIONS);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const results = await Promise.allSettled([
        fetchWorksStats(),
        fetchBillingTotals(),
        fetchTodayAttendance(),
        fetchSitesStats(),
        fetchBillingTrend(),
        fetchAttendanceTrend(),
        fetchWorksByStatus(),
        fetchStockBySite(),
        fetchRecentActivity(),
      ] as const);

      if (!active) return;

      setSections({
        works: settleResult(results[0], FALLBACKS.works),
        billing: settleResult(results[1], FALLBACKS.billing),
        todayAttendance: settleResult(results[2], FALLBACKS.todayAttendance),
        sites: settleResult(results[3], FALLBACKS.sites),
        billingTrend: settleResult(results[4], FALLBACKS.billingTrend),
        attendanceTrend: settleResult(results[5], FALLBACKS.attendanceTrend),
        worksByStatus: settleResult(results[6], FALLBACKS.worksByStatus),
        stockBySite: settleResult(results[7], FALLBACKS.stockBySite),
        recentActivity: settleResult(results[8], FALLBACKS.recentActivity),
      });
    };

    void load();
    return () => {
      active = false;
    };
  }, []);

  const retry = useCallback(async (key: DashboardSectionKey) => {
    setSections(
      (previous) =>
        ({
          ...previous,
          [key]: { ...previous[key], loading: true, error: null },
        }) as DashboardSections
    );

    try {
      const data = await LOADERS[key]();
      setSections(
        (previous) =>
          ({
            ...previous,
            [key]: { data, loading: false, error: null },
          }) as DashboardSections
      );
    } catch (error) {
      setSections(
        (previous) =>
          ({
            ...previous,
            [key]: {
              data: previous[key].data,
              loading: false,
              error: getErrorMessage(error, FALLBACKS[key]),
            },
          }) as DashboardSections
      );
    }
  }, []);

  return { sections, retry };
}
