import { useEffect, useState } from 'react';
import { Users, Building, Droplet, AlertTriangle } from 'lucide-react';
import { useMe } from '@/shared/api/generated/auth-controller/auth-controller';
import { AXIOS_INSTANCE } from '@/shared/api/axios-instance';
import { Link } from 'react-router-dom';

export function AdminDashboard() {
  const { data } = useMe();
  const user = (data?.data as any)?.data;

  // Counts start as null so the UI shows "not loaded" rather than a fabricated "--" that looks like
  // real data once populated. Only the pending-organization count has a cheap existing endpoint.
  const [pendingOrganizations, setPendingOrganizations] = useState<number | null>(null);

  useEffect(() => {
    AXIOS_INSTANCE.get('/api/organizations', { params: { status: 'PENDING_VERIFICATION' } })
      .then((response) => setPendingOrganizations((response.data?.data ?? []).length))
      .catch(() => setPendingOrganizations(null));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <span className="text-sm text-slate-500">
          Welcome, {user?.firstName} {user?.lastName}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={<Users className="w-6 h-6" />}
          label="Total Users"
          value="--"
          color="bg-blue-500"
        />
        <StatCard
          icon={<Building className="w-6 h-6" />}
          label="Organizations"
          value="--"
          color="bg-purple-500"
        />
        <StatCard
          icon={<Droplet className="w-6 h-6" />}
          label="Blood Units"
          value="--"
          color="bg-red-500"
        />
        <StatCard
          icon={<AlertTriangle className="w-6 h-6" />}
          label="Pending Organizations"
          value={pendingOrganizations === null ? '--' : String(pendingOrganizations)}
          color="bg-orange-500"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Organization Approval Queue</h2>
          <Link
            to="/admin/organizations"
            className="text-sm font-medium text-red-600 hover:text-red-700"
          >
            Review queue
          </Link>
        </div>
        <p className="text-slate-500">
          {pendingOrganizations === null
            ? 'Could not load the approval queue.'
            : pendingOrganizations === 0
            ? 'No pending organizations to review.'
            : `${pendingOrganizations} organization(s) awaiting verification.`}
        </p>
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