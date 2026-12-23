import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../../core/errors/toAppError";
import { listAttendanceSites, listLabourers } from "./api";
import type { AttendanceSite, Labourer } from "./types";

export function useAttendanceSites() {
  const [sites, setSites] = useState<AttendanceSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listAttendanceSites();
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

export function useLabourers() {
  const [labourers, setLabourers] = useState<Labourer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listLabourers();
      setLabourers(items);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load labourers."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { labourers, loading, error, reload };
}
