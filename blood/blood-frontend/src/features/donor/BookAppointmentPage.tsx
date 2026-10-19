import { useState } from 'react';
import { MapPin, CheckCircle } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { usePublicLocations } from '@/shared/api/generated/donation-location-controller/donation-location-controller';
import { useCreateAppointment } from '@/shared/api/generated/donation-controller/donation-controller';
import { useAuth } from '@/contexts/AuthContext';

interface Schedule { id?: number; donationTime?: string; capacity?: number }
interface Location { id?: number; name?: string; address?: string; schedules?: Schedule[] }

export function BookAppointmentPage() {
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const { user } = useAuth();
  const { data: locationsResponse, isLoading: locationsLoading, isError: locationsError } = usePublicLocations();
  const booking = useCreateAppointment();
  const [step, setStep] = useState(1);
  const locations = ((locationsResponse?.data as any)?.data as Location[]) || [];
  const routeCenter = (routeLocation.state as { center?: Location } | null)?.center;
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(() => routeCenter ?? null);
  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const bloodType = user?.bloodGroup?.replace('_', ' ') || '';
  const center = locations.find(item => item.id === selectedLocation?.id) ?? selectedLocation;
  const schedules = center?.schedules ?? [];
  const selectedSchedule = schedules.find(item => String(item.id) === selectedScheduleId && item.donationTime && new Date(item.donationTime).getTime() > Date.now());
  const availableSchedules = schedules.filter(item => item.id != null && item.donationTime && new Date(item.donationTime).getTime() > Date.now());

  const handleSubmit = async () => {
    if (!bloodType || !center?.id || !selectedSchedule?.id || !selectedSchedule.donationTime) {
      toast.error('Select a donation center and an available appointment time.');
      return;
    }
    try {
      await booking.mutateAsync({ data: { scheduleId: selectedSchedule.id, donorNotes: `Blood group: ${bloodType}` } });
      toast.success('Appointment booked successfully.');
      navigate('/donor/dashboard');
    } catch {
      toast.error('Booking failed. Your selection is saved; please try again.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Book a Donation Appointment</h1>
      <div className="flex items-center gap-4">{[1, 2, 3].map(s => <div key={s} className="flex items-center gap-2"><div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${step >= s ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-500'}`}>{s}</div>{s < 3 && <div className={`w-12 h-0.5 ${step > s ? 'bg-red-600' : 'bg-slate-200'}`} />}</div>)}</div>
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        {step === 1 && <><h2 className="text-lg font-semibold mb-4">Step 1: Confirm Blood Type</h2><p className="mb-4">Your blood type from your authenticated profile: <strong>{bloodType || 'Not provided'}</strong></p>{!bloodType && <p role="alert">A blood type is required on your profile before booking.</p>}<button onClick={() => bloodType && setStep(2)} disabled={!bloodType} className="px-6 py-3 bg-red-600 text-white rounded-xl disabled:opacity-50">Next: Select Location</button></>}
        {step === 2 && <><h2 className="text-lg font-semibold mb-4">Step 2: Select Donation Center</h2><div className="space-y-3 max-h-80 overflow-y-auto">{locationsLoading ? <p role="status" className="text-slate-500 text-center py-8">Loading donation centers…</p> : locationsError ? <p role="alert" className="text-red-700 text-center py-8">Unable to load donation centers. Please try again.</p> : locations.length === 0 ? <p className="text-slate-500 text-center py-8">No donation centers available.</p> : locations.map(loc => <button key={loc.id} onClick={() => { setSelectedLocation(loc); setSelectedScheduleId(''); }} className={`w-full p-4 rounded-xl border-2 text-left ${center?.id === loc.id ? 'border-red-600 bg-red-50' : 'border-slate-200'}`}><div className="font-semibold">{loc.name}</div><div className="flex items-center gap-1 text-sm text-slate-500"><MapPin className="w-4 h-4" />{loc.address}</div></button>)}</div><div className="mt-6 flex justify-between"><button onClick={() => setStep(1)} className="px-6 py-3 border rounded-xl">Back</button><button onClick={() => setStep(3)} disabled={!center?.id} className="px-6 py-3 bg-red-600 text-white rounded-xl disabled:opacity-50">Next: Select Appointment</button></div></>}
        {step === 3 && <><h2 className="text-lg font-semibold mb-4">Step 3: Select Available Appointment</h2><label htmlFor="schedule" className="block text-sm font-medium mb-2">Date and time</label><select id="schedule" value={selectedScheduleId} onChange={event => setSelectedScheduleId(event.target.value)} className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"><option value="">Select an available slot</option>{availableSchedules.map(slot => <option key={slot.id} value={slot.id}>{new Date(slot.donationTime!).toLocaleString()}</option>)}</select>{availableSchedules.length === 0 && <p className="mt-2 text-slate-600">No appointment slots are currently published for this center.</p>}
          <div className="mt-6 p-4 bg-slate-50 rounded-xl"><h3 className="font-semibold mb-2">Appointment Summary</h3><p>Blood Type: {bloodType}</p><p>Location: {center?.name}</p><p>Date &amp; Time: {selectedSchedule?.donationTime ? new Date(selectedSchedule.donationTime).toLocaleString() : 'Not selected'}</p></div>
          {booking.isError && <p role="alert" className="mt-3 text-red-700">Booking failed. Your selection is saved; please try again.</p>}
          <div className="mt-6 flex justify-between"><button onClick={() => setStep(2)} className="px-6 py-3 border rounded-xl">Back</button><button onClick={handleSubmit} disabled={!selectedSchedule || booking.isPending || !bloodType} className="px-6 py-3 bg-red-600 text-white rounded-xl flex items-center gap-2 disabled:opacity-50"><CheckCircle className="w-5 h-5" />{booking.isPending ? 'Booking…' : 'Confirm Booking'}</button></div></>}
      </div>
    </div>
  );
}
