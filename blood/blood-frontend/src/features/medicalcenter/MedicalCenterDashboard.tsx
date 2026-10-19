import { Users, Droplet, Activity, Calendar } from 'lucide-react';
import { useStock } from '@/shared/api/generated/inventory-controller/inventory-controller';

export function MedicalCenterDashboard() {
  const { data: stockResponse, isLoading, isError, refetch } = useStock();
  const stocks = stockResponse?.data?.data ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Medical Center Operations</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={<Users className="w-6 h-6" />}
          label="Today's Appointments"
          value="--"
          color="bg-blue-500"
        />
        <StatCard
          icon={<Droplet className="w-6 h-6" />}
          label="Blood Units Collected"
          value="--"
          color="bg-red-500"
        />
        <StatCard
          icon={<Activity className="w-6 h-6" />}
          label="Pending Lab Tests"
          value="--"
          color="bg-yellow-500"
        />
        <StatCard
          icon={<Calendar className="w-6 h-6" />}
          label="Upcoming Campaigns"
          value="--"
          color="bg-purple-500"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-semibold mb-4">Donor Check-in Queue</h2>
          <p className="text-slate-500 text-center py-8">No donors checked in yet.</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-semibold mb-4">Inventory Status</h2>
          {isLoading ? (
            <p className="text-slate-500 text-center py-8">Loading inventory...</p>
          ) : isError ? (
            <div className="text-center py-8 text-red-600">
              <p>Unable to load inventory.</p>
              <button onClick={() => refetch()} className="underline">Retry</button>
            </div>
          ) : stocks.length === 0 ? (
            <p className="text-slate-500 text-center py-8">No inventory data.</p>
          ) : (
            <ul className="space-y-2">
              {stocks.slice(0, 6).map((s: any, idx: number) => (
                <li
                  key={idx}
                  className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-sm"
                >
                  <span className="font-medium">
                    {s.bloodGroup?.replace('_', ' ')}
                  </span>
                  <span className="text-slate-600">{s.quantity} units</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <div className="flex items-center gap-4">
        <div
          className={`w-12 h-12 ${color} rounded-lg flex items-center justify-center text-white`}
        >
          {icon}
        </div>
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
        </div>
      </div>
    </div>
  );
}