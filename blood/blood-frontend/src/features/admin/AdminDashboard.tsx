import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Building, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMe } from '@/shared/api/generated/auth-controller/auth-controller';
import { AXIOS_INSTANCE } from '@/shared/api/axios-instance';

type PendingState = 'loading' | 'loaded' | 'error';

export function AdminDashboard() {
  const { data } = useMe();
  // useMe is generated through customInstance, which unwraps AxiosResponse to ApiResponse.
  const user = (data?.data as any)?.data;
  const [pendingOrganizations, setPendingOrganizations] = useState(0);
  const [state, setState] = useState<PendingState>('loading');

  const loadPendingOrganizations = useCallback(async () => {
    setState('loading');
    try {
      // This is a raw Axios instance, so the ApiResponse payload is response.data.data.
      const response = await AXIOS_INSTANCE.get('/api/organizations', {
        params: { status: 'PENDING_VERIFICATION' },
      });
      setPendingOrganizations((response.data?.data ?? []).length);
      setState('loaded');
    } catch {
      setState('error');
    }
  }, []);

  useEffect(() => {
    void loadPendingOrganizations();
  }, [loadPendingOrganizations]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <span className="text-sm text-slate-500">
          Welcome, {user?.firstName} {user?.lastName}
        </span>
      </div>

      <section aria-label="Available admin metrics" className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex items-center gap-4">
          <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center text-white shrink-0">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm text-slate-500">Pending Organizations</p>
            {state === 'loading' ? (
              <p role="status" className="text-sm font-medium text-slate-600 flex items-center gap-2 mt-1">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Loading count…
              </p>
            ) : state === 'error' ? (
              <p className="text-sm font-medium text-red-700 mt-1">Count unavailable</p>
            ) : (
              <p className="text-2xl font-bold">{pendingOrganizations}</p>
            )}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center text-white shrink-0">
            <Building className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm text-slate-500">Other analytics</p>
            <p className="text-sm font-medium text-slate-600 mt-1">Not available yet</p>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-xl border border-slate-200 p-6" aria-labelledby="approval-heading">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 id="approval-heading" className="text-lg font-semibold">Organization Approval Queue</h2>
          <Link
            to="/admin/organizations"
            className="text-sm font-medium text-red-600 hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Review queue
          </Link>
        </div>

        {state === 'loading' && (
          <p role="status" className="text-slate-600">Loading pending organizations…</p>
        )}
        {state === 'error' && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 text-red-700">
            <p>Could not load the approval queue.</p>
            <button
              type="button"
              onClick={() => void loadPendingOrganizations()}
              className="px-3 py-2 rounded-lg border border-red-300 hover:bg-red-50 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Retry
            </button>
          </div>
        )}
        {state === 'loaded' && pendingOrganizations === 0 && (
          <p className="text-slate-600">No pending organizations to review.</p>
        )}
        {state === 'loaded' && pendingOrganizations > 0 && (
          <p className="text-slate-600">
            {pendingOrganizations} organization{pendingOrganizations === 1 ? '' : 's'} awaiting verification.
          </p>
        )}
      </section>
    </div>
  );
}
