// Redash REST API client. Server-side only.
// Docs: https://redash.io/help/user-guide/integrations-and-api/api

const BASE = process.env.REDASH_BASE_URL?.replace(/\/$/, "");
const KEY = process.env.REDASH_API_KEY;

function assertConfigured() {
  if (!BASE || !KEY) {
    throw new Error(
      "Redash not configured. Set REDASH_BASE_URL and REDASH_API_KEY in env."
    );
  }
}

/**
 * Fetch the LAST CACHED results of a query. Instant.
 * Use for non-parameterized queries or when you don't need fresh data.
 */
export async function getCachedResults(queryId) {
  assertConfigured();
  const url = `${BASE}/api/queries/${queryId}/results.json?api_key=${KEY}`;
  const r = await fetch(url);
  if (!r.ok) {
    throw new Error(`Redash GET query ${queryId} failed: ${r.status} ${r.statusText}`);
  }
  const data = await r.json();
  return {
    rows: data?.query_result?.data?.rows || [],
    columns: data?.query_result?.data?.columns || [],
    retrievedAt: data?.query_result?.retrieved_at,
  };
}

/**
 * Trigger a fresh run of a parameterized query and poll until it completes.
 * Returns rows + columns when done.
 */
export async function refreshAndFetch(queryId, params = {}, maxWaitMs = 45000) {
  assertConfigured();

  // POST /api/queries/<id>/results triggers execution with given parameters.
  // max_age=0 forces a fresh run (ignore cache).
  const startUrl = `${BASE}/api/queries/${queryId}/results?api_key=${KEY}`;
  const startRes = await fetch(startUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ parameters: params, max_age: 0 }),
  });

  if (!startRes.ok) {
    throw new Error(
      `Redash POST query ${queryId} failed: ${startRes.status} ${startRes.statusText}`
    );
  }
  const startData = await startRes.json();

  // Sometimes Redash returns the result synchronously (cached + matching params)
  if (startData.query_result) {
    return {
      rows: startData.query_result.data.rows,
      columns: startData.query_result.data.columns,
      retrievedAt: startData.query_result.retrieved_at,
    };
  }

  // Otherwise, we got a job — poll it
  const jobId = startData.job?.id;
  if (!jobId) throw new Error("Redash returned no job ID");

  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const jobRes = await fetch(`${BASE}/api/jobs/${jobId}?api_key=${KEY}`);
    const jobData = await jobRes.json();
    const status = jobData.job?.status;

    // Status codes: 1=PENDING, 2=STARTED, 3=SUCCESS, 4=FAILURE, 5=CANCELLED
    if (status === 3) {
      const resultId = jobData.job.query_result_id;
      const resRes = await fetch(`${BASE}/api/query_results/${resultId}?api_key=${KEY}`);
      const resData = await resRes.json();
      return {
        rows: resData.query_result?.data?.rows || [],
        columns: resData.query_result?.data?.columns || [],
        retrievedAt: resData.query_result?.retrieved_at,
      };
    }
    if (status === 4 || status === 5) {
      throw new Error(`Redash job ${jobId} failed: ${jobData.job?.error || "unknown"}`);
    }
  }

  throw new Error(`Redash job ${jobId} timed out after ${maxWaitMs}ms`);
}
