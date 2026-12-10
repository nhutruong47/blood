import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Droplet,
  MapPin,
  Heart,
  AlertCircle,
  Shield,
  Users,
  Clock,
  CheckCircle,
  Mail,
  ArrowRight,
  Award,
  Menu,
  X,
} from "lucide-react";

const BLOOD_OVERVIEW = [
  { type: "O-", role: "Universal red cell donor", note: "Emergency trauma supply" },
  { type: "O+", role: "Highest hospital demand", note: "Compatible with all Rh+ types" },
  { type: "A+", role: "Second most common", note: "Whole blood & platelet supply" },
  { type: "AB+", role: "Universal plasma donor", note: "Critical care & burn units" },
];

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navigation */}
      <nav aria-label="Main navigation" className="bg-white/95 border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-600">
                <Droplet className="w-4 h-4 text-white" aria-hidden="true" />
              </span>
              <span className="font-semibold text-lg tracking-tight text-slate-900">Blood Connect</span>
            </Link>

            <div className="hidden md:flex items-center gap-7">
              <Link to="/centers" className="text-sm text-slate-600 hover:text-slate-900 transition-colors font-medium">
                Find Centers
              </Link>
              <Link to="/eligibility" className="text-sm text-slate-600 hover:text-slate-900 transition-colors font-medium">
                Check Eligibility
              </Link>
              <Link to="/blood-compatibility" className="text-sm text-slate-600 hover:text-slate-900 transition-colors font-medium">
                Blood Types
              </Link>
              <Link to="/login" className="text-sm text-slate-700 hover:text-slate-900 transition-colors font-medium">
                Sign In
              </Link>
              <Link
                to="/emergency"
                className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors font-medium"
              >
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                Emergency
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
            <Link
              to="/centers"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Find Centers
            </Link>
            <Link
              to="/eligibility"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Check Eligibility
            </Link>
            <Link
              to="/blood-compatibility"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Blood Types
            </Link>
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Sign In
            </Link>
            <div className="pt-2">
              <Link
                to="/emergency"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors font-medium"
              >
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                Emergency Request
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <h1 className="text-4xl lg:text-5xl font-semibold tracking-tight text-slate-900 leading-tight text-balance">
                Donate blood where hospitals need it most
              </h1>
              <p className="mt-5 text-lg text-slate-600 leading-relaxed max-w-2xl">
                Locate verified donation centers across Vietnam, confirm your eligibility in two minutes, and book an appointment directly with clinical teams.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/centers"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg font-medium text-base hover:bg-red-700 transition-colors"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  Find Donation Center
                </Link>
                <Link
                  to="/eligibility"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-slate-800 rounded-lg font-medium text-base border border-slate-300 hover:bg-slate-50 hover:border-slate-400 transition-colors"
                >
                  <Heart className="w-4 h-4 text-red-600" aria-hidden="true" />
                  Check Eligibility
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Free and confidential</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>30 to 45 minute visit</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Sterile, single-use equipment</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Clinical blood group reference</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Key donor groups for transfusion matching</p>
                  </div>
                  <Droplet className="w-5 h-5 text-red-600" aria-hidden="true" />
                </div>
                <div className="divide-y divide-slate-100">
                  {BLOOD_OVERVIEW.map((item) => (
                    <div key={item.type} className="px-6 py-3.5 flex items-center gap-4">
                      <span className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-red-50 text-red-700 font-semibold text-sm ring-1 ring-inset ring-red-200 shrink-0 tabular-nums">
                        {item.type}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900">{item.role}</p>
                        <p className="text-xs text-slate-500">{item.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200">
                  <Link
                    to="/blood-compatibility"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600 hover:text-red-700 transition-colors"
                  >
                    Open full compatibility matrix
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">Start with what you need</h2>
            <p className="mt-2 text-base text-slate-600">
              Tools for donors, patients, and hospital coordinators
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            <ActionCard
              icon={<MapPin className="w-5 h-5" aria-hidden="true" />}
              title="Find Centers"
              description="Locate verified donation centers near you and review operating hours"
              to="/centers"
            />
            <ActionCard
              icon={<Heart className="w-5 h-5" aria-hidden="true" />}
              title="Check Eligibility"
              description="Complete a two-minute screening questionnaire before booking"
              to="/eligibility"
            />
            <ActionCard
              icon={<AlertCircle className="w-5 h-5" aria-hidden="true" />}
              title="Emergency Request"
              description="Submit urgent blood requirements for hospital transfusion teams"
              to="/emergency"
            />
            <ActionCard
              icon={<Users className="w-5 h-5" aria-hidden="true" />}
              title="Blood Compatibility"
              description="Check ABO and Rh donor-recipient transfusion compatibility"
              to="/blood-compatibility"
            />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">How donation works</h2>
            <p className="mt-2 text-base text-slate-600">Four straightforward steps from screening to donation</p>
          </div>
          <div className="grid md:grid-cols-4 gap-8">
            <StepCard
              number={1}
              title="Check eligibility"
              description="Answer brief health screening questions to confirm you are ready to donate"
            />
            <StepCard
              number={2}
              title="Find a center"
              description="Browse nearby donation centers and check available schedules"
            />
            <StepCard
              number={3}
              title="Book your visit"
              description="Reserve a time slot that fits your day and receive confirmation"
            />
            <StepCard
              number={4}
              title="Complete donation"
              description="Arrive for a clinical check-in and donate in 30 to 45 minutes"
            />
          </div>
        </div>
      </section>

      {/* Blood Types Info */}
      <section className="py-16 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-white">Blood type compatibility</h2>
              <p className="mt-2 text-slate-300">Every blood group plays a specific role in hospital care</p>
            </div>
            <Link
              to="/blood-compatibility"
              className="inline-flex items-center gap-1.5 text-sm text-red-400 hover:text-red-300 font-medium transition-colors"
            >
              View full compatibility table
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { type: "O-", desc: "Universal red cell donor" },
              { type: "O+", desc: "Most frequently transfused" },
              { type: "A+", desc: "High red cell & platelet need" },
              { type: "B+", desc: "Essential regional supply" },
            ].map((blood) => (
              <div
                key={blood.type}
                className="bg-slate-800/80 border border-slate-700 rounded-xl p-6 flex items-center gap-4"
              >
                <div className="w-12 h-12 bg-red-600 rounded-lg flex items-center justify-center text-lg font-semibold text-white shrink-0 tabular-nums">
                  {blood.type}
                </div>
                <div className="text-sm font-medium text-slate-100">{blood.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clinical Standards */}
      <section className="py-16 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5 text-slate-700" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-1">Clinical safety standards</h3>
                <p className="text-sm text-slate-600">Sterile single-use collection kits and trained medical staff at every center.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-slate-700" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-1">Predictable visit time</h3>
                <p className="text-sm text-slate-600">Registration, screening, donation, and short recovery typically take 30 to 45 minutes.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center shrink-0">
                <Award className="w-5 h-5 text-slate-700" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 mb-1">Verified donation record</h3>
                <p className="text-sm text-slate-600">Track your completed appointments and next eligible donation date in your donor profile.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-red-700 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-2xl sm:text-3xl font-semibold text-white">Ready to schedule a donation?</h2>
          <p className="mt-3 text-base sm:text-lg text-red-100">
            Find a verified blood center near you or sign in to manage your appointments
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/centers"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white text-red-700 rounded-lg font-medium hover:bg-slate-50 transition-colors"
            >
              Find a Center Near You
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 bg-red-800 text-white rounded-lg font-medium border border-red-500/60 hover:bg-red-900 transition-colors"
            >
              Create Donor Account
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Droplet className="w-5 h-5 text-red-500" aria-hidden="true" />
                <span className="font-semibold text-base">Blood Connect</span>
              </div>
              <p className="text-sm text-slate-400">
                Connecting blood donors, medical centers, and hospital transfusion teams.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white mb-3">Quick Links</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to="/centers" className="hover:text-white transition-colors">Find Centers</Link></li>
                <li><Link to="/eligibility" className="hover:text-white transition-colors">Eligibility Check</Link></li>
                <li><Link to="/emergency" className="hover:text-white transition-colors">Emergency Request</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white mb-3">Resources</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to="/blood-compatibility" className="hover:text-white transition-colors">Blood Compatibility</Link></li>
                <li><Link to="/campaigns" className="hover:text-white transition-colors">Donation Campaigns</Link></li>
                <li><Link to="/login" className="hover:text-white transition-colors">Sign In</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white mb-3">Contact</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li className="flex items-center gap-2">
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>support@bloodconnect.vn</span>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-slate-800 text-center text-xs text-slate-400">
            <p>&copy; {new Date().getFullYear()} Blood Connect Platform</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ActionCard({
  icon,
  title,
  description,
  to,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="group block p-6 rounded-xl bg-white border border-slate-200 transition-[border-color,box-shadow] duration-150 hover:border-slate-300 hover:shadow-md"
    >
      <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-semibold text-base text-slate-900 mb-1.5 group-hover:text-red-700 transition-colors">
        {title}
      </h3>
      <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
    </Link>
  );
}

function StepCard({
  number,
  title,
  description,
}: {
  number: number;
  title: string;
  description: string;
}) {
  return (
    <div>
      <div className="w-9 h-9 bg-red-600 text-white rounded-lg flex items-center justify-center font-semibold text-sm mb-4 tabular-nums">
        {number}
      </div>
      <h3 className="font-semibold text-base text-slate-900 mb-1.5">{title}</h3>
      <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
    </div>
  );
}
