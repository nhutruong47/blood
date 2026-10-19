import { useEffect, useState } from 'react';
import { CheckCircle, Clock, Users, XCircle, Loader2, UserCheck } from 'lucide-react';
import { customInstance } from '@/shared/api/axios-instance';
import { toast } from 'sonner';

interface QueueItem {
  id: number;
  donorName?: string;
  bloodGroup?: string;
  appointmentDate?: string;
  locationName?: string;
  status: string;
  medicalCenterName?: string;
}

export function DailyOperationsBoard() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkingInId, setCheckingInId] = useState<number | null>(null);

  const fetchQueue = () => {
    customInstance<{ data?: QueueItem[] }>({ url: '/api/donate/queue', method: 'GET' })
      .then((res: any) => {
        const list = res?.data || res || [];
        setQueue(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        setQueue([]);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const handleCheckIn = async (id: number) => {
    setCheckingInId(id);
    try {
      await customInstance({ url: `/api/donate/registrations/${id}/check-in`, method: 'POST' });
      toast.success('Donor checked in successfully');
      setQueue(prev => prev.map(item => item.id === id ? { ...item, status: 'CHECKED_IN' } : item));
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to check in donor');
    } finally {
      setCheckingInId(null);
    }
  };

  const total = queue.length;
  const checkedIn = queue.filter(q => q.status === 'CHECKED_IN').length;
  const approved = queue.filter(q => q.status === 'APPROVED' || q.status === 'COMPLETED').length;
  const deferred = queue.filter(q => q.status === 'DEFERRED').length;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Daily Operations Board</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total', count: total, icon: Users, color: 'text-blue-600' },
          { label: 'Checked In', count: checkedIn, icon: Clock, color: 'text-orange-600' },
          { label: 'Approved', count: approved, icon: CheckCircle, color: 'text-green-600' },
          { label: 'Deferred', count: deferred, icon: XCircle, color: 'text-red-600' },
        ].map(({ label, count, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-slate-500 mb-1">
              <Icon className={`w-4 h-4 ${color}`} /> <span className="text-sm">{label}</span>
            </div>
            <p className="text-2xl font-bold text-slate-900">{loading ? '--' : count}</p>
          </div>
        ))}
      </div>

      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden" aria-labelledby="donor-queue-heading">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <h2 id="donor-queue-heading" className="font-semibold text-slate-900">Today&apos;s Donor Queue</h2>
          <span className="text-xs text-slate-500">{total} appointment{total === 1 ? '' : 's'}</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
            Loading donor queue...
          </div>
        ) : queue.length === 0 ? (
          <div role="status" className="p-8 text-center text-slate-500">
            No donor appointments scheduled for today.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">ID</th>
                  <th className="px-6 py-3">Donor Name</th>
                  <th className="px-6 py-3">Blood Group</th>
                  <th className="px-6 py-3">Scheduled Time</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {queue.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium text-slate-900">#{item.id}</td>
                    <td className="px-6 py-4 font-medium">{item.donorName || 'Donor'}</td>
                    <td className="px-6 py-4">{item.bloodGroup?.replace('_', ' ') || '--'}</td>
                    <td className="px-6 py-4">
                      {item.appointmentDate ? new Date(item.appointmentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Today'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                        item.status === 'CHECKED_IN' ? 'bg-orange-100 text-orange-800' :
                        item.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                        item.status === 'DEFERRED' ? 'bg-red-100 text-red-800' :
                        'bg-slate-100 text-slate-800'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {item.status === 'SUBMITTED' || item.status === 'UNDER_REVIEW' ? (
                        <button
                          type="button"
                          onClick={() => handleCheckIn(item.id)}
                          disabled={checkingInId === item.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 transition-colors"
                        >
                          {checkingInId === item.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <UserCheck className="w-3 h-3" />}
                          Check In
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Processed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
