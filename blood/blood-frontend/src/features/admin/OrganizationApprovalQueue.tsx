import { useCallback, useEffect, useState } from 'react';
import { Building, CheckCircle, XCircle, Clock, MapPin, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { AXIOS_INSTANCE } from '@/shared/api/axios-instance';

/**
 * Admin approval queue for organizations awaiting verification.
 *
 * <p>This previously rendered a hardcoded MOCK_ORGS array and its Approve/Reject buttons only
 * mutated local React state: the queue emptied out on screen while nothing reached the server, so an
 * administrator would reasonably believe the organization had been approved. It now reads the real
 * pending queue and calls the verify/reject endpoints.
 *
 * <p>It uses {@link AXIOS_INSTANCE} rather than the generated orval hooks because the generated
 * client in this repo predates the reject endpoint; "npm run generate-api" regenerates every
 * controller with a different formatter and ORM shape, which is a separate migration.
 */

interface Organization {
  id: number;
  code?: string;
  name?: string;
  type?: string;
  status?: string;
  licenseNumber?: string;
  address?: string;
}

export function OrganizationApprovalQueue() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setIsLoading(true);
    setIsError(false);
    try {
      // The backend wraps payloads in ApiResponse { success, message, data }; a raw AXIOS_INSTANCE
      // call resolves to the AxiosResponse, so the array is at response.data.data.
      const response = await AXIOS_INSTANCE.get('/api/organizations', {
        params: { status: 'PENDING_VERIFICATION' },
      });
      setOrganizations(response.data?.data ?? []);
    } catch {
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const approve = async (id: number) => {
    setBusyId(id);
    try {
      await AXIOS_INSTANCE.post(`/api/organizations/${id}/verify`);
      toast.success('Organization approved');
      await load();
    } catch {
      toast.error('Could not approve this organization');
    } finally {
      setBusyId(null);
    }
  };

  const submitRejection = async (id: number) => {
    if (!reason.trim()) {
      toast.error('A reason is required so the organization knows what to correct');
      return;
    }
    setBusyId(id);
    try {
      await AXIOS_INSTANCE.post(`/api/organizations/${id}/reject`, { reason: reason.trim() });
      toast.success('Organization rejected');
      setRejectingId(null);
      setReason('');
      await load();
    } catch {
      toast.error('Could not reject this organization');
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-slate-500">
        <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Loading pending organizations...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-700">
        Could not load the approval queue. Please retry.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Organization Approval Queue</h1>

      {organizations.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <p className="text-slate-600 font-medium">All organizations have been reviewed!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {organizations.map((org) => (
            <div key={org.id} className="bg-white rounded-xl border border-slate-200 p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Building className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{org.name}</h3>
                    <div className="flex items-center gap-4 mt-1 text-sm text-slate-500">
                      <span>{org.code}</span>
                      <span className="px-2 py-0.5 bg-slate-100 rounded text-xs font-medium">
                        {org.type}
                      </span>
                      {org.licenseNumber && <span>License: {org.licenseNumber}</span>}
                    </div>
                    {org.address && (
                      <div className="flex items-center gap-1 mt-2 text-sm text-slate-500">
                        <MapPin className="w-4 h-4" /> {org.address}
                      </div>
                    )}
                    <div className="flex items-center gap-1 mt-1 text-sm text-slate-400">
                      <Clock className="w-4 h-4" /> Status: {org.status}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => void approve(org.id)}
                    disabled={busyId === org.id}
                    className="flex items-center gap-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:opacity-50"
                  >
                    <CheckCircle className="w-4 h-4" /> Approve
                  </button>
                  <button
                    onClick={() => {
                      setRejectingId(org.id);
                      setReason('');
                    }}
                    className="flex items-center gap-1 px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 font-medium"
                  >
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                </div>
              </div>

              {rejectingId === org.id && (
                <div className="mt-4 pt-4 border-t border-slate-200">
                  <label
                    htmlFor={`reject-reason-${org.id}`}
                    className="block text-sm font-medium text-slate-700 mb-2"
                  >
                    Reason for rejection
                  </label>
                  <textarea
                    id={`reject-reason-${org.id}`}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={2}
                    maxLength={500}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                    placeholder="Explain what the organization must correct before resubmitting"
                  />
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => void submitRejection(org.id)}
                      disabled={busyId === org.id}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium disabled:opacity-50"
                    >
                      Confirm rejection
                    </button>
                    <button
                      onClick={() => setRejectingId(null)}
                      className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
