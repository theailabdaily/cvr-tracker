import { useMemo } from "react";
import SectionCard from "./SectionCard";
import useRedashQuery from "../lib/useRedashQuery";
import { QUERIES, TARGETS } from "../lib/queries.config";
import { fmtINR, fmtNum, fmtPct, elapsedDaysInMonth } from "../lib/format";

/**
 * EXPECTED vs RECEIVED summary card.
 *
 * Expected shape from Redash query (any of these column names):
 *   - source: "UGC" | "AP" | "Assistant Professor"
 *   - leads (number)
 *   - sales (number)
 *   - revenue (number)
 *
 * If your column names differ, edit normalizeRow() below.
 */

function normalizeRow(row) {
  // Lower-case all keys, accept common variations
  const r = {};
  for (const [k, v] of Object.entries(row)) r[k.toLowerCase()] = v;
  const source = r.source || r.product || r.category || "";
  const leads = Number(r.leads ?? r.total_lead ?? r.lead_count ?? 0);
  const sales = Number(r.sales ?? r.total_sale ?? r.sale_count ?? 0);
  const revenue = Number(r.revenue ?? r.total_revenue ?? 0);
  return { source, leads, sales, revenue };
}

function computeRow({ source, leads, sales, revenue, daysElapsed }) {
  const targets = source.toLowerCase().startsWith("ap") || source.toLowerCase().includes("professor")
    ? TARGETS.ap
    : TARGETS.ugc;

  const expectedLeads = targets.dailyLeads * daysElapsed;
  const deficit = expectedLeads - leads;
  const expectedSales = leads * targets.expectedCVR;
  const expectedRevenue = expectedSales * targets.aov;
  const cvr = leads > 0 ? sales / leads : 0;
  const aov = sales > 0 ? revenue / sales : 0;
  const deficitRevenue = expectedRevenue - revenue;

  return {
    source,
    daily: targets.dailyLeads,
    expectedLeads,
    leads,
    deficit,
    targetAOV: targets.aov,
    expectedCVR: targets.expectedCVR,
    expectedSales,
    expectedRevenue,
    sales,
    cvr,
    revenue,
    aov,
    deficitRevenue,
  };
}

