import { RefreshCw, AlertCircle } from "lucide-react";

export default function SectionCard({
  title,
  subtitle,
  loading,
  error,
  onRefresh,
  lastFetched,
  children,
}) {
  return (
    <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-gray-900">{title}</h2>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {lastFetched && !loading && (
            <span className="text-xs text-gray-400 hidden sm:inline">
              {lastFetched.toLocaleTimeString("en-IN")}
            </span>
          )}
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={loading}
              className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-md disabled:opacity-50"
              title="Refresh this section"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
          )}
        </div>
      </div>

      <div className="p-5">
        {error ? (
          <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
            <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Error loading data</p>
              <p className="text-red-600 text-xs mt-1">{error}</p>
            </div>
          </div>
        ) : loading ? (
          <div className="text-sm text-gray-400 py-8 text-center">Loading…</div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}
