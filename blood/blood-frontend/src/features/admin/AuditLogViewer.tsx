import { FileSearch } from 'lucide-react';

/**
 * No role-authorized audit-log read endpoint is currently available to this frontend. Do not render
 * sample actor names, IP addresses or timestamps as though they were compliance records.
 */
export function AuditLogViewer() {
  return (
    <section className="space-y-6" aria-labelledby="audit-heading">
      <h1 id="audit-heading" className="text-2xl font-bold">Audit Logs</h1>
      <div
        role="status"
        className="bg-white rounded-xl border border-slate-200 p-8 text-center"
      >
        <FileSearch className="w-10 h-10 text-slate-400 mx-auto mb-3" aria-hidden="true" />
        <h2 className="font-semibold text-slate-800">Audit log data is not available</h2>
        <p className="text-sm text-slate-500 mt-2 max-w-xl mx-auto">
          This portal does not yet have a live, permission-checked audit log feed. No sample records
          are shown so they cannot be mistaken for real compliance events.
        </p>
      </div>
    </section>
  );
}
