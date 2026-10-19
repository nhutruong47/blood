import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { User, Droplet, Mail, Calendar, Bell, Phone, MapPin, ExternalLink, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useGetProfile, useUpdateProfile } from '@/shared/api/generated/user-profile-controller/user-profile-controller';

export function DonorProfilePage() {
  const { user } = useAuth();
  const profileQuery = useGetProfile();
  const updateMutation = useUpdateProfile();
  const [saving, setSaving] = useState(false);

  const profile = profileQuery.data?.data?.data;
  const emergencyOptIn = profile?.emergencyAlertOptIn ?? false;

  const handleToggleOptIn = async () => {
    setSaving(true);
    try {
      await updateMutation.mutateAsync({
        data: {
          emergencyAlertOptIn: !emergencyOptIn,
          phone: profile?.phone ?? undefined,
          birthDate: profile?.birthDate,
          gender: profile?.gender,
          address: profile?.address ?? undefined,
          latitude: profile?.latitude,
          longitude: profile?.longitude,
        },
      });
      await profileQuery.refetch();
      toast.success('Emergency matching preference updated.');
    } catch {
      toast.error('Could not update preference. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Profile</h1>
        <Link
          to="/settings"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
        >
          Edit Profile in Settings <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-6 mb-6">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
            <User className="w-10 h-10 text-red-600" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-bold">
              {user?.firstName} {user?.lastName}
            </h2>
            <p className="text-slate-500 flex items-center gap-1.5 text-sm">
              <Mail className="w-4 h-4 text-slate-400" /> {user?.email}
            </p>
            {profile?.phone && (
              <p className="text-slate-500 flex items-center gap-1.5 text-sm">
                <Phone className="w-4 h-4 text-slate-400" /> {profile.phone}
              </p>
            )}
            {profile?.address && (
              <p className="text-slate-500 flex items-center gap-1.5 text-sm">
                <MapPin className="w-4 h-4 text-slate-400" /> {profile.address}
              </p>
            )}
            <div className="flex items-center gap-1 mt-1">
              <Droplet className="w-4 h-4 text-red-500" />
              <span className="font-semibold text-red-600">
                {user?.bloodGroup?.replace('_', ' ') || 'Unspecified'}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="p-4 bg-slate-50 rounded-xl">
            <p className="text-3xl font-bold text-slate-900">
              {profile?.lastDonationDate ? 'Recorded' : '--'}
            </p>
            <p className="text-sm text-slate-500">Donation History</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl">
            <p className="text-3xl font-bold text-slate-900">
              {profile?.nextEligibleDate || 'Eligible'}
            </p>
            <p className="text-sm text-slate-500">Next Eligible Date</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Bell className="w-5 h-5 text-slate-600" />
          Notification Preferences
        </h3>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
            <div className="pr-4">
              <p className="font-medium text-slate-900">Emergency Matching Opt-in</p>
              <p className="text-sm text-slate-500 mt-0.5">
                Allow the system to match your blood profile for urgent hospital emergencies.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-label="Emergency matching opt-in"
              aria-checked={emergencyOptIn}
              disabled={saving || profileQuery.isLoading}
              onClick={handleToggleOptIn}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 ${
                emergencyOptIn ? 'bg-red-600' : 'bg-slate-300'
              } disabled:opacity-50`}
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin mx-auto text-white" />
              ) : (
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    emergencyOptIn ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              )}
            </button>
          </div>

          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-900">
            <p className="font-semibold">Delivery Channel Status</p>
            <p className="mt-1 text-amber-800">
              Email and SMS delivery are currently unavailable as external messaging gateways are not configured.
              Notifications will appear in your in-app inbox.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-slate-600" />
          Donation History
        </h3>
        <p className="text-slate-500 text-center py-4">No donation history recorded yet.</p>
      </div>
    </div>
  );
}
