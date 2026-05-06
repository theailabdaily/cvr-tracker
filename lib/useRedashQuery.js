import { useEffect, useState, useCallback } from "react";
import { getMonthRange } from "../lib/format";

/**
 * Fetch a Redash query through the proxy.
 * Returns { rows, columns, loading, error, refresh, lastFetched }.
 *
 * @param {Object} cfg - from queries.config.js (must have id, parameterized, label)
 * @param {Object} month - { year, month } (1-indexed)
 * @param {number} refreshKey - bump to force refetch (bypasses 5-min cache)
 */
export default function useRedashQuery(cfg, month, refreshKey = 0) {
  const [state, setState] = useState({
    rows: [],
    columns: [],
    loading: true,
    error: null,
    lastFetched: null,
  });

  const fetchData = useCallback(async (forceRefresh = false) => {
    if (!cfg || !cfg.id || cfg.id === 0) {
      setState({
        rows: [],
        columns: [],
        loading: false,
        error: `Query "${cfg?.label || "unknown"}" not configured. Edit lib/queries.config.js.`,
        lastFetched: null,
      });
      return;
    }

    setState((s) => ({ ...s, loading: true, error: null }));

    const { start, end } = getMonthRange(month);
    const params = new URLSearchParams({
      parameterized: String(cfg.parameterized),
      ...(cfg.parameterized && { p_start_date: start, p_end_date: end }),
      ...(forceRefresh && { refresh: "true" }),
    });

    try {
      const r = await fetch(`/api/redash/${cfg.id}?${params}`);
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
      setState({
        rows: data.rows || [],
        columns: data.columns || [],
        loading: false,
        error: null,
        lastFetched: new Date(),
      });
    } catch (e) {
      setState({
        rows: [],
        columns: [],
        loading: false,
        error: e.message,
        lastFetched: null,
      });
    }
  }, [cfg, month]);

  useEffect(() => {
    fetchData(refreshKey > 0);
  }, [fetchData, refreshKey]);

  return { ...state, refresh: () => fetchData(true) };
}
