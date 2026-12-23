import React, { useState } from 'react';
import { Button, Field, PageHeader, inputCls } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { api, getErrorMessage } from '@/services/api';

export const SettingsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState({ first_name: user?.first_name || '', last_name: user?.last_name || '', phone: user?.phone || '', job_title: user?.job_title || '' });
  const [pw, setPw] = useState({ old_password: '', new_password: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(''); setErr('');
    try { await api.patch('/auth/me/', profile); await refreshUser(); setMsg('Profile updated successfully.'); }
    catch (error) { setErr(getErrorMessage(error)); }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(''); setErr('');
    try { await api.post('/auth/change-password/', pw); setPw({ old_password: '', new_password: '' }); setMsg('Password updated successfully.'); }
    catch (error) { setErr(getErrorMessage(error)); }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account Preferences" title="Profile & Security Settings" subtitle="Update your profile information and manage account authentication." />
      {msg && <div className="rounded-lg border border-forest-200 bg-forest-50 px-4 py-3 text-xs font-semibold text-forest-700">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{err}</div>}
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} className="space-y-4 rounded-xl border border-charcoal/10 bg-white p-6 shadow-card">
          <h3 className="font-display text-base font-bold text-charcoal">Profile Details</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="First Name"><input className={inputCls} value={profile.first_name} onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} /></Field>
            <Field label="Last Name"><input className={inputCls} value={profile.last_name} onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} /></Field>
          </div>
          <Field label="Job Title"><input className={inputCls} value={profile.job_title} onChange={(e) => setProfile({ ...profile, job_title: e.target.value })} /></Field>
          <Field label="Phone"><input className={inputCls} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
          <Button type="submit" variant="primary">Save Profile</Button>
        </form>

        <form onSubmit={changePassword} className="space-y-4 rounded-xl border border-charcoal/10 bg-white p-6 shadow-card">
          <h3 className="font-display text-base font-bold text-charcoal">Change Password</h3>
          <Field label="Current Password"><input type="password" required className={inputCls} value={pw.old_password} onChange={(e) => setPw({ ...pw, old_password: e.target.value })} /></Field>
          <Field label="New Password (min 8 chars)"><input type="password" required minLength={8} className={inputCls} value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} /></Field>
          <Button type="submit" variant="accent">Update Password</Button>
        </form>
      </div>
    </div>
  );
};
