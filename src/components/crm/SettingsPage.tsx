'use client';

import { useState, useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import {
  User, Mail, Phone, Shield, Calendar, Plus, Pencil, Trash2,
  Key, Save, CheckCircle2, AlertCircle, Users, Lock, Copy, Check,
} from 'lucide-react';
import type { User as UserType, UserRole } from '@/lib/types';
import { getInitials, getAvatarColor, isAdminRole } from '@/lib/types';
import { formatDate } from '@/lib/datetime';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LocationMasterSection } from '@/components/crm/LocationMasterSection';

export function SettingsPage() {
  const { user } = useAppStore();
  const [users, setUsers] = useState<UserType[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState('');
  const isAdmin = isAdminRole(user?.role);

  /** Loads all CRM users for the admin User Management table. */
  const loadUsers = async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    setUsersError('');
    try {
      const res = await fetch('/api/users');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUsers([]);
        setUsersError((data as { error?: string }).error || `Failed to load users (${res.status})`);
        return;
      }
      setUsers((data as { users?: UserType[] }).users || []);
    } catch {
      setUsers([]);
      setUsersError('Failed to load users');
    } finally {
      setLoadingUsers(false);
    }
  };
  // End loadUsers

  useEffect(() => {
    void loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.role]);

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-foreground">Settings</h1>

      {/* Profile Section */}
      <ProfileSection user={user} />

      {/* Change Password */}
      <ChangePasswordSection user={user} />

      {/* Admin: Location Master */}
      {isAdmin && <LocationMasterSection />}

      {/* Admin: User Management */}
      {isAdmin && (
        <UserManagement
          users={users}
          loading={loadingUsers}
          error={usersError}
          onRefresh={() => { void loadUsers(); }}
        />
      )}

      {!isAdmin && (
        <div className="glass-card rounded-2xl p-6 text-sm text-muted-foreground">
          User Management is available to admins only. Signed-up agents appear there after an admin refreshes Settings.
        </div>
      )}
    </div>
  );
}

