import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import { getCachedResults, refreshAndFetch } from "../../../lib/redash";

// In-memory cache. Resets on cold-start, fine for low-traffic internal use.
// For higher traffic, swap to Vercel KV or Upstash Redis.
const cache = new Map();
const TTL_MS = 5 * 60 * 1000; // 5 minutes

function cacheKey(queryId, params) {
  return `${queryId}|${JSON.stringify(params || {})}`;
}

export default async function handler(req, res) {
  // Auth gate — no anonymous access
  const session = await getServerSession(req, res, authOptions);
  if (!session) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  const { queryId } = req.query;
  const {
    parameterized = "false",
    p_start_date,
    p_end_date,
    refresh = "false",
  } = req.query;

  if (!queryId || queryId === "0") {
    return res.status(400).json({
      error:
        "Query ID not configured. Edit lib/queries.config.js with the correct Redash query IDs.",
    });
  }

  const params =
    parameterized === "true" && p_start_date && p_end_date
      ? { p_start_date, p_end_date }
      : null;

  const key = cacheKey(queryId, params);

  // Cache hit (unless explicit refresh)
  if (refresh !== "true") {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.t < TTL_MS) {
      return res.status(200).json({ ...hit.data, cached: true });
    }
  }

  try {
    const data = params
      ? await refreshAndFetch(queryId, params)
      : await getCachedResults(queryId);

    cache.set(key, { data, t: Date.now() });
    return res.status(200).json({ ...data, cached: false });
  } catch (e) {
    console.error("Redash proxy error:", e);
    return res.status(500).json({ error: e.message });
  }
}