export default function ExpectedReceived({ month, refreshKey }) {
  const cfg = QUERIES.expectedReceived.summary;
  const { rows, loading, error, refresh, lastFetched } = useRedashQuery(
    cfg,
    month,
    refreshKey
  );

  const computedRows = useMemo(() => {
    const daysElapsed = elapsedDaysInMonth(month);
    const normalized = rows.map(normalizeRow);

    // Find UGC row + AP row (case insensitive)
    const ugcRow = normalized.find((r) => /ugc/i.test(r.source)) || {
      source: "UGC", leads: 0, sales: 0, revenue: 0,
    };
    const apRow = normalized.find((r) => /(ap|assistant)/i.test(r.source)) || {
      source: "Assistant Professor", leads: 0, sales: 0, revenue: 0,
    };

    return [
      computeRow({ ...ugcRow, daysElapsed }),
      computeRow({ ...apRow, daysElapsed }),
    ];
  }, [rows, month]);

  const totals = useMemo(() => {
    const t = {
      source: "Total",
      daily: computedRows.reduce((s, r) => s + r.daily, 0),
      expectedLeads: computedRows.reduce((s, r) => s + r.expectedLeads, 0),
      leads: computedRows.reduce((s, r) => s + r.leads, 0),
      deficit: computedRows.reduce((s, r) => s + r.deficit, 0),
      expectedSales: computedRows.reduce((s, r) => s + r.expectedSales, 0),
      expectedRevenue: computedRows.reduce((s, r) => s + r.expectedRevenue, 0),
      sales: computedRows.reduce((s, r) => s + r.sales, 0),
      revenue: computedRows.reduce((s, r) => s + r.revenue, 0),
      deficitRevenue: computedRows.reduce((s, r) => s + r.deficitRevenue, 0),
    };
    t.cvr = t.leads > 0 ? t.sales / t.leads : 0;
    t.aov = t.sales > 0 ? t.revenue / t.sales : 0;
    return t;
  }, [computedRows]);

  return (
    <SectionCard
      title="Expected vs Received"
      subtitle={`Month-to-date · Day ${elapsedDaysInMonth(month)} · Targets per March`}
      loading={loading}
      error={error}
      onRefresh={refresh}
      lastFetched={lastFetched}
    >
      <div className="overflow-x-auto -mx-5">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-500 uppercase tracking-wide">
              <th className="text-left px-5 py-2 font-medium">Source</th>
              <th className="text-right px-3 py-2 font-medium">Daily</th>
              <th className="text-right px-3 py-2 font-medium">Exp. Leads</th>
              <th className="text-right px-3 py-2 font-medium">Actual</th>
              <th className="text-right px-3 py-2 font-medium">Deficit</th>
              <th className="text-right px-3 py-2 font-medium">CVR</th>
              <th className="text-right px-3 py-2 font-medium">Sales</th>
              <th className="text-right px-3 py-2 font-medium">AOV</th>
              <th className="text-right px-3 py-2 font-medium">Revenue</th>
              <th className="text-right px-5 py-2 font-medium">Deficit Rev</th>
            </tr>
          </thead>
          <tbody>
            {computedRows.map((r) => (
              <tr key={r.source} className="border-t border-gray-100">
                <td className="px-5 py-3 font-medium text-gray-900">{r.source}</td>
                <td className="text-right px-3 py-3 text-gray-700">{fmtNum(r.daily)}</td>
                <td className="text-right px-3 py-3 text-gray-700">{fmtNum(r.expectedLeads)}</td>
                <td className="text-right px-3 py-3 text-gray-900 font-medium">{fmtNum(r.leads)}</td>
                <td className={`text-right px-3 py-3 font-medium ${r.deficit > 0 ? "text-red-600" : "text-green-600"}`}>
                  {fmtNum(r.deficit)}
                </td>
                <td className="text-right px-3 py-3 text-gray-700">{fmtPct(r.cvr)}</td>
                <td className="text-right px-3 py-3 text-gray-700">{fmtNum(r.sales)}</td>
                <td className="text-right px-3 py-3 text-gray-700">{fmtINR(r.aov)}</td>
                <td className="text-right px-3 py-3 text-gray-900 font-medium">{fmtINR(r.revenue)}</td>
                <td className={`text-right px-5 py-3 font-medium ${r.deficitRevenue > 0 ? "text-red-600" : "text-green-600"}`}>
                  {fmtINR(r.deficitRevenue)}
                </td>
              </tr>
            ))}
            <tr className="border-t-2 border-gray-200 bg-gray-50 font-semibold">
              <td className="px-5 py-3 text-gray-900">{totals.source}</td>
              <td className="text-right px-3 py-3 text-gray-900">{fmtNum(totals.daily)}</td>
              <td className="text-right px-3 py-3 text-gray-900">{fmtNum(totals.expectedLeads)}</td>
              <td className="text-right px-3 py-3 text-gray-900">{fmtNum(totals.leads)}</td>
              <td className={`text-right px-3 py-3 ${totals.deficit > 0 ? "text-red-700" : "text-green-700"}`}>
                {fmtNum(totals.deficit)}
              </td>
              <td className="text-right px-3 py-3 text-gray-900">{fmtPct(totals.cvr)}</td>
              <td className="text-right px-3 py-3 text-gray-900">{fmtNum(totals.sales)}</td>
              <td className="text-right px-3 py-3 text-gray-900">{fmtINR(totals.aov)}</td>
              <td className="text-right px-3 py-3 text-gray-900">{fmtINR(totals.revenue)}</td>
              <td className={`text-right px-5 py-3 ${totals.deficitRevenue > 0 ? "text-red-700" : "text-green-700"}`}>
                {fmtINR(totals.deficitRevenue)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}