/* Profile */
function ProfileSection({ user }: { user: any }) {
  const login = useAppStore((s) => s.login);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const startEdit = () => {
    setForm({ name: user.name, email: user.email, phone: user.phone || '' });
    setEditing(true);
    setMsg(null);
  };

  const handleSave = async () => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update-profile', name: form.name, phone: form.phone }),
      });
      const data = await res.json();
      if (data.error) { setMsg({ type: 'error', text: data.error }); return; }
      if (data.user) login(data.user);
      setMsg({ type: 'success', text: 'Profile updated successfully' });
      setEditing(false);
    } catch {
      setMsg({ type: 'error', text: 'Failed to update profile' });
    }
  };

  return (
    <div className="glass-card rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-base font-bold text-foreground">Profile</h2>
        {!editing && (
          <button onClick={startEdit} className="flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors">
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
        )}
      </div>

      <div className="flex items-center gap-4 mb-6">
        <div className={cn('w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold text-white shadow-lg', getAvatarColor(user?.name || 'U'))}>
          {getInitials(user?.name || 'U')}
        </div>
        <div>
          <h3 className="text-lg font-bold text-foreground">{user?.name}</h3>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className={cn(
              'text-[10px] px-2 py-0.5 rounded-full border font-medium',
              user?.role && isAdminRole(user.role) ? 'bg-violet-500/15 text-violet-400 border-violet-500/30' : 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30'
            )}>
              {user?.role}
            </span>
            {user?.createdAt && (
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Joined {formatDate(user.createdAt, { month: 'short', year: 'numeric' })}
              </span>
            )}
          </div>
        </div>
      </div>

      {msg && (
        <div className={cn(
          'flex items-center gap-2 p-3 rounded-xl text-sm mb-4',
          msg.type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
        )}>
          {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {msg.text}
        </div>
      )}

      {editing ? (
        <div className="space-y-4">
          <div>
            <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Full Name</Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-cyan-500/50 transition-colors" />
            </div>
          </div>
          <div>
            <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-cyan-500/50 transition-colors" />
            </div>
          </div>
          <div>
            <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Phone</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-cyan-500/50 transition-colors"
                placeholder="Phone" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setEditing(false)} className="px-4 py-2.5 rounded-xl text-sm font-medium text-foreground/80 bg-muted border border-border hover:bg-accent transition-colors">Cancel</button>
            <button onClick={handleSave} className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white gradient-primary shadow-lg shadow-cyan-900/30">
              <Save className="w-4 h-4" /> Save
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-3 rounded-xl bg-muted border border-border">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Name</p>
            <p className="text-sm text-foreground">{user?.name}</p>
          </div>
          <div className="p-3 rounded-xl bg-muted border border-border">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Email</p>
            <p className="text-sm text-foreground">{user?.email}</p>
          </div>
          <div className="p-3 rounded-xl bg-muted border border-border">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Phone</p>
            <p className="text-sm text-foreground">{user?.phone || 'Not set'}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* Change Password */
function ChangePasswordSection({ user }: { user: any }) {
  const [form, setForm] = useState({ current: '', newPw: '', confirm: '' });
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange = async () => {
    if (form.newPw.length < 6) { setMsg({ type: 'error', text: 'New password must be at least 6 characters' }); return; }
    if (form.newPw !== form.confirm) { setMsg({ type: 'error', text: 'Passwords do not match' }); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'change-password', currentPassword: form.current, newPassword: form.newPw }),
      });
      const data = await res.json();
      if (data.error) { setMsg({ type: 'error', text: data.error }); return; }
      setMsg({ type: 'success', text: 'Password changed successfully' });
      setForm({ current: '', newPw: '', confirm: '' });
    } catch {
      setMsg({ type: 'error', text: 'Failed to change password' });
    } finally { setLoading(false); }
  };

  return (
    <div className="glass-card rounded-2xl p-6">
      <div className="flex items-center gap-2 mb-6">
        <Key className="w-4 h-4 text-cyan-400" />
        <h2 className="text-base font-bold text-foreground">Change Password</h2>
      </div>

      {msg && (
        <div className={cn(
          'flex items-center gap-2 p-3 rounded-xl text-sm mb-4',
          msg.type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
        )}>
          {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {msg.text}
        </div>
      )}

      <div className="space-y-4 max-w-md">
        <div>
          <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Current Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input type="password" value={form.current} onChange={e => setForm({ ...form, current: e.target.value })}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-cyan-500/50 transition-colors" />
          </div>
        </div>
        <div>
          <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">New Password</Label>
          <div className="relative">
            <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input type="password" value={form.newPw} onChange={e => setForm({ ...form, newPw: e.target.value })}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-cyan-500/50 transition-colors"
              placeholder="Min 6 characters" />
          </div>
        </div>
        <div>
          <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Confirm New Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input type="password" value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-cyan-500/50 transition-colors" />
          </div>
        </div>
        <button onClick={handleChange} disabled={loading}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white gradient-primary shadow-lg shadow-cyan-900/30 disabled:opacity-50">
          {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Key className="w-4 h-4" />}
          Change Password
        </button>
      </div>
    </div>
  );
}

