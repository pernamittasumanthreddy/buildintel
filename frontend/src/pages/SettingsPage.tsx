import React, { useState } from 'react';
import { Button, Field, PageHeader, inputCls } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { api, getErrorMessage } from '@/services/api';

const AVATAR_SWATCHES = ['#202522', '#E97835', '#344B3C', '#5E625D', '#A94916', '#293C30'];

function scorePassword(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: 'bg-charcoal/10' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score, label: 'Weak', color: 'bg-red-500' };
  if (score === 2) return { score, label: 'Fair', color: 'bg-safety' };
  if (score === 3) return { score, label: 'Good', color: 'bg-forest-400' };
  return { score, label: 'Strong', color: 'bg-forest' };
}

export const SettingsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.phone || '',
    job_title: user?.job_title || '',
    avatar_color: user?.avatar_color || '#344B3C',
  });
  const [pw, setPw] = useState({ old_password: '', new_password: '', confirm_password: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const strength = scorePassword(pw.new_password);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(''); setErr('');
    try { await api.patch('/auth/me/', profile); await refreshUser(); setMsg('Profile updated successfully.'); }
    catch (error) { setErr(getErrorMessage(error)); }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(''); setErr('');
    if (pw.new_password !== pw.confirm_password) {
      setErr('New password and confirmation do not match.');
      return;
    }
    try {
      await api.post('/auth/change-password/', { old_password: pw.old_password, new_password: pw.new_password });
      setPw({ old_password: '', new_password: '', confirm_password: '' });
      setMsg('Password updated successfully.');
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account Preferences" title="Profile & Security Settings" subtitle="Update your profile information, avatar identity, and manage account authentication." />
      {msg && <div className="rounded-lg border border-forest-200 bg-forest-50 px-4 py-3 text-xs font-semibold text-forest-700">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{err}</div>}
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} className="space-y-4 rounded-xl border border-charcoal/10 bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-charcoal">Profile Details</h3>
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg text-sm font-bold text-white"
              style={{ backgroundColor: profile.avatar_color }}
            >
              {profile.first_name?.[0] || 'U'}{profile.last_name?.[0] || ''}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="First Name"><input className={inputCls} value={profile.first_name} onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} /></Field>
            <Field label="Last Name"><input className={inputCls} value={profile.last_name} onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} /></Field>
          </div>
          <Field label="Job Title"><input className={inputCls} value={profile.job_title} onChange={(e) => setProfile({ ...profile, job_title: e.target.value })} /></Field>
          <Field label="Phone"><input className={inputCls} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-charcoal-600">Avatar Accent Color</span>
            <div className="flex gap-2">
              {AVATAR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setProfile({ ...profile, avatar_color: hex })}
                  className={`h-7 w-7 rounded-md border-2 transition-transform hover:scale-110 ${profile.avatar_color === hex ? 'border-charcoal ring-2 ring-safety/50' : 'border-transparent'}`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                />
              ))}
            </div>
          </div>
          <Button type="submit" variant="primary">Save Profile</Button>
        </form>

        <form onSubmit={changePassword} className="space-y-4 rounded-xl border border-charcoal/10 bg-white p-6 shadow-card">
          <h3 className="font-display text-base font-bold text-charcoal">Change Password</h3>
          <Field label="Current Password"><input type="password" required className={inputCls} value={pw.old_password} onChange={(e) => setPw({ ...pw, old_password: e.target.value })} /></Field>
          <Field label="New Password (min 8 chars)">
            <input type="password" required minLength={8} className={inputCls} value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} />
            {pw.new_password && (
              <div className="mt-2">
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((step) => (
                    <span key={step} className={`h-1.5 flex-1 rounded-full ${strength.score >= step ? strength.color : 'bg-charcoal/10'}`} />
                  ))}
                </div>
                <span className="mt-1 block text-[11px] font-semibold text-charcoal-500">Strength: {strength.label}</span>
              </div>
            )}
          </Field>
          <Field label="Confirm New Password">
            <input type="password" required minLength={8} className={inputCls} value={pw.confirm_password} onChange={(e) => setPw({ ...pw, confirm_password: e.target.value })} />
          </Field>
          <Button type="submit" variant="accent">Update Password</Button>
        </form>
      </div>
    </div>
  );
};
