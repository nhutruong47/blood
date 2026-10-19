import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Droplet,
  Building2,
  Activity,
  Layers,
  Info,
  Loader2,
} from "lucide-react";
import { useStock } from "@/shared/api/generated/inventory-controller/inventory-controller";
import { useAll } from "@/shared/api/generated/organization-controller/organization-controller";

const BLOOD_TYPE_COLORS: Record<string, string> = {
  O_POSITIVE: "#ef4444",
  O_NEGATIVE: "#dc2626",
  A_POSITIVE: "#3b82f6",
  A_NEGATIVE: "#2563eb",
  B_POSITIVE: "#a855f7",
  B_NEGATIVE: "#9333ea",
  AB_POSITIVE: "#14b8a6",
  AB_NEGATIVE: "#0d9488",
};

export function AnalyticsDashboard() {
  const stockQuery = useStock();
  const orgsQuery = useAll();

  const stockRows = useMemo(() => {
    return stockQuery.data?.data?.data || [];
  }, [stockQuery.data]);

  const orgs = useMemo(() => {
    return orgsQuery.data?.data?.data || [];
  }, [orgsQuery.data]);

  // Aggregate available units and volume
  const availableStock = useMemo(() => {
    return stockRows.filter((r) => r.status === "AVAILABLE");
  }, [stockRows]);

  const totalUnits = useMemo(() => {
    return availableStock.reduce((acc, r) => acc + (r.quantity || 0), 0);
  }, [availableStock]);

  const totalVolume = useMemo(() => {
    return availableStock.reduce((acc, r) => acc + (r.totalVolumeMl || 0), 0);
  }, [availableStock]);

  const bloodGroupChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of availableStock) {
      const g = (r.bloodGroup || "").replace("_", " ");
      map.set(g, (map.get(g) || 0) + (r.quantity || 0));
    }
    return Array.from(map.entries()).map(([group, count]) => ({
      group,
      count,
      fill: BLOOD_TYPE_COLORS[group.replace(" ", "_")] || "#ef4444",
    }));
  }, [availableStock]);

  const componentCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of availableStock) {
      const c = (r.componentType || "WHOLE_BLOOD").replace("_", " ");
      map.set(c, (map.get(c) || 0) + (r.quantity || 0));
    }
    return Array.from(map.entries());
  }, [availableStock]);

  const loading = stockQuery.isLoading || orgsQuery.isLoading;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Analytics & Warehouse Metrics</h1>
        <p className="text-sm text-slate-500 mt-1">
          Operational warehouse metrics and inventory distribution
        </p>
      </div>

      {/* Info Banner */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-3 text-sm text-blue-900">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Live Operational Inventory Analytics</p>
          <p className="text-blue-800 mt-0.5">
            The metrics and distribution below reflect real-time blood stock across verified facilities.
            Historical longitudinal trend forecasting (12-month cohort retention and fulfillment velocities)
            requires the scheduled metrics pipeline (Phase 7).
          </p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <Droplet className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-sm font-medium text-slate-600">Available Units</p>
          </div>
          <p className="text-3xl font-bold text-slate-900">{loading ? "--" : totalUnits}</p>
          <p className="text-xs text-slate-500 mt-1">Ready for transfusion</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Activity className="w-5 h-5 text-purple-600" />
            </div>
            <p className="text-sm font-medium text-slate-600">Total Volume</p>
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {loading ? "--" : `${totalVolume} mL`}
          </p>
          <p className="text-xs text-slate-500 mt-1">Available in cold storage</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-sm font-medium text-slate-600">Organizations</p>
          </div>
          <p className="text-3xl font-bold text-slate-900">{loading ? "--" : orgs.length}</p>
          <p className="text-xs text-slate-500 mt-1">Hospitals & Centers</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <Layers className="w-5 h-5 text-orange-600" />
            </div>
            <p className="text-sm font-medium text-slate-600">Groups in Stock</p>
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {loading ? "--" : bloodGroupChartData.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Distinct ABO/Rh types</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Blood Group Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-1">Available Stock by Blood Group</h2>
          <p className="text-xs text-slate-500 mb-4">Units ready for allocation</p>
          {loading ? (
            <div className="h-64 flex items-center justify-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : bloodGroupChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-slate-400 text-sm">
              No inventory stock records available.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bloodGroupChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="group" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e2e8f0",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="#dc2626" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Component Types in Stock */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-1">Stock by Component Type</h2>
          <p className="text-xs text-slate-500 mb-4">Breakdown of blood products in stock</p>
          {loading ? (
            <div className="h-64 flex items-center justify-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : componentCounts.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-slate-400 text-sm">
              No component data recorded.
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              {componentCounts.map(([comp, count]) => (
                <div key={comp} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="font-medium text-slate-900">{comp}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-slate-900">{count}</span>
                    <span className="text-xs text-slate-500">unit{count === 1 ? "" : "s"}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
