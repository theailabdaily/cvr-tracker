import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import ExpectedReceived from "../components/ExpectedReceived";
import DailyTrend from "../components/DailyTrend";
import TeamPerformance from "../components/TeamPerformance";
import FunnelStages from "../components/FunnelStages";
import MonthSelector from "../components/MonthSelector";
import { LogOut, RefreshCw } from "lucide-react";

export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [refreshKey, setRefreshKey] = useState(0);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  });

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  if (status === "loading" || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-lg font-bold text-gray-900">CVR Tracker</h1>
            <p className="text-xs text-gray-500">UGC NET / AP — Testbook</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <MonthSelector month={month} onChange={setMonth} />
            <button
              onClick={() => setRefreshKey((k) => k + 1)}
              className="text-sm text-gray-600 hover:text-gray-900 px-3 py-2 rounded-lg hover:bg-gray-100 flex items-center gap-1.5 font-medium"
              title="Refresh all sections"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="text-sm text-gray-600 hover:text-gray-900 px-3 py-2 rounded-lg hover:bg-gray-100 flex items-center gap-1.5"
              title={session.user?.email}
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <ExpectedReceived month={month} refreshKey={refreshKey} />
        <DailyTrend month={month} refreshKey={refreshKey} />
        <TeamPerformance month={month} refreshKey={refreshKey} />
        <FunnelStages month={month} refreshKey={refreshKey} />
      </main>

      <footer className="max-w-7xl mx-auto px-4 py-6 text-xs text-gray-400 text-center">
        Data via Redash · Cached up to 5 minutes · Click Refresh for live pull
      </footer>
    </div>
  );
}
