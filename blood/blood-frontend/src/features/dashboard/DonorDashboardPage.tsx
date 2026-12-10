import { Link } from "react-router-dom";
import {
  Droplet,
  MapPin,
  Calendar,
  Activity,
  TrendingUp,
  ChevronRight,
  AlertCircle,
  Bell,
  Settings,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Donor landing page.
 *
 * This previously rendered a hardcoded MOCK_USER to anyone who opened the page: a fully
 * fabricated profile (name, blood type, donation count, lives saved, impact score, badges,
 * appointment history, next-eligible date) plus invented blood-inventory levels. The profile now
 * comes from the authenticated session, and the sections with no backing API yet show an honest
 * empty state instead of presenting invented figures as the user's own.
 */
export function DonorDashboardPage() {
  const { user: sessionUser } = useAuth();

  const displayName =
    [sessionUser?.firstName, sessionUser?.lastName].filter(Boolean).join(" ") ||
    sessionUser?.email ||
    "Donor";
  const bloodType =
    sessionUser?.bloodGroup?.replace("_POSITIVE", "+").replace("_NEGATIVE", "−") ?? "—";

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-50 border border-red-100 text-red-700 rounded-xl flex items-center justify-center text-lg font-semibold">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="text-xl font-semibold text-slate-900">{displayName}</h1>
                <p className="text-sm text-slate-600 flex items-center gap-1.5 mt-0.5">
                  <Droplet className="w-4 h-4 text-red-600" aria-hidden="true" />
                  Blood Type: <span className="font-medium text-slate-900">{bloodType}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/notifications"
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" aria-hidden="true" />
              </Link>
              <Link
                to="/settings"
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                aria-label="Settings"
              >
                <Settings className="w-5 h-5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Quick Actions */}
            <section className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <Link
                  to="/eligibility"
                  className="flex items-center gap-4 p-4 bg-red-50 rounded-xl hover:bg-red-100 transition-colors"
                >
                  <div className="w-12 h-12 bg-red-600 rounded-xl flex items-center justify-center">
                    <Activity className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Check Eligibility</p>
                    <p className="text-sm text-slate-600">Quick health check</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 ml-auto" />
                </Link>
                <Link
                  to="/centers"
                  className="flex items-center gap-4 p-4 bg-blue-50 rounded-xl hover:bg-blue-100 transition-colors"
                >
                  <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Find Centers</p>
                    <p className="text-sm text-slate-600">Nearby locations</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 ml-auto" />
                </Link>
                <Link
                  to="/donor/book"
                  className="flex items-center gap-4 p-4 bg-green-50 rounded-xl hover:bg-green-100 transition-colors"
                >
                  <div className="w-12 h-12 bg-green-600 rounded-xl flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Book Appointment</p>
                    <p className="text-sm text-slate-600">Schedule donation</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 ml-auto" />
                </Link>
                <Link
                  to="/donor/profile"
                  className="flex items-center gap-4 p-4 bg-purple-50 rounded-xl hover:bg-purple-100 transition-colors"
                >
                  <div className="w-12 h-12 bg-purple-600 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Your Profile</p>
                    <p className="text-sm text-slate-600">Health details</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 ml-auto" />
                </Link>
              </div>
            </section>

            {/* Donation activity / appointments */}
            <section className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Your Donation Activity</h2>
              <div className="text-center py-8 bg-slate-50 rounded-xl">
                <Droplet className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600 mb-2">
                  Donation history and appointments are not available yet.
                </p>
                <p className="text-sm text-slate-500">
                  Your past donations and upcoming appointments will appear here once enabled.
                </p>
              </div>
            </section>

            {/* Blood inventory */}
            <section className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Blood Inventory Status</h2>
              <div className="text-center py-8 bg-slate-50 rounded-xl">
                <Activity className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600 mb-2">Live inventory levels are not available yet.</p>
                <p className="text-sm text-slate-500">
                  Current supply levels will be shown here once inventory reporting is enabled.
                </p>
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Eligibility */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h3 className="font-bold text-slate-900 mb-3">Eligibility</h3>
              <p className="text-sm text-slate-600 mb-4">
                Run the eligibility check to find out when you can donate next.
              </p>
              <Link
                to="/eligibility"
                className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <Activity className="w-4 h-4" />
                Check Eligibility
              </Link>
            </div>

            {/* Emergency CTA */}
            <div className="bg-white rounded-xl border border-red-200 p-6">
              <div className="flex items-center gap-2 mb-2 text-red-700">
                <AlertCircle className="w-5 h-5" aria-hidden="true" />
                <h3 className="font-semibold">Emergency Requests</h3>
              </div>
              <p className="text-sm text-slate-600 mb-4">
                Hospitals raise urgent blood requests. See what is currently needed near you.
              </p>
              <Link
                to="/emergency"
                className="block w-full text-center px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
              >
                View Emergencies
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
