import { useMemo, useState } from "react";
import SectionCard from "./SectionCard";
import useRedashQuery from "../lib/useRedashQuery";
import { QUERIES } from "../lib/queries.config";
import { fmtINR, fmtNum, fmtPct } from "../lib/format";
import { ChevronDown, ChevronUp } from "lucide-react";

/**
 * Team / BDA performance table.
 *
 * Expected columns from "Current CVR" query:
 *   - team, email, leads, sale, revenue, cvr, avg_cpl, avg_chase_day
 * Adjust normalize() if your column names differ.
 *
 * STUB: this currently uses only the currentCVR query. To layer in
 * OPENCLOSED + Bifurcation, fetch those queries here too and merge by email.
 */

function normalize(rows) {
  return rows.map((r) => {
    const lc = {};
    for (const [k, v] of Object.entries(r)) lc[k.toLowerCase()] = v;
    return {
      team: lc.team || lc["tl/atl/super bda"] || lc.tl_name || "",
      email: lc.email || lc.agent_email || "",
      leads: Number(lc.leads ?? lc.total_leads ?? 0),
      sale: Number(lc.sale ?? lc.sales ?? 0),
      revenue: Number(lc.revenue ?? 0),
      cvr: Number(lc.cvr ?? 0),
      avg_cpl: Number(lc.avg_cpl ?? lc.cpl ?? 0),
      avg_chase: Number(lc.avg_chase_day ?? lc.chase ?? 0),
    };
  });
}

export default function TeamPerformance({ month, refreshKey }) {
  const cfg = QUERIES.teamPerformance.currentCVR;
  const { rows, loading, error, refresh, lastFetched } = useRedashQuery(cfg, month, refreshKey);
  const [sortBy, setSortBy] = useState({ key: "leads", dir: "desc" });

  const data = useMemo(() => {
    const arr = normalize(rows);
    arr.sort((a, b) => {
      const av = a[sortBy.key];
      const bv = b[sortBy.key];
      if (typeof av === "string") {
        return sortBy.dir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortBy.dir === "asc" ? av - bv : bv - av;
    });
    return arr;
  }, [rows, sortBy]);

  function toggleSort(key) {
    setSortBy((s) => ({
      key,
      dir: s.key === key && s.dir === "desc" ? "asc" : "desc",
    }));
  }

  const Header = ({ label, k, align = "right" }) => (
    <th
      onClick={() => toggleSort(k)}
      className={`px-3 py-2 font-medium cursor-pointer hover:bg-gray-100 select-none ${align === "right" ? "text-right" : "text-left"}`}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {sortBy.key === k && (sortBy.dir === "desc" ? <ChevronDown size={12} /> : <ChevronUp size={12} />)}
      </span>
    </th>
  );

  return (
    <SectionCard
      title="Team / BDA Performance"
      subtitle={`${data.length} BDAs · sorted by ${sortBy.key}`}
      loading={loading}
      error={error}
      onRefresh={refresh}
      lastFetched={lastFetched}
    >
      {data.length === 0 ? (
        <div className="text-sm text-gray-400 py-8 text-center">No data yet.</div>
      ) : (
        <div className="overflow-x-auto -mx-5 max-h-[600px]">
          <table className="min-w-full text-sm">
            <thead className="sticky top-0 bg-white border-b border-gray-200 text-xs text-gray-500 uppercase tracking-wide">
              <tr>
                <Header label="Team" k="team" align="left" />
                <Header label="Email" k="email" align="left" />
                <Header label="Leads" k="leads" />
                <Header label="Sales" k="sale" />
                <Header label="Revenue" k="revenue" />
                <Header label="CVR" k="cvr" />
                <Header label="Avg CPL" k="avg_cpl" />
                <Header label="Avg Chase" k="avg_chase" />
              </tr>
            </thead>
            <tbody>
              {data.map((r, i) => (
                <tr key={r.email + i} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-3 py-2 text-gray-700 truncate max-w-xs">{r.team}</td>
                  <td className="px-3 py-2 text-gray-500 text-xs truncate max-w-xs">{r.email}</td>
                  <td className="text-right px-3 py-2 text-gray-900">{fmtNum(r.leads)}</td>
                  <td className="text-right px-3 py-2 text-gray-700">{fmtNum(r.sale)}</td>
                  <td className="text-right px-3 py-2 text-gray-900">{fmtINR(r.revenue)}</td>
                  <td className="text-right px-3 py-2 text-gray-700">{fmtPct(r.cvr)}</td>
                  <td className="text-right px-3 py-2 text-gray-700">{r.avg_cpl?.toFixed(1) || "—"}</td>
                  <td className="text-right px-3 py-2 text-gray-700">{r.avg_chase?.toFixed(1) || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}
