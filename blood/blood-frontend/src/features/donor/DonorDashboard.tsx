import { useEffect, useState } from 'react';
import { Calendar, Droplet, Award, Bell, Download, MapPin, Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useGetProfile } from '@/shared/api/generated/user-profile-controller/user-profile-controller';
import { customInstance } from '@/shared/api/axios-instance';

interface Appointment {
  id: number;
  donorName?: string;
  bloodGroup?: string;
  appointmentDate?: string;
  locationName?: string;
  status?: string;
  medicalCenterName?: string;
}

export function DonorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const profileQuery = useGetProfile();
  const profile = profileQuery.data?.data?.data;

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loadingApts, setLoadingApts] = useState(true);

  useEffect(() => {
    let active = true;
    customInstance<{ data?: Appointment[] }>({ url: '/api/donate/my-appointments', method: 'GET' })
      .then((res: any) => {
        if (!active) return;
        const list = res?.data || res || [];
        setAppointments(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!active) return;
        setAppointments([]);
      })
      .finally(() => {
        if (active) setLoadingApts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const bloodType = user?.bloodGroup?.replace('_', ' ') || '--';

  const handleDownloadCertificate = () => {
    toast.info('Certificate download will be available soon.');
  };

  const nextEligible = profile?.nextEligibleDate || 'Eligible now';
  const completedCount = appointments.filter(a => a.status === 'COMPLETED' || a.status === 'DONATED').length;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-red-50 border border-red-100 text-red-700 rounded-xl flex items-center justify-center text-xl font-semibold">
            {user?.firstName?.charAt(0) || 'D'}
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              {user?.firstName} {user?.lastName}
            </h1>
            <p className="text-sm text-slate-600 flex items-center gap-2 mt-1">
              <Droplet className="w-4 h-4 text-red-600" aria-hidden="true" />
              Blood Type: <span className="font-semibold text-slate-900">{bloodType}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          icon={<Droplet className="w-6 h-6" />}
          label="Total Donations"
          value={completedCount > 0 ? String(completedCount) : (profile?.lastDonationDate ? 'Recorded' : '--')}
          subtext="Donations count"
          color="red"
        />
        <StatCard
          icon={<Award className="w-6 h-6" />}
          label="Lives Saved"
          value={completedCount > 0 ? String(completedCount * 3) : '--'}
          subtext="Impact"
          color="yellow"
        />
        <StatCard
          icon={<Calendar className="w-6 h-6" />}
          label="Next Eligible"
          value={nextEligible}
          subtext="Eligibility status"
          color="blue"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Upcoming Appointments</h2>
            <button
              onClick={() => navigate('/donor/book')}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
            >
              Book Appointment
            </button>
          </div>
          {loadingApts ? (
            <p className="text-slate-500 text-center py-8">Loading appointments...</p>
          ) : appointments.length === 0 ? (
            <p className="text-slate-500 text-center py-8">No upcoming appointments.</p>
          ) : (
            <div className="space-y-3">
              {appointments.map(apt => (
                <div key={apt.id} className="p-4 border border-slate-100 rounded-xl bg-slate-50 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-red-500" />
                      {apt.locationName || apt.medicalCenterName || 'Donation Center'}
                    </p>
                    <p className="text-sm text-slate-500 flex items-center gap-1.5 mt-1">
                      <Clock className="w-3.5 h-3.5" />
                      {apt.appointmentDate ? new Date(apt.appointmentDate).toLocaleString() : 'Date pending'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-700">
                    {apt.status || 'SUBMITTED'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-semibold mb-4">Badges & Certificates</h2>
          <p className="text-slate-500 text-center py-4">No badges earned yet.</p>
          <button
            onClick={handleDownloadCertificate}
            className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
          >
            <Download className="w-4 h-4" />
            Download Latest Certificate
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-semibold mb-4">Notification Preferences</h2>
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-slate-600" />
            <div>
              <p className="font-medium">Emergency Matching Opt-in</p>
              <p className="text-sm text-slate-500">
                Manage your emergency matching preference in Settings.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
          >
            Manage in Settings
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-semibold mb-4">Donation History</h2>
        <p className="text-slate-500 text-center py-4">No donation history yet.</p>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  subtext,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  subtext: string;
  color: 'red' | 'yellow' | 'blue';
}) {
  const colorClasses = {
    red: 'bg-red-100 text-red-600',
    yellow: 'bg-yellow-100 text-yellow-600',
    blue: 'bg-blue-100 text-blue-600',
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <div className={`w-12 h-12 rounded-xl ${colorClasses[color]} flex items-center justify-center mb-4`}>
        {icon}
      </div>
      <p className="text-3xl font-bold text-slate-900">{value}</p>
      <p className="text-sm font-medium text-slate-700">{label}</p>
      <p className="text-xs text-slate-500 mt-1">{subtext}</p>
    </div>
  );
}
