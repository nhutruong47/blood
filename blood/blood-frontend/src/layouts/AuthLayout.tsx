import { Outlet, Link } from "react-router-dom";
import { Droplet } from "lucide-react";

/**
 * AuthLayout
 * Renders a calm, clinical authentication shell with a neutral canvas and a
 * focused card so donors, hospital staff, and administrators can sign in
 * without visual noise.
 */
export function AuthLayout() {
  return (
    <div className="min-h-screen w-full bg-slate-50 flex flex-col">
      <header className="flex items-center justify-between px-6 py-5 sm:px-10 border-b border-slate-200 bg-white">
        <Link to="/" className="flex items-center gap-2.5 text-slate-900" aria-label="Blood Connect home">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-red-600">
            <Droplet className="w-5 h-5 text-white" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Blood Connect</span>
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 font-medium transition-colors"
        >
          <span aria-hidden="true">&larr;</span> Back to home
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
            <div className="flex flex-col items-center mb-6">
              <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center">
                <Droplet className="w-6 h-6 text-red-600" aria-hidden="true" />
              </div>
              <h1 className="mt-4 text-xl font-semibold text-slate-900 text-center">
                Blood Connect
              </h1>
              <p className="mt-1 text-sm text-slate-500 text-center">
                Blood donation and clinical supply network
              </p>
            </div>
            <Outlet />
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-slate-500 py-5 px-6">
        &copy; {new Date().getFullYear()} Blood Connect Platform
      </footer>
    </div>
  );
}
