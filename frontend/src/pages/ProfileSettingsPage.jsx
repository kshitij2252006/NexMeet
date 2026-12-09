import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  Save,
  Lock,
  Loader2,
  ArrowLeft,
  Sun,
  Moon,
  CheckCircle2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Avatar from '../components/Avatar';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

export default function ProfileSettingsPage() {
  const { user, updateUserState } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (username.trim().length < 2) {
      toast.error('Username must be at least 2 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      const { data } = await api.put('/users/profile', {
        username: username.trim(),
        bio: bio.trim(),
      });
      updateUserState(data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);
    setUploadingAvatar(true);

    try {
      const { data } = await api.post('/users/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUserState(data.user);
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to upload profile picture.');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }

    setSavingPassword(true);
    try {
      const { data } = await api.put('/users/password', {
        currentPassword,
        newPassword,
      });
      toast.success(data.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-[#060911] transition-colors">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Dashboard
            </Link>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Profile & Account Settings
            </h1>
          </div>
        </div>

        {/* Profile & Avatar Card */}
        <section className="rounded-[2rem] glass-panel p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-stone-200 dark:border-white/10">
            <div className="relative self-start">
              <Avatar src={user?.profilePicture} name={user?.username} size="xl" />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-lg border-2 border-white dark:border-[#0D1424] transition-colors"
                title="Upload profile picture"
              >
                {uploadingAvatar ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{user?.username}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
              <p className="text-xs text-slate-400 mt-1">
                PNG, JPG, or WEBP up to 5 MB.
              </p>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="set-username">
                Display Name
              </label>
              <input
                id="set-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" htmlFor="set-bio">
                Role / Status Bio
              </label>
              <textarea
                id="set-bio"
                rows={3}
                maxLength={240}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="e.g. Senior Product Engineer • Available for syncs"
                className="input-field resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={savingProfile} className="btn-primary">
                {savingProfile ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Profile
              </button>
            </div>
          </form>
        </section>

        {/* Appearance & Security */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-[2rem] glass-panel p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
                Appearance
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                Customize the landing, dashboard, and meeting room theme
              </p>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="w-full p-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#080D18] flex items-center justify-between hover:border-emerald-500/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                {theme === 'dark' ? (
                  <Moon className="w-5 h-5 text-emerald-400" />
                ) : (
                  <Sun className="w-5 h-5 text-amber-500" />
                )}
                <div className="text-left">
                  <p className="text-sm font-semibold">
                    {theme === 'dark' ? 'Dark Neon Mode' : 'Clean Light Mode'}
                  </p>
                  <p className="text-xs text-slate-500">Click to switch theme</p>
                </div>
              </div>
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </button>
          </section>

          <section className="rounded-[2rem] glass-panel p-6 shadow-sm">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
              Change Password
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Update your account password securely
            </p>

            <form onSubmit={handlePasswordChange} className="space-y-3">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="input-field"
                required
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                className="input-field"
                required
              />
              <button type="submit" disabled={savingPassword} className="btn-secondary w-full">
                {savingPassword ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                Update Password
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
