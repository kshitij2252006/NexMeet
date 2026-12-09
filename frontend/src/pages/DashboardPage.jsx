import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Video,
  Plus,
  LogIn,
  Copy,
  Check,
  Clock,
  Users,
  Calendar,
  ArrowRight,
  Settings,
  LogOut,
  Loader2,
  Power,
  RefreshCw,
  AlertCircle,
  Link2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Avatar from '../components/Avatar';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractMeetingCode, formatDateTime } from '../utils/formatters';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [meetings, setMeetings] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdMeeting, setCreatedMeeting] = useState(null);

  const [joinInput, setJoinInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const fetchMeetings = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const { data } = await api.get('/meetings/history');
      setMeetings(data.meetings || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load meeting history.');
    } finally {
      setLoadingHistory(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  const buildInviteLink = (meetingId) => `${window.location.origin}/meeting/${meetingId}`;

  const copyToClipboard = async (text, label, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      toast.success(`${label} copied to clipboard!`);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {
      toast.error('Could not access clipboard.');
    }
  };

  const handleCreateMeeting = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const { data } = await api.post('/meetings', {
        title: meetingTitle.trim() || undefined,
      });
      setCreatedMeeting(data.meeting);
      setMeetingTitle('');
      toast.success(`Meeting ${data.meeting.meetingId} created!`);
      fetchMeetings();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create meeting.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinMeeting = async (e) => {
    e.preventDefault();
    setJoinError('');
    const code = extractMeetingCode(joinInput);
    if (!code) {
      setJoinError('Please enter a meeting ID or invitation link.');
      return;
    }

    setJoining(true);
    try {
      const { data } = await api.post('/meetings/join', { meetingId: code });
      toast.success(`Joining "${data.meeting.title}"...`);
      navigate(`/meeting/${data.meeting.meetingId}`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Unable to join meeting.';
      setJoinError(msg);
      toast.error(msg);
    } finally {
      setJoining(false);
    }
  };

  const handleEndMeeting = async (meetingId) => {
    try {
      await api.post(`/meetings/${meetingId}/end`);
      toast.info(`Meeting ${meetingId} ended.`);
      if (createdMeeting?.meetingId === meetingId) {
        setCreatedMeeting(null);
      }
      fetchMeetings();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to end meeting.');
    }
  };

  const activeCount = meetings.filter((m) => m.status === 'active').length;
  const endedCount = meetings.filter((m) => m.status === 'ended').length;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-[#060911] transition-colors">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Welcome Banner */}
        <section className="rounded-[2rem] p-6 sm:p-8 bg-white dark:bg-[#0D1424] text-slate-900 dark:text-white shadow-sm border border-stone-200/90 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Avatar src={user?.profilePicture} name={user?.username} size="lg" />
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">
                Workspace Dashboard
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
                Welcome back, {user?.username}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Launch an instant room or join an active team session.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-[#FAF9F6] dark:bg-white/[0.04] border border-stone-200 dark:border-white/10 text-center">
              <p className="font-display text-lg font-bold text-slate-900 dark:text-white">{activeCount}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Active Rooms</p>
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-[#FAF9F6] dark:bg-white/[0.04] border border-stone-200 dark:border-white/10 text-center">
              <p className="font-display text-lg font-bold text-slate-900 dark:text-white">{endedCount}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Past Meetings</p>
            </div>
            <Link
              to="/settings"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-stone-100 dark:bg-white/[0.06] hover:bg-stone-200 dark:hover:bg-white/10 border border-stone-200 dark:border-white/10 text-sm font-medium text-slate-800 dark:text-slate-100 transition-colors"
            >
              <Settings className="w-4 h-4" />
              Settings
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 border border-rose-200 dark:border-rose-400/30 text-sm font-medium text-rose-700 dark:text-rose-200 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </section>

        {/* Create & Join Cards */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Create Meeting */}
          <div className="rounded-[2rem] glass-panel p-6 sm:p-7 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Create a New Meeting
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Generates a unique encrypted room ID & shareable invite link
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateMeeting} className="space-y-3">
                <input
                  type="text"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder="Optional title (e.g. Sprint Planning, Design Sync)"
                  maxLength={100}
                  className="input-field"
                />
                <button type="submit" disabled={creating} className="btn-primary w-full py-3">
                  {creating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating room...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Create Instant Meeting
                    </>
                  )}
                </button>
              </form>
            </div>

            {createdMeeting && (
              <div className="mt-5 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3 animate-fade-in">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Room Ready
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {createdMeeting.title}
                    </p>
                  </div>
                  <code className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#080D18] border border-emerald-500/30 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {createdMeeting.meetingId}
                  </code>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(
                        buildInviteLink(createdMeeting.meetingId),
                        'Invitation link',
                        `new-${createdMeeting.meetingId}`
                      )
                    }
                    className="btn-secondary flex-1 text-xs py-2"
                  >
                    {copiedId === `new-${createdMeeting.meetingId}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    Copy Invite Link
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/meeting/${createdMeeting.meetingId}`)}
                    className="btn-primary flex-1 text-xs py-2"
                  >
                    Enter Room
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Join Meeting */}
          <div className="rounded-[2rem] glass-panel p-6 sm:p-7 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-600 to-cyan-600 text-white flex items-center justify-center shadow-md shadow-sky-600/20">
                  <Link2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Join an Existing Meeting
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Enter a meeting code (e.g. abc-defg-hij) or paste an invite URL
                  </p>
                </div>
              </div>

              {joinError && (
                <div className="mb-3 flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{joinError}</span>
                </div>
              )}

              <form onSubmit={handleJoinMeeting} className="space-y-3">
                <input
                  type="text"
                  value={joinInput}
                  onChange={(e) => {
                    setJoinInput(e.target.value);
                    if (joinError) setJoinError('');
                  }}
                  placeholder="Enter meeting ID or paste invite link"
                  className="input-field font-mono"
                />
                <button type="submit" disabled={joining} className="btn-secondary w-full py-3">
                  {joining ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Validating meeting...
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      Join Meeting
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="mt-5 pt-4 border-t border-stone-200/80 dark:border-white/10 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Protected rooms require an authenticated NexMeet account.</span>
            </div>
          </div>
        </section>

        {/* Recent & Historical Meetings */}
        <section className="rounded-[2rem] glass-panel p-6 sm:p-7 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Recent & Meeting History
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Meetings you hosted or participated in
              </p>
            </div>
            <button
              type="button"
              onClick={fetchMeetings}
              disabled={loadingHistory}
              className="btn-secondary text-xs py-2 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {loadingHistory ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
              <span className="text-sm">Loading meetings...</span>
            </div>
          ) : meetings.length === 0 ? (
            <div className="py-12 text-center border-2 border-dashed border-stone-200 dark:border-white/10 rounded-2xl">
              <Calendar className="w-9 h-9 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No meetings yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Create a new meeting above or join one with a meeting ID.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {meetings.map((meeting) => {
                const isHost = meeting.hostId === user?.id;
                const isActive = meeting.status === 'active';
                return (
                  <div
                    key={meeting.id}
                    className="rounded-2xl p-4 bg-[#FAF9F6] dark:bg-[#080D18] border border-stone-200 dark:border-white/10 flex flex-col justify-between gap-4 hover:border-emerald-500/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-slate-900 dark:text-white truncate">
                            {meeting.title}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              isActive
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                : 'bg-stone-200 dark:bg-white/10 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {isActive ? 'Active' : 'Ended'}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400 mt-1">
                          ID: {meeting.meetingId}
                        </p>
                      </div>
                      {isHost && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-sky-500/15 text-sky-700 dark:text-cyan-300 shrink-0">
                          Host
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        {meeting.participantCount} participant
                        {meeting.participantCount === 1 ? '' : 's'}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {formatDateTime(meeting.createdAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-200/80 dark:border-white/10">
                      {isActive && (
                        <>
                          <button
                            type="button"
                            onClick={() => navigate(`/meeting/${meeting.meetingId}`)}
                            className="btn-primary text-xs py-2 px-3 flex-1"
                          >
                            Join Room
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              copyToClipboard(
                                buildInviteLink(meeting.meetingId),
                                'Invite link',
                                meeting.meetingId
                              )
                            }
                            className="btn-secondary text-xs py-2 px-3"
                            title="Copy invite link"
                          >
                            {copiedId === meeting.meetingId ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {isHost && (
                            <button
                              type="button"
                              onClick={() => handleEndMeeting(meeting.meetingId)}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition-colors"
                              title="End meeting for all"
                            >
                              <Power className="w-3.5 h-3.5" />
                              End
                            </button>
                          )}
                        </>
                      )}
                      {!isActive && (
                        <span className="text-xs text-slate-400">
                          Ended {formatDateTime(meeting.endedAt)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
