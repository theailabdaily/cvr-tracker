// ============================================================
// QUERIES CONFIG
// This is the ONE file you edit when query IDs change.
// ============================================================
//
// For each Redash query feeding the dashboard, fill in:
//   - id: the numeric query ID from Redash (URL: /queries/123 → 123)
//   - parameterized: true if query accepts {{p_start_date}} & {{p_end_date}}
//   - paramNames (optional): override if your query uses different param names
//   - label: shown on error messages and refresh buttons
//
// Mark `parameterized: false` for hardcoded-date queries — the dashboard
// will fetch their last cached results only (no month switching for those).

export const QUERIES = {
  expectedReceived: {
    // Feeds the EXPECTEDRECEIVED summary card (UGC + AP daily target vs actual)
    // Expected columns: source, leads, sales, revenue
    summary: {
      id: 0,
      parameterized: true,
      label: "Expected Received Summary",
    },
  },

  dailyTrend: {
    // Feeds MAIN daily summary chart
    // Expected columns: date, total_lead, total_sale, revenue, cvr
    main: { id: 0, parameterized: true, label: "MAIN daily" },
    // UGCAP DOD splits — leave id: 0 if you don't have separate queries
    organicDOD: { id: 0, parameterized: true, label: "UGC NET Organic DOD" },
    pmDOD: { id: 0, parameterized: true, label: "UGC NET PM DOD" },
    gspDOD: { id: 0, parameterized: true, label: "UGC NET GSP DOD" },
  },

  teamPerformance: {
    // Feeds Current CVR + OPENCLOSED + Bifurcation tables
    // Expected columns: team, email, leads, sale, revenue, cvr, avg_cpl, avg_chase_day
    currentCVR: { id: 0, parameterized: true, label: "Current CVR" },
    openClosed: { id: 0, parameterized: true, label: "OPENCLOSED UGC" },
    bifurcation: { id: 0, parameterized: true, label: "Bifurcation BDTL" },
  },

  funnelStages: {
    // Expected columns: stage, leads, percent, cpl, chase, funnel_type
    leadsStageWise: { id: 0, parameterized: true, label: "All Leads Stage wise" },
  },
};

// ============================================================
// TARGETS — kept in code so they're version-controlled
// (Match these to your March numbers; edit as monthly targets shift)
// ============================================================
export const TARGETS = {
  ugc: {
    dailyLeads: 1250,
    aov: 8200,
    expectedCVR: 0.068,
  },
  ap: {
    dailyLeads: 0, // set if you have an AP daily target
    aov: 6500,
    expectedCVR: 0.0519,
  },
};
