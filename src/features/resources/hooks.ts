import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../../core/errors/toAppError";
import { listResources } from "./api";
import type { Resource } from "./types";

export function useResourcesList() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listResources();
      setResources(items);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load resources."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { resources, loading, error, reload };
}
