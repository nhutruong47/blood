import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bell, Building2, Loader2, Phone, Save, Shield, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useGetProfile, useUpdateProfile } from "@/shared/api/generated/user-profile-controller/user-profile-controller";

type TabKey = "profile" | "notifications" | "security";
const TAB_DEFS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "profile", label: "Profile", icon: UserIcon },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "security", label: "Security", icon: Shield },
];
const profileSchema = z.object({ phone: z.string().max(30, "Phone number is too long").optional(), address: z.string().max(500, "Address is too long").optional() });
type ProfileFormValues = z.infer<typeof profileSchema>;

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("profile");
  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      <header><h1 className="text-2xl font-bold text-slate-900">Settings</h1><p className="mt-1 text-sm text-slate-500">Manage your personal information, notification preferences, and security.</p></header>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50"><nav className="flex overflow-x-auto" role="tablist" aria-label="Settings sections">
          {TAB_DEFS.map(({ key, label, icon: Icon }) => { const active = key === activeTab; return <button key={key} type="button" role="tab" aria-selected={active} aria-controls={`tab-panel-${key}`} onClick={() => setActiveTab(key)} className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 whitespace-nowrap focus:ring-2 focus:ring-inset focus:ring-red-500 ${active ? "border-red-600 text-red-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}><Icon className="w-4 h-4" aria-hidden="true" />{label}</button>; })}
        </nav></div>
        <div className="p-6 sm:p-8">
          {activeTab === "profile" && <div id="tab-panel-profile" role="tabpanel"><ProfileTab /></div>}
          {activeTab === "notifications" && <div id="tab-panel-notifications" role="tabpanel"><NotificationsTab /></div>}
          {activeTab === "security" && <div id="tab-panel-security" role="tabpanel"><SecurityTab /></div>}
        </div>
      </div>
    </div>
  );
}

function ProfileTab() {
  const { user } = useAuth();
  const profileQuery = useGetProfile();
  const updateMutation = useUpdateProfile();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting, isDirty } } = useForm<ProfileFormValues>({ resolver: zodResolver(profileSchema), defaultValues: { phone: "", address: "" } });
  const profile = profileQuery.data?.data?.data;
  useEffect(() => { if (profile) reset({ phone: profile.phone ?? "", address: profile.address ?? "" }); }, [profile, reset]);
  const onSubmit = async (data: ProfileFormValues) => {
    try {
      await updateMutation.mutateAsync({ data: { phone: data.phone || undefined, address: data.address || undefined, birthDate: profile?.birthDate, gender: profile?.gender, latitude: profile?.latitude, longitude: profile?.longitude, emergencyAlertOptIn: profile?.emergencyAlertOptIn } });
      toast.success("Profile contact details saved.");
      reset(data);
    } catch { toast.error("Could not save profile changes. Your edits are still here; please retry."); }
  };
  if (profileQuery.isLoading) return <p role="status">Loading profile…</p>;
  if (profileQuery.isError) return <p role="alert" className="text-red-700">Could not load profile details. Please retry.</p>;
  return <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
    <p className="text-sm text-slate-600">Signed in as <strong>{user?.firstName} {user?.lastName}</strong> ({user?.email}). Name changes are not available here.</p>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <FieldRow id="phone" label="Phone" error={errors.phone?.message} icon={<Phone className="w-4 h-4 text-slate-400" />}><input id="phone" type="tel" {...register("phone")} className={`${inputClass} pl-10`} /></FieldRow>
      <FieldRow id="address" label="Address" error={errors.address?.message} icon={<Building2 className="w-4 h-4 text-slate-400" />}><textarea id="address" rows={2} {...register("address")} className={`${inputClass} pl-10 resize-none`} /></FieldRow>
    </div>
    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100"><button type="button" onClick={() => reset()} disabled={!isDirty || isSubmitting} className="px-4 py-2 text-sm border border-slate-300 rounded-xl disabled:opacity-50">Cancel</button><button type="submit" disabled={!isDirty || isSubmitting} className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-xl disabled:opacity-50">{isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Saving…</> : <><Save className="w-4 h-4" aria-hidden="true" /> Save changes</>}</button></div>
  </form>;
}

function NotificationsTab() {
  const profileQuery = useGetProfile();
  const updateMutation = useUpdateProfile();
  const [saving, setSaving] = useState(false);
  const enabled = profileQuery.data?.data?.data?.emergencyAlertOptIn ?? false;
  const updateOptIn = async (value: boolean) => {
    setSaving(true);
    try { const profile = profileQuery.data?.data?.data;
      await updateMutation.mutateAsync({ data: { phone: profile?.phone ?? undefined, birthDate: profile?.birthDate, gender: profile?.gender, address: profile?.address ?? undefined, latitude: profile?.latitude, longitude: profile?.longitude, emergencyAlertOptIn: value } }); await profileQuery.refetch(); toast.success("Emergency matching preference saved."); }
    catch { toast.error("Could not save this preference. Please retry."); }
    finally { setSaving(false); }
  };
  if (profileQuery.isLoading) return <p role="status">Loading notification preferences…</p>;
  if (profileQuery.isError) return <p role="alert" className="text-red-700">Could not load notification preferences.</p>;
  return <section className="space-y-5">
    <div><h2 className="font-semibold">Emergency matching opt-in</h2><p className="text-sm text-slate-600 mt-1">This preference is stored in your profile. Notification delivery is not currently available; opting in does not mean an SMS or email will be sent.</p></div>
    <label className="flex items-center gap-3"><input type="checkbox" checked={enabled} disabled={saving} onChange={event => void updateOptIn(event.target.checked)} /><span>Allow emergency matching to consider my profile</span></label>
    <p className="text-sm text-slate-500">Email, SMS, push, newsletter, and donation-reminder delivery preferences are unavailable because those delivery channels are not implemented.</p>
  </section>;
}

function SecurityTab() {
  return <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-900"><h2 className="font-semibold">Password changes are unavailable</h2><p className="mt-2 text-sm">This application does not yet provide an authenticated password-change endpoint or a working password-reset delivery flow. No password changes can be made here.</p></div>;
}

const inputClass = "w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none";
function FieldRow({ id, label, error, icon, children }: { id: string; label: string; error?: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return <div className="space-y-1.5"><label htmlFor={id} className="block text-sm font-medium text-slate-700">{label}</label><div className="relative">{icon && <span className="absolute left-3 top-3.5" aria-hidden="true">{icon}</span>}{children}</div>{error && <p className="text-sm text-red-600" role="alert">{error}</p>}</div>;
}
