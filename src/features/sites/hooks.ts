import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../../core/errors/toAppError";
import { listSitesWithCounts } from "./api";
import type { Site } from "./types";

export function useSitesList() {
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listSitesWithCounts();
      setSites(items);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load sites."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { sites, loading, error, reload };
}
