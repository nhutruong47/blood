import { CheckCircle, Clock, Users, XCircle } from 'lucide-react';

export function DailyOperationsBoard() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Daily Operations Board</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total', icon: Users },
          { label: 'Checked In', icon: Clock },
          { label: 'Approved', icon: CheckCircle },
          { label: 'Deferred', icon: XCircle },
        ].map(({ label, icon: Icon }) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-slate-500 mb-1">
              <Icon className="w-4 h-4" /> <span className="text-sm">{label}</span>
            </div>
            <p className="text-sm text-slate-500">Not available yet</p>
          </div>
        ))}
      </div>

      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden" aria-labelledby="donor-queue-heading">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h2 id="donor-queue-heading" className="font-semibold">Donor Queue</h2>
        </div>
        <div role="status" className="p-8 text-center text-slate-500">
          Donor queue is not available yet. No appointment queue or check-in workflow is provided for medical centers.
        </div>
      </section>
    </div>
  );
}
