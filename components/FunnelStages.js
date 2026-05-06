import { useMemo } from "react";
import SectionCard from "./SectionCard";
import useRedashQuery from "../lib/useRedashQuery";
import { QUERIES } from "../lib/queries.config";
import { fmtNum, fmtPct } from "../lib/format";

/**
 * Lead funnel stage breakdown.
 *
 * Expected columns: stage, leads, percent, cpl, chase, funnel_type
 * `funnel_type` lets us pivot — e.g., "Foundation Form", "GSP Form", etc.
 */

function normalize(rows) {
  return rows.map((r) => {
    const lc = {};
    for (const [k, v] of Object.entries(r)) lc[k.toLowerCase()] = v;
    return {
      stage: lc.stage || "",
      leads: Number(lc.leads ?? 0),
      percent: Number(lc.percent ?? 0),
      cpl: Number(lc.cpl ?? 0),
      chase: Number(lc.chase ?? 0),
      funnel: lc.funnel_type || lc.funnel || lc.template || "All",
    };
  });
}

export default function FunnelStages({ month, refreshKey }) {
  const cfg = QUERIES.funnelStages.leadsStageWise;
  const { rows, loading, error, refresh, lastFetched } = useRedashQuery(cfg, month, refreshKey);

  const grouped = useMemo(() => {
    const data = normalize(rows);
    const byFunnel = {};
    for (const r of data) {
      if (!byFunnel[r.funnel]) byFunnel[r.funnel] = [];
      byFunnel[r.funnel].push(r);
    }
    return byFunnel;
  }, [rows]);

  return (
    <SectionCard
      title="Funnel Stages"
      subtitle="Lead distribution by stage and funnel"
      loading={loading}
      error={error}
      onRefresh={refresh}
      lastFetched={lastFetched}
    >
      {Object.keys(grouped).length === 0 ? (
        <div className="text-sm text-gray-400 py-8 text-center">No data yet.</div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([funnel, stages]) => (
            <div key={funnel}>
              <h3 className="text-sm font-medium text-gray-700 mb-2">{funnel}</h3>
              <div className="overflow-x-auto -mx-5">
                <table className="min-w-full text-sm">
                  <thead className="text-xs text-gray-500 uppercase tracking-wide">
                    <tr>
                      <th className="text-left px-5 py-2 font-medium">Stage</th>
                      <th className="text-right px-3 py-2 font-medium">Leads</th>
                      <th className="text-right px-3 py-2 font-medium">% of Total</th>
                      <th className="text-right px-3 py-2 font-medium">CPL</th>
                      <th className="text-right px-5 py-2 font-medium">Chase</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stages.map((s) => (
                      <tr key={s.stage} className="border-t border-gray-100">
                        <td className="px-5 py-2 text-gray-900 font-medium">{s.stage}</td>
                        <td className="text-right px-3 py-2 text-gray-700">{fmtNum(s.leads)}</td>
                        <td className="text-right px-3 py-2 text-gray-700">{fmtPct(s.percent)}</td>
                        <td className="text-right px-3 py-2 text-gray-700">{s.cpl?.toFixed(1) || "—"}</td>
                        <td className="text-right px-5 py-2 text-gray-700">{s.chase?.toFixed(1) || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}
