import { useMemo } from "react";
import SectionCard from "./SectionCard";
import useRedashQuery from "../lib/useRedashQuery";
import { QUERIES } from "../lib/queries.config";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { fmtINR, fmtPct } from "../lib/format";

/**
 * MAIN daily summary chart. Pattern to copy for the other DOD sections
 * (UGCAP Organic, PM, GSP) once their query IDs are filled in.
 *
 * Expected columns from query: date, total_lead, total_sale, revenue, cvr
 * Edit normalize() if your column names differ.
 */

function normalize(rows) {
  return rows.map((r) => {
    const lc = {};
    for (const [k, v] of Object.entries(r)) lc[k.toLowerCase()] = v;
    return {
      date: lc.date || lc._id_assignedon || lc.day || "",
      leads: Number(lc.total_lead ?? lc.leads ?? 0),
      sales: Number(lc.total_sale ?? lc.sales ?? 0),
      revenue: Number(lc.revenue ?? 0),
      cvr: Number(lc.cvr ?? 0),
    };
  });
}

export default function DailyTrend({ month, refreshKey }) {
  const cfg = QUERIES.dailyTrend.main;
  const { rows, loading, error, refresh, lastFetched } = useRedashQuery(cfg, month, refreshKey);

  const data = useMemo(() => {
    return normalize(rows)
      .map((r) => ({
        ...r,
        // format date as DD for x-axis labels
        label: typeof r.date === "string" ? r.date.slice(8, 10) : "",
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [rows]);

  return (
    <SectionCard
      title="Daily Trend (MAIN)"
      subtitle="Day-over-day leads, sales, revenue, CVR"
      loading={loading}
      error={error}
      onRefresh={refresh}
      lastFetched={lastFetched}
    >
      {data.length === 0 ? (
        <div className="text-sm text-gray-400 py-8 text-center">No data yet for this month.</div>
      ) : (
        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Leads & Sales</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line yAxisId="left" type="monotone" dataKey="leads" stroke="#3b82f6" strokeWidth={2} dot={false} name="Leads" />
                  <Line yAxisId="right" type="monotone" dataKey="sales" stroke="#10b981" strokeWidth={2} dot={false} name="Sales" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">CVR</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={(v) => fmtPct(v, 1)} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => fmtPct(v)} />
                  <Line type="monotone" dataKey="cvr" stroke="#8b5cf6" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </SectionCard>
  );
}
