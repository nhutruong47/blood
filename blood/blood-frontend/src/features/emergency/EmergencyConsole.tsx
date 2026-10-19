import { AlertTriangle, CheckCircle } from 'lucide-react';

export function EmergencyConsole() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <AlertTriangle className="w-6 h-6 text-red-600" />
        <h1 className="text-2xl font-bold">Emergency Console</h1>
      </div>
      <div role="status" className="bg-white rounded-xl border border-slate-200 p-12 text-center">
        <CheckCircle className="w-12 h-12 text-slate-400 mx-auto mb-4" />
        <p className="text-slate-700 font-medium">Emergency monitoring is unavailable.</p>
        <p className="text-slate-500 mt-2">No role-scoped incident feed or response actions are provided.</p>
      </div>
    </div>
  );
}