/* Admin User Management — invite-only account creation */
function UserManagement({
  users,
  loading,
  error,
  onRefresh,
}: {
  users: UserType[];
  loading: boolean;
  error?: string;
  onRefresh: () => void;
}) {
  const { user } = useAppStore();
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', email: '', role: 'AGENT' as UserRole, phone: '', password: '' });
  const [addMsg, setAddMsg] = useState('');
  const [createdPassword, setCreatedPassword] = useState('');
  const [resetTarget, setResetTarget] = useState<UserType | null>(null);
  const [resetPasswordInput, setResetPasswordInput] = useState('');
  const [resetResultPassword, setResetResultPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [copiedResetPw, setCopiedResetPw] = useState(false);

  const handleAdd = async () => {
    if (!addForm.name || !addForm.email) { setAddMsg('Name and email are required'); return; }
    if (addForm.password && addForm.password.length < 6) {
      setAddMsg('Temporary password must be at least 6 characters');
      return;
    }
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: addForm.name,
          email: addForm.email,
          role: addForm.role,
          phone: addForm.phone || undefined,
          password: addForm.password || undefined,
        }),
      });
      const data = await res.json();
      if (data.error) { setAddMsg(data.error); setCreatedPassword(''); return; }
      const temp = data.temporaryPassword || '';
      setCreatedPassword(temp);
      setAddMsg(`Invite created for ${data.user.email}. Share the temporary password below (shown once).`);
      setAddForm({ name: '', email: '', role: 'AGENT', phone: '', password: '' });
      onRefresh();
    } catch { setAddMsg('Failed to invite user'); setCreatedPassword(''); }
  };

  const toggleActive = async (u: UserType) => {
    try {
      await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: u.id, isActive: !u.isActive }),
      });
      onRefresh();
    } catch {}
  };

  const changeRole = async (u: UserType, role: UserRole) => {
    try {
      await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: u.id, role }),
      });
      onRefresh();
    } catch {}
  };

  /** Opens the dedicated reset password dialog for the selected user. */
  const openResetDialog = (u: UserType) => {
    setResetTarget(u);
    setResetPasswordInput('');
    setResetResultPassword('');
    setResetError('');
    setCopiedResetPw(false);
  };
  // End openResetDialog

  /** Closes the reset password dialog and clears its transient state. */
  const closeResetDialog = () => {
    setResetTarget(null);
    setResetPasswordInput('');
    setResetResultPassword('');
    setResetError('');
    setCopiedResetPw(false);
  };
  // End closeResetDialog

  /** Generates or sets a new temporary password for the selected user. */
  const handleResetUserPassword = async () => {
    if (!resetTarget) return;
    if (resetPasswordInput && resetPasswordInput.length < 6) {
      setResetError('Temporary password must be at least 6 characters');
      return;
    }
    setResetLoading(true);
    setResetError('');
    try {
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset-password',
          userId: resetTarget.id,
          password: resetPasswordInput || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) {
        setResetError(data.error || 'Failed to reset password');
        return;
      }
      setResetResultPassword(data.temporaryPassword || '');
      setResetPasswordInput('');
    } catch {
      setResetError('Failed to reset password');
    } finally {
      setResetLoading(false);
    }
  };
  // End handleResetUserPassword

  /** Copies the newly generated temporary password to the clipboard. */
  const copyResetPassword = async () => {
    if (!resetResultPassword) return;
    try {
      await navigator.clipboard.writeText(resetResultPassword);
      setCopiedResetPw(true);
      setTimeout(() => setCopiedResetPw(false), 2000);
    } catch {}
  };
  // End copyResetPassword

  return (
    <div className="glass-card rounded-2xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2 flex-wrap">
          <Shield className="w-4 h-4 text-cyan-400" />
          <h2 className="text-base font-bold text-foreground">User Management</h2>
          <span className="text-xs text-muted-foreground">{users.length} users</span>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="px-3 py-2 rounded-xl text-xs font-medium text-foreground/80 bg-muted border border-border hover:border-cyan-500/40 disabled:opacity-50"
          >
            Refresh
          </button>
          <button onClick={() => { setShowAdd(true); setAddMsg(''); setCreatedPassword(''); }}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white gradient-primary shadow-lg shadow-cyan-900/30">
            <Plus className="w-4 h-4" /> Invite User
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
          {error}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={(open) => { setShowAdd(open); if (!open) { setAddMsg(''); setCreatedPassword(''); } }}>
        <DialogContent className="sm:max-w-md w-full overflow-x-hidden bg-popover border-border text-foreground">
          <DialogHeader>
            <DialogTitle className="text-foreground pr-8">Invite User</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            {addMsg && (
              <div className={cn('p-3 rounded-xl text-sm',
                createdPassword || addMsg.includes('Invite created')
                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                  : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
              )}>
                {addMsg}
                {createdPassword && (
                  <p className="mt-2 font-mono text-sm text-foreground bg-muted rounded-lg px-3 py-2 border border-border break-all">
                    {createdPassword}
                  </p>
                )}
              </div>
            )}
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Full Name *</Label>
              <input value={addForm.name} onChange={e => setAddForm({ ...addForm, name: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-cyan-500/50 transition-colors"
                placeholder="Full name" />
            </div>
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Email *</Label>
              <input type="email" value={addForm.email} onChange={e => setAddForm({ ...addForm, email: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-cyan-500/50 transition-colors"
                placeholder="Email" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Role</Label>
                <Select value={addForm.role} onValueChange={v => setAddForm({ ...addForm, role: v as UserRole })}>
                  <SelectTrigger className="bg-muted border-border text-foreground w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AGENT">Agent</SelectItem>
                    <SelectItem value="ADMIN">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Phone</Label>
                <input value={addForm.phone} onChange={e => setAddForm({ ...addForm, phone: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-cyan-500/50 transition-colors"
                  placeholder="Phone" />
              </div>
            </div>
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Temporary password (optional)</Label>
              <input type="text" value={addForm.password} onChange={e => setAddForm({ ...addForm, password: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-cyan-500/50 transition-colors"
                placeholder="Leave blank to auto-generate a strong password" />
            </div>
            <p className="text-xs text-muted-foreground bg-muted p-2.5 rounded-lg border border-border">
              Share the email and temporary password with the invitee. They should change it after first login (Settings → Change Password) or use Forgot password.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowAdd(false)} className="px-4 py-2.5 rounded-xl text-sm font-medium text-foreground/80 bg-muted border border-border hover:bg-accent transition-colors">Close</button>
              <button onClick={handleAdd} className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white gradient-primary shadow-lg shadow-cyan-900/30">
                <Plus className="w-4 h-4" /> Send Invite
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!resetTarget} onOpenChange={(open) => { if (!open) closeResetDialog(); }}>
        <DialogContent className="sm:max-w-md w-full overflow-x-hidden bg-popover border-border text-foreground">
          <DialogHeader>
            <DialogTitle className="text-foreground pr-8">Reset Password</DialogTitle>
          </DialogHeader>
          {resetTarget && (
            <div className="space-y-4 mt-2">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/60 border border-border">
                <div className={cn('w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0', getAvatarColor(resetTarget.name))}>
                  {getInitials(resetTarget.name)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{resetTarget.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{resetTarget.email}</p>
                </div>
              </div>

              {resetError && (
                <div className="p-3 rounded-xl text-sm bg-rose-500/10 border border-rose-500/20 text-rose-400">
                  {resetError}
                </div>
              )}

              {resetResultPassword ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl text-sm bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                    <p>New temporary password generated (shown once):</p>
                    <div className="mt-2 flex items-center gap-2">
                      <p className="flex-1 font-mono text-sm text-foreground bg-muted rounded-lg px-3 py-2 border border-border break-all">
                        {resetResultPassword}
                      </p>
                      <button
                        type="button"
                        onClick={copyResetPassword}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-foreground bg-muted border border-border hover:border-cyan-500/40 transition-colors"
                      >
                        {copiedResetPw ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedResetPw ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={closeResetDialog}
                      className="px-4 py-2.5 rounded-xl text-sm font-medium text-white gradient-primary shadow-lg shadow-cyan-900/30"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                      Temporary password (optional)
                    </Label>
                    <input
                      type="text"
                      value={resetPasswordInput}
                      onChange={e => setResetPasswordInput(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-cyan-500/50 transition-colors"
                      placeholder="Leave blank to auto-generate a strong password"
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={closeResetDialog}
                      className="px-4 py-2.5 rounded-xl text-sm font-medium text-foreground/80 bg-muted border border-border hover:bg-accent transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleResetUserPassword}
                      disabled={resetLoading}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white gradient-primary shadow-lg shadow-cyan-900/30 disabled:opacity-50"
                    >
                      {resetLoading ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Key className="w-4 h-4" />
                      )}
                      Reset Password
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Users Table */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-14 shimmer rounded-xl" />)}
        </div>
      ) : users.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">
          {error ? 'Could not load users.' : 'No users found.'}
        </p>
      ) : (
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4 py-3">User</th>
                <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4 py-3">Role</th>
                <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4 py-3">Status</th>
                <th className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4 py-3">Created</th>
                <th className="text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <motion.tr
                  key={u.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="border-b border-secondary hover:bg-muted/50 transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white', getAvatarColor(u.name))}>
                        {getInitials(u.name)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{u.name}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Select value={u.role} onValueChange={v => changeRole(u, v as UserRole)}
                      disabled={u.id === user?.id}>
                      <SelectTrigger className={cn('h-7 w-24 text-[10px] border',
                        u.role === 'ADMIN' ? 'bg-violet-500/10 text-violet-400 border-violet-500/20' : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                      )}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="AGENT">Agent</SelectItem>
                        <SelectItem value="ADMIN">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(u)}
                      disabled={u.id === user?.id}
                      className={cn(
                        'text-[10px] px-2.5 py-1 rounded-full border font-medium transition-colors',
                        u.isActive
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-gray-500/15 text-muted-foreground border-gray-500/30'
                      )}
                    >
                      {u.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {formatDate(u.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== user?.id && (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openResetDialog(u)}
                          className="text-xs font-medium px-3 py-1.5 rounded-lg text-cyan-400 hover:bg-cyan-500/10 transition-colors"
                        >
                          Reset PW
                        </button>
                        <button
                          onClick={() => toggleActive(u)}
                          className={cn(
                            'text-xs font-medium px-3 py-1.5 rounded-lg transition-colors',
                            u.isActive
                              ? 'text-rose-400 hover:bg-rose-500/10'
                              : 'text-emerald-400 hover:bg-emerald-500/10'
                          )}
                        >
                          {u.isActive ? 'Deactivate' : 'Reactivate'}
                        </button>
                      </div>
                    )}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}