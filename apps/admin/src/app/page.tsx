'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Bell,
  CheckCircle2,
  CreditCard,
  FileText,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  Users,
  Video,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ADMIN_API_BASE, AdminApiError, adminFetch } from '@/lib/api';
import { IshqyaLogo } from '@/components/IshqyaLogo';

type SectionKey =
  | 'overview'
  | 'users'
  | 'calls'
  | 'rooms'
  | 'matches'
  | 'messages'
  | 'moderation'
  | 'tickets'
  | 'verification'
  | 'payments'
  | 'subscriptions'
  | 'notifications'
  | 'analytics'
  | 'admins'
  | 'audit'
  | 'settings';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  OPERATIONS_ADMIN: 'Operations Admin',
  MODERATOR: 'Moderator',
  SUPPORT_AGENT: 'Support Agent',
  FINANCE_ADMIN: 'Finance Admin',
};

function formatRoleLabel(code: string): string {
  return ROLE_LABELS[code] ?? code.replace(/_/g, ' ');
}

const NAV_ITEMS: { key: SectionKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'users', label: 'Users', icon: Users },
  { key: 'calls', label: 'Video Calls', icon: Video },
  { key: 'rooms', label: 'Live Rooms', icon: Mic },
  { key: 'matches', label: 'Matches', icon: Heart },
  { key: 'messages', label: 'Messages', icon: MessageSquare },
  { key: 'moderation', label: 'Moderation', icon: ShieldAlert },
  { key: 'tickets', label: 'Contact Inbox', icon: MessageSquare },
  { key: 'verification', label: 'Verification', icon: CheckCircle2 },
  { key: 'payments', label: 'Payments', icon: CreditCard },
  { key: 'subscriptions', label: 'Subscriptions', icon: Activity },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'admins', label: 'Admin Management', icon: UserCog },
  { key: 'audit', label: 'Audit Logs', icon: FileText },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export default function AdminConsolePage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [section, setSection] = useState<SectionKey>('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [dateRange, setDateRange] = useState<'today' | '7d' | '30d' | '90d'>('7d');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    onConfirm: (reason: string) => Promise<void>;
  } | null>(null);
  const [confirmReason, setConfirmReason] = useState('');

  // Form states for Notifications, Admin creation, Settings
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [newAdminRole, setNewAdminRole] = useState('MODERATOR');
  const [settingKey, setSettingKey] = useState('maintenance_mode');
  const [settingValue, setSettingValue] = useState('false');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const meQuery = useQuery({
    queryKey: ['admin-me'],
    queryFn: async () => {
      try {
        return await adminFetch<{
          id: string;
          email: string;
          fullName: string;
          roleCode: string;
          permissions: string[];
          mfaEnabled: boolean;
        }>('/admin/auth/me');
      } catch (err) {
        if (err instanceof AdminApiError && err.status === 401) {
          router.replace('/login');
        }
        throw err;
      }
    },
  });

  const overviewQuery = useQuery({
    queryKey: ['admin-overview', dateRange],
    queryFn: () =>
      adminFetch<{
        kpis: {
          totalUsers: number;
          activeUsersToday: number;
          dau: number;
          mau: number;
          newRegistrations: number;
          activeCalls: number;
          completedCalls: number;
          totalMatches: number;
          pendingReports: number;
          totalRevenueMinor: number;
        };
        trends: {
          date: string;
          registrations: number;
          calls: number;
          revenueInr: number;
        }[];
      }>(`/admin/dashboard/overview?range=${dateRange}`),
    enabled: Boolean(meQuery.data) && section === 'overview',
  });

  const usersQuery = useQuery({
    queryKey: ['admin-users', search],
    queryFn: () =>
      adminFetch<{
        items: {
          id: string;
          status: string;
          createdAt: string;
          profile?: {
            displayName: string;
            username: string;
            verificationStatus: string;
          } | null;
          _count: { reportsAgainst: number };
        }[];
      }>(`/admin/users/platform?search=${encodeURIComponent(search)}`),
    enabled: Boolean(meQuery.data) && section === 'users',
  });

  const callsQuery = useQuery({
    queryKey: ['admin-calls'],
    queryFn: () =>
      adminFetch<{
        items: {
          id: string;
          language: string;
          status: string;
          startedAt?: string | null;
          participants: { userId: string; accepted: boolean }[];
        }[];
      }>('/admin/operations/calls'),
    enabled: Boolean(meQuery.data) && section === 'calls',
  });

  const roomsQuery = useQuery({
    queryKey: ['admin-rooms'],
    queryFn: () =>
      adminFetch<{
        items: {
          id: string;
          title: string;
          category: string;
          language: string;
          status: string;
          _count: { members: number };
        }[];
      }>('/admin/operations/rooms'),
    enabled: Boolean(meQuery.data) && section === 'rooms',
  });

  const matchesQuery = useQuery({
    queryKey: ['admin-matches'],
    queryFn: () =>
      adminFetch<{
        items: {
          id: string;
          userAId: string;
          userBId: string;
          isActive: boolean;
          _count: { messages: number };
        }[];
      }>('/admin/operations/matches'),
    enabled: Boolean(meQuery.data) && section === 'matches',
  });

  const messagesMetaQuery = useQuery({
    queryKey: ['admin-messages-meta'],
    queryFn: () =>
      adminFetch<{
        totalMessages: number;
        pendingRequests: number;
        privacyNote: string;
      }>('/admin/operations/messages-meta'),
    enabled: Boolean(meQuery.data) && section === 'messages',
  });

  const moderationQuery = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () =>
      adminFetch<{
        items: {
          id: string;
          category: string;
          status: string;
          details?: string | null;
          reportedUser?: { id: string; profile?: { displayName: string } | null };
        }[];
      }>('/admin/moderation/reports'),
    enabled: Boolean(meQuery.data) && section === 'moderation',
  });

  const ticketsQuery = useQuery({
    queryKey: ['admin-tickets'],
    queryFn: () =>
      adminFetch<{
        items: {
          id: string;
          subject: string;
          description: string;
          status: string;
          priority: string;
          createdAt: string;
        }[];
      }>('/admin/moderation/tickets'),
    enabled: Boolean(meQuery.data) && section === 'tickets',
  });

  const verificationQuery = useQuery({
    queryKey: ['admin-verifications'],
    queryFn: () =>
      adminFetch<{
        items: {
          id: string;
          method: string;
          status: string;
          user?: { id: string; profile?: { displayName: string } | null };
        }[];
      }>('/admin/moderation/verifications/pending'),
    enabled: Boolean(meQuery.data) && section === 'verification',
  });

  const paymentsQuery = useQuery({
    queryKey: ['admin-payments'],
    queryFn: () =>
      adminFetch<{
        items: {
          id: string;
          userId: string;
          provider: string;
          amountMinor: number;
          currency: string;
          status: string;
          createdAt: string;
        }[];
      }>('/admin/finance/payments'),
    enabled: Boolean(meQuery.data) && section === 'payments',
  });

  const subsQuery = useQuery({
    queryKey: ['admin-subs'],
    queryFn: () =>
      adminFetch<{
        items: {
          id: string;
          userId: string;
          planCode: string;
          status: string;
          currentPeriodEnd: string;
        }[];
      }>('/admin/finance/subscriptions'),
    enabled: Boolean(meQuery.data) && section === 'subscriptions',
  });

  const notifsQuery = useQuery({
    queryKey: ['admin-notifs'],
    queryFn: () =>
      adminFetch<{
        items: {
          id: string;
          title: string;
          body: string;
          segment: string;
          status: string;
        }[];
      }>('/admin/governance/notifications'),
    enabled: Boolean(meQuery.data) && section === 'notifications',
  });

  const analyticsQuery = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () =>
      adminFetch<{
        dau: number;
        wau: number;
        mau: number;
        profileCompletionRate: number;
        matchCount: number;
        videoCallSuccessRate: number;
        subscriptionConversionRate: number;
      }>('/admin/governance/analytics'),
    enabled: Boolean(meQuery.data) && section === 'analytics',
  });

  const adminsQuery = useQuery({
    queryKey: ['admin-accounts'],
    queryFn: () =>
      adminFetch<{
        items: {
          id: string;
          email: string;
          fullName: string;
          isActive: boolean;
          role: { code: string; name: string };
          mfa?: { enabled: boolean } | null;
        }[];
      }>('/admin/users/admins'),
    enabled: Boolean(meQuery.data) && section === 'admins',
  });

  const auditQuery = useQuery({
    queryKey: ['admin-audit'],
    queryFn: () =>
      adminFetch<{
        activities: {
          id: string;
          action: string;
          targetEntity: string;
          reason?: string | null;
          createdAt: string;
          admin: { email: string };
        }[];
      }>('/admin/governance/audit-logs'),
    enabled: Boolean(meQuery.data) && section === 'audit',
  });

  const settingsQuery = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () =>
      adminFetch<{
        items: { key: string; value: unknown; updatedAt: string }[];
      }>('/admin/governance/settings'),
    enabled: Boolean(meQuery.data) && section === 'settings',
  });

  const logoutMutation = useMutation({
    mutationFn: () => adminFetch('/admin/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      window.sessionStorage.removeItem('ishqya_admin_token');
      router.replace('/login');
    },
  });

  const activeNav = NAV_ITEMS.find((n) => n.key === section)!;

  return (
    <div className="flex min-h-screen bg-[#0D0B12] text-white">
      {/* Collapsible Sidebar */}
      <aside
        className={`${
          collapsed ? 'w-20' : 'w-64'
        } border-r border-white/10 bg-[#191520] p-4 flex flex-col gap-4 transition-all`}
      >
        <div className="flex items-center justify-between px-1">
          {!collapsed ? (
            <div>
              <IshqyaLogo size={34} showWordmark showTagline />
              <p className="text-[10px] text-[#FF7EB3] font-semibold tracking-wider mt-1 pl-1">
                ADMIN CONSOLE
              </p>
            </div>
          ) : (
            <IshqyaLogo size={32} showWordmark={false} showTagline={false} />
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-2 rounded-lg hover:bg-white/5 text-[#B8AEBB]"
            aria-label="Toggle sidebar"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 flex flex-col gap-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setSection(item.key)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-[#FF3D71]/20 text-white border border-[#FF3D71]/40'
                    : 'text-[#B8AEBB] hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 pt-3 space-y-2">
          {!collapsed && meQuery.data && (
            <div className="px-2">
              <p className="text-xs font-semibold truncate">{meQuery.data.fullName}</p>
              <p className="text-[11px] text-[#FF7EB3]">
                {formatRoleLabel(meQuery.data.roleCode)}
              </p>
            </div>
          )}
          <button
            onClick={() => logoutMutation.mutate()}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 py-2 text-xs text-[#B8AEBB]"
          >
            <LogOut className="w-3.5 h-3.5" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 space-y-6 overflow-x-hidden">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#B8AEBB]">
              admin.ishqya.com / <span className="text-white">{activeNav.label}</span>
            </p>
            <h2 className="text-2xl font-bold mt-1">{activeNav.label}</h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#191520] px-3 py-2">
              <Search className="w-4 h-4 text-[#B8AEBB]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, name, username..."
                className="bg-transparent text-xs text-white focus:outline-none w-44"
              />
            </div>

            {section === 'overview' && (
              <select
                value={dateRange}
                onChange={(e) =>
                  setDateRange(e.target.value as 'today' | '7d' | '30d' | '90d')
                }
                className="rounded-xl border border-white/10 bg-[#191520] px-3 py-2 text-xs text-white"
              >
                <option value="today">Today</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
              </select>
            )}
          </div>
        </header>

        {toast && (
          <div className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/15 px-4 py-3 text-sm text-[#22C55E]">
            {toast}
          </div>
        )}

        {meQuery.isLoading && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-24 rounded-2xl border border-white/10 bg-[#191520] animate-pulse"
              />
            ))}
          </div>
        )}

        {meQuery.isError && (
          <div className="rounded-2xl border border-[#FF3D71]/40 bg-[#191520] p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-semibold text-white">
                Connect to the ISHQYA Backend &amp; Sign In
              </h3>
              <p className="text-xs text-[#B8AEBB]">
                {(meQuery.error as Error)?.message ||
                  'Admin API is unreachable or you are not signed in.'}
              </p>
            </div>
            <button
              onClick={() => router.push('/login')}
              className="rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-5 py-2 text-xs font-semibold"
            >
              Go to Admin Login
            </button>
          </div>
        )}

        {/* 1. OVERVIEW */}
        {section === 'overview' && overviewQuery.data && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { label: 'Total Registered Users', value: overviewQuery.data.kpis.totalUsers },
                { label: 'DAU / Active Today', value: overviewQuery.data.kpis.dau },
                { label: 'MAU', value: overviewQuery.data.kpis.mau },
                { label: 'New Registrations', value: overviewQuery.data.kpis.newRegistrations },
                { label: 'Active Video Calls', value: overviewQuery.data.kpis.activeCalls },
                { label: 'Completed Calls', value: overviewQuery.data.kpis.completedCalls },
                { label: 'Total Matches', value: overviewQuery.data.kpis.totalMatches },
                { label: 'Pending Reports', value: overviewQuery.data.kpis.pendingReports },
                {
                  label: 'Total Revenue',
                  value: `₹${(overviewQuery.data.kpis.totalRevenueMinor / 100).toFixed(0)}`,
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-white/10 bg-[#191520] p-4"
                >
                  <p className="text-xs text-[#B8AEBB]">{kpi.label}</p>
                  <p className="text-2xl font-bold mt-2">{kpi.value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-white/10 bg-[#191520] p-5 h-72">
                <h3 className="text-sm font-semibold mb-4">Registrations & Video Calls</h3>
                <ResponsiveContainer width="100%" height="85%">
                  <AreaChart data={overviewQuery.data.trends}>
                    <XAxis dataKey="date" stroke="#7E7385" fontSize={11} />
                    <YAxis stroke="#7E7385" fontSize={11} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="registrations"
                      stroke="#FF3D71"
                      fill="#FF3D71"
                      fillOpacity={0.2}
                    />
                    <Area
                      type="monotone"
                      dataKey="calls"
                      stroke="#C026D3"
                      fill="#C026D3"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#191520] p-5 h-72">
                <h3 className="text-sm font-semibold mb-4">Revenue Trend (INR)</h3>
                <ResponsiveContainer width="100%" height="85%">
                  <BarChart data={overviewQuery.data.trends}>
                    <XAxis dataKey="date" stroke="#7E7385" fontSize={11} />
                    <YAxis stroke="#7E7385" fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="revenueInr" fill="#FF3D71" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* 2. USERS */}
        {section === 'users' && (
          <div className="rounded-2xl border border-white/10 bg-[#191520] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#241C29] text-xs text-[#B8AEBB]">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Verification</th>
                  <th className="p-4">Reports</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(usersQuery.data?.items ?? []).map((u) => (
                  <tr key={u.id} className="border-t border-white/5">
                    <td className="p-4">
                      {u.profile?.displayName ?? 'Pending'} (@
                      {u.profile?.username ?? '—'})
                    </td>
                    <td className="p-4">{u.status}</td>
                    <td className="p-4">
                      {u.profile?.verificationStatus ?? 'UNVERIFIED'}
                    </td>
                    <td className="p-4">{u._count.reportsAgainst}</td>
                    <td className="p-4 flex gap-2">
                      <button
                        onClick={() =>
                          setConfirmAction({
                            title: `Suspend ${u.profile?.displayName ?? u.id}`,
                            onConfirm: async (reason) => {
                              await adminFetch(`/admin/users/platform/${u.id}/suspend`, {
                                method: 'POST',
                                body: JSON.stringify({ reason }),
                              });
                              queryClient.invalidateQueries({ queryKey: ['admin-users'] });
                              showToast('User suspended and session invalidated.');
                            },
                          })
                        }
                        className="rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs text-amber-300"
                      >
                        Suspend
                      </button>
                      <button
                        onClick={() =>
                          setConfirmAction({
                            title: `Permanently Ban ${u.profile?.displayName ?? u.id}`,
                            onConfirm: async (reason) => {
                              await adminFetch(`/admin/users/platform/${u.id}/ban`, {
                                method: 'POST',
                                body: JSON.stringify({ reason }),
                              });
                              queryClient.invalidateQueries({ queryKey: ['admin-users'] });
                              showToast('User permanently banned.');
                            },
                          })
                        }
                        className="rounded-lg bg-red-500/20 px-2.5 py-1 text-xs text-red-300"
                      >
                        Ban
                      </button>
                      <button
                        onClick={async () => {
                          await adminFetch(`/admin/users/platform/${u.id}/restore`, {
                            method: 'POST',
                            body: JSON.stringify({ reason: 'Restored by admin' }),
                          });
                          queryClient.invalidateQueries({ queryKey: ['admin-users'] });
                          showToast('User restored.');
                        }}
                        className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs text-emerald-300"
                      >
                        Restore
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 3. VIDEO CALLS (Metadata only) */}
        {section === 'calls' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#FF3D71]/30 bg-[#FF3D71]/10 p-3 text-xs text-[#FF7EB3] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              Privacy Guard Active: Private video streams and recordings are never accessible to administrators.
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#191520] overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#241C29] text-xs text-[#B8AEBB]">
                  <tr>
                    <th className="p-4">Call ID</th>
                    <th className="p-4">Language</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Participants</th>
                    <th className="p-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(callsQuery.data?.items ?? []).map((c) => (
                    <tr key={c.id} className="border-t border-white/5">
                      <td className="p-4 font-mono text-xs">{c.id}</td>
                      <td className="p-4">{c.language}</td>
                      <td className="p-4">{c.status}</td>
                      <td className="p-4">{c.participants.length}</td>
                      <td className="p-4">
                        {c.status === 'ACTIVE' && (
                          <button
                            onClick={() =>
                              setConfirmAction({
                                title: `End Call ${c.id}`,
                                onConfirm: async (reason) => {
                                  await adminFetch(`/admin/operations/calls/${c.id}/end`, {
                                    method: 'POST',
                                    body: JSON.stringify({ reason }),
                                  });
                                  queryClient.invalidateQueries({ queryKey: ['admin-calls'] });
                                  showToast('Call terminated.');
                                },
                              })
                            }
                            className="rounded-lg bg-red-500/20 px-3 py-1 text-xs text-red-300"
                          >
                            End Call
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. LIVE ROOMS */}
        {section === 'rooms' && (
          <div className="space-y-3">
            {(roomsQuery.data?.items ?? []).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#191520] p-4"
              >
                <div>
                  <p className="font-semibold">
                    {r.title} ({r.category})
                  </p>
                  <p className="text-xs text-[#B8AEBB]">
                    {r.language} · {r.status} · {r._count.members} participants
                  </p>
                </div>
                {r.status === 'LIVE' && (
                  <button
                    onClick={() =>
                      setConfirmAction({
                        title: `Close Room "${r.title}"`,
                        onConfirm: async (reason) => {
                          await adminFetch(`/admin/operations/rooms/${r.id}/close`, {
                            method: 'POST',
                            body: JSON.stringify({ reason }),
                          });
                          queryClient.invalidateQueries({ queryKey: ['admin-rooms'] });
                          showToast('Room closed.');
                        },
                      })
                    }
                    className="rounded-lg bg-red-500/20 px-3 py-1.5 text-xs text-red-300"
                  >
                    Close Room
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* 5. MATCHES */}
        {section === 'matches' && (
          <div className="rounded-2xl border border-white/10 bg-[#191520] p-5 space-y-2">
            {(matchesQuery.data?.items ?? []).map((m) => (
              <div
                key={m.id}
                className="flex justify-between text-sm border-b border-white/5 pb-2"
              >
                <span className="font-mono text-xs">{m.id}</span>
                <span className="text-xs text-[#B8AEBB]">
                  {m.isActive ? 'Active' : 'Unmatched'} · {m._count.messages} messages
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 6. MESSAGES METADATA */}
        {section === 'messages' && messagesMetaQuery.data && (
          <div className="rounded-2xl border border-white/10 bg-[#191520] p-6 space-y-3">
            <p className="text-sm text-[#FF7EB3]">{messagesMetaQuery.data.privacyNote}</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#241C29] p-4">
                <p className="text-xs text-[#B8AEBB]">Total Messages</p>
                <p className="text-2xl font-bold mt-1">
                  {messagesMetaQuery.data.totalMessages}
                </p>
              </div>
              <div className="rounded-xl bg-[#241C29] p-4">
                <p className="text-xs text-[#B8AEBB]">Pending Message Requests</p>
                <p className="text-2xl font-bold mt-1">
                  {messagesMetaQuery.data.pendingRequests}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 7. MODERATION */}
        {section === 'moderation' && (
          <div className="space-y-3">
            {(moderationQuery.data?.items ?? []).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#191520] p-4"
              >
                <div>
                  <p className="font-semibold">
                    {r.category} · <span className="text-[#FF7EB3]">{r.status}</span>
                  </p>
                  <p className="text-xs text-[#B8AEBB]">
                    Target: {r.reportedUser?.profile?.displayName ?? r.reportedUser?.id} ·{' '}
                    {r.details ?? 'No details'}
                  </p>
                </div>
                <div className="flex gap-2">
                  {(['UNDER_REVIEW', 'ACTION_TAKEN', 'DISMISSED', 'CLOSED'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        onClick={async () => {
                          await adminFetch(
                            `/admin/moderation/reports/${r.id}/transition`,
                            {
                              method: 'POST',
                              body: JSON.stringify({ status: st }),
                            }
                          );
                          queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
                          showToast(`Report updated to ${st}`);
                        }}
                        className="rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-xs"
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 8. VERIFICATION */}
        {section === 'verification' && (
          <div className="space-y-3">
            {(verificationQuery.data?.items ?? []).map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#191520] p-4"
              >
                <div>
                  <p className="font-semibold">
                    {v.user?.profile?.displayName ?? v.user?.id} ({v.method})
                  </p>
                  <p className="text-xs text-[#B8AEBB]">{v.status}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      await adminFetch(
                        `/admin/moderation/verifications/${v.id}/review`,
                        {
                          method: 'POST',
                          body: JSON.stringify({ decision: 'VERIFIED' }),
                        }
                      );
                      queryClient.invalidateQueries({ queryKey: ['admin-verifications'] });
                      showToast('Verification approved.');
                    }}
                    className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs text-emerald-300"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() =>
                      setConfirmAction({
                        title: 'Reject Verification',
                        onConfirm: async (reason) => {
                          await adminFetch(
                            `/admin/moderation/verifications/${v.id}/review`,
                            {
                              method: 'POST',
                              body: JSON.stringify({ decision: 'REJECTED', reason }),
                            }
                          );
                          queryClient.invalidateQueries({
                            queryKey: ['admin-verifications'],
                          });
                          showToast('Verification rejected.');
                        },
                      })
                    }
                    className="rounded-lg bg-red-500/20 px-3 py-1.5 text-xs text-red-300"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* CONTACT INBOX / SUPPORT TICKETS */}
        {section === 'tickets' && (
          <div className="space-y-4">
            {ticketsQuery.data?.items.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#191520] p-6 text-sm text-[#B8AEBB]">
                No contact inquiries yet.
              </div>
            )}
            {ticketsQuery.data?.items.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl border border-white/10 bg-[#191520] p-5 flex flex-wrap items-start justify-between gap-4"
              >
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#FF3D71]/20 px-2.5 py-0.5 text-xs text-[#FF7EB3]">
                      {t.priority}
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-[#B8AEBB]">
                      {t.status}
                    </span>
                    <span className="text-xs text-[#B8AEBB]">
                      {new Date(t.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-white">{t.subject}</p>
                  <p className="text-xs text-[#B8AEBB] whitespace-pre-wrap">
                    {t.description}
                  </p>
                </div>
                {t.status !== 'RESOLVED' && t.status !== 'CLOSED' && (
                  <div className="flex gap-2">
                    <button
                      onClick={async () => {
                        await adminFetch(`/admin/moderation/tickets/${t.id}/status`, {
                          method: 'POST',
                          body: JSON.stringify({ status: 'RESOLVED' }),
                        });
                        queryClient.invalidateQueries({ queryKey: ['admin-tickets'] });
                        showToast('Inquiry marked as resolved.');
                      }}
                      className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs text-emerald-300"
                    >
                      Mark Resolved
                    </button>
                    <button
                      onClick={async () => {
                        await adminFetch(`/admin/moderation/tickets/${t.id}/status`, {
                          method: 'POST',
                          body: JSON.stringify({ status: 'CLOSED' }),
                        });
                        queryClient.invalidateQueries({ queryKey: ['admin-tickets'] });
                        showToast('Inquiry closed.');
                      }}
                      className="rounded-lg bg-white/10 px-3 py-1.5 text-xs text-[#B8AEBB]"
                    >
                      Close
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* 9. PAYMENTS */}
        {section === 'payments' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <a
                href={`${ADMIN_API_BASE}/admin/finance/export`}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/20"
              >
                Export CSV
              </a>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#191520] overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#241C29] text-xs text-[#B8AEBB]">
                  <tr>
                    <th className="p-4">ID</th>
                    <th className="p-4">Provider</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(paymentsQuery.data?.items ?? []).map((p) => (
                    <tr key={p.id} className="border-t border-white/5">
                      <td className="p-4 font-mono text-xs">{p.id}</td>
                      <td className="p-4">{p.provider}</td>
                      <td className="p-4">
                        {p.currency} {(p.amountMinor / 100).toFixed(2)}
                      </td>
                      <td className="p-4">{p.status}</td>
                      <td className="p-4">
                        {p.status === 'SUCCEEDED' && (
                          <button
                            onClick={() =>
                              setConfirmAction({
                                title: `Refund Payment ${p.id}`,
                                onConfirm: async (reason) => {
                                  await adminFetch(
                                    `/admin/finance/payments/${p.id}/refund`,
                                    {
                                      method: 'POST',
                                      body: JSON.stringify({ reason }),
                                    }
                                  );
                                  queryClient.invalidateQueries({
                                    queryKey: ['admin-payments'],
                                  });
                                  showToast('Payment refunded.');
                                },
                              })
                            }
                            className="rounded-lg bg-red-500/20 px-3 py-1 text-xs text-red-300"
                          >
                            Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 10. SUBSCRIPTIONS */}
        {section === 'subscriptions' && (
          <div className="rounded-2xl border border-white/10 bg-[#191520] p-5 space-y-2">
            {(subsQuery.data?.items ?? []).map((s) => (
              <div key={s.id} className="flex justify-between text-sm border-b border-white/5 pb-2">
                <span>
                  {s.planCode} ({s.status})
                </span>
                <span className="text-xs text-[#B8AEBB]">Ends: {s.currentPeriodEnd}</span>
              </div>
            ))}
          </div>
        )}

        {/* 11. NOTIFICATIONS */}
        {section === 'notifications' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-white/10 bg-[#191520] p-5 space-y-3">
              <h3 className="font-semibold">Send Announcement / Campaign</h3>
              <input
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="Campaign Title"
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3 py-2 text-sm"
              />
              <textarea
                value={notifBody}
                onChange={(e) => setNotifBody(e.target.value)}
                placeholder="Notification body..."
                rows={3}
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3 py-2 text-sm"
              />
              <button
                onClick={async () => {
                  await adminFetch('/admin/governance/notifications', {
                    method: 'POST',
                    body: JSON.stringify({
                      title: notifTitle,
                      body: notifBody,
                      sendNow: true,
                    }),
                  });
                  setNotifTitle('');
                  setNotifBody('');
                  queryClient.invalidateQueries({ queryKey: ['admin-notifs'] });
                  showToast('Notification campaign sent.');
                }}
                className="rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-5 py-2 text-xs font-semibold"
              >
                Send Campaign
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#191520] p-5 space-y-3">
              <h3 className="font-semibold">Campaign History</h3>
              {(notifsQuery.data?.items ?? []).map((c) => (
                <div key={c.id} className="border-b border-white/5 pb-2">
                  <p className="text-sm font-semibold">
                    {c.title} ({c.status})
                  </p>
                  <p className="text-xs text-[#B8AEBB]">{c.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 12. ANALYTICS */}
        {section === 'analytics' && analyticsQuery.data && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'DAU', value: analyticsQuery.data.dau },
              { label: 'WAU', value: analyticsQuery.data.wau },
              { label: 'MAU', value: analyticsQuery.data.mau },
              {
                label: 'Profile Completion',
                value: `${analyticsQuery.data.profileCompletionRate}%`,
              },
              { label: 'Active Matches', value: analyticsQuery.data.matchCount },
              {
                label: 'Video Call Success',
                value: `${analyticsQuery.data.videoCallSuccessRate}%`,
              },
              {
                label: 'Subscription Conversion',
                value: `${analyticsQuery.data.subscriptionConversionRate}%`,
              },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-2xl border border-white/10 bg-[#191520] p-4"
              >
                <p className="text-xs text-[#B8AEBB]">{m.label}</p>
                <p className="text-2xl font-bold mt-2">{m.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* 13. ADMIN MANAGEMENT */}
        {section === 'admins' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-white/10 bg-[#191520] p-5 space-y-3">
              <h3 className="font-semibold">Create Admin Account (Super Admin Only)</h3>
              <input
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3 py-2 text-sm"
              />
              <input
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3 py-2 text-sm"
              />
              <input
                type="password"
                value={newAdminPass}
                onChange={(e) => setNewAdminPass(e.target.value)}
                placeholder="Temporary Password"
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3 py-2 text-sm"
              />
              <select
                value={newAdminRole}
                onChange={(e) => setNewAdminRole(e.target.value)}
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3 py-2 text-sm"
              >
                <option value="OPERATIONS_ADMIN">Operations Admin</option>
                <option value="MODERATOR">Moderator</option>
                <option value="SUPPORT_AGENT">Support Agent</option>
                <option value="FINANCE_ADMIN">Finance Admin</option>
                <option value="SUPER_ADMIN">Super Admin</option>
              </select>
              <button
                onClick={async () => {
                  await adminFetch('/admin/users/admins', {
                    method: 'POST',
                    body: JSON.stringify({
                      email: newAdminEmail,
                      fullName: newAdminName,
                      password: newAdminPass,
                      roleCode: newAdminRole,
                    }),
                  });
                  setNewAdminEmail('');
                  setNewAdminName('');
                  setNewAdminPass('');
                  queryClient.invalidateQueries({ queryKey: ['admin-accounts'] });
                  showToast('Admin account created.');
                }}
                className="rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-5 py-2 text-xs font-semibold"
              >
                Create Admin
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#191520] p-5 space-y-2">
              <h3 className="font-semibold mb-2">Admin Roster</h3>
              {(adminsQuery.data?.items ?? []).map((a) => (
                <div
                  key={a.id}
                  className="flex justify-between text-sm border-b border-white/5 pb-2"
                >
                  <div>
                    <p className="font-medium">{a.fullName}</p>
                    <p className="text-xs text-[#B8AEBB]">{a.email}</p>
                  </div>
                  <span className="text-xs text-[#FF7EB3]">
                    {formatRoleLabel(a.role.code)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 14. AUDIT LOGS */}
        {section === 'audit' && (
          <div className="rounded-2xl border border-white/10 bg-[#191520] divide-y divide-white/5">
            {(auditQuery.data?.activities ?? []).map((act) => (
              <div key={act.id} className="p-4 flex justify-between text-sm">
                <div>
                  <span className="font-semibold text-[#FF7EB3]">{act.action}</span>{' '}
                  on {act.targetEntity} by {act.admin.email}
                  {act.reason && (
                    <p className="text-xs text-[#B8AEBB]">Reason: {act.reason}</p>
                  )}
                </div>
                <span className="text-xs text-[#B8AEBB]">{act.createdAt}</span>
              </div>
            ))}
          </div>
        )}

        {/* 15. SETTINGS */}
        {section === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-white/10 bg-[#191520] p-5 space-y-3">
              <h3 className="font-semibold">Update Platform Setting</h3>
              <input
                value={settingKey}
                onChange={(e) => setSettingKey(e.target.value)}
                placeholder="Setting Key"
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3 py-2 text-sm"
              />
              <input
                value={settingValue}
                onChange={(e) => setSettingValue(e.target.value)}
                placeholder="JSON Value"
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3 py-2 text-sm"
              />
              <button
                onClick={async () => {
                  let parsed: unknown = settingValue;
                  try {
                    parsed = JSON.parse(settingValue);
                  } catch {
                    parsed = settingValue;
                  }
                  await adminFetch('/admin/governance/settings', {
                    method: 'PUT',
                    body: JSON.stringify({ key: settingKey, value: parsed }),
                  });
                  queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
                  showToast('Setting saved & audited.');
                }}
                className="rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-5 py-2 text-xs font-semibold"
              >
                Save Setting
              </button>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#191520] p-5 space-y-2">
              <h3 className="font-semibold">Active Settings</h3>
              {(settingsQuery.data?.items ?? []).map((s) => (
                <div key={s.key} className="flex justify-between text-sm border-b border-white/5 pb-2">
                  <span className="font-mono text-xs">{s.key}</span>
                  <span className="text-xs text-[#B8AEBB]">{JSON.stringify(s.value)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Confirmation Dialog */}
        {confirmAction && (
          <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#191520] p-6 space-y-4">
              <h3 className="text-lg font-bold">{confirmAction.title}</h3>
              <input
                value={confirmReason}
                onChange={(e) => setConfirmReason(e.target.value)}
                placeholder="Required audit reason..."
                className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => {
                    setConfirmAction(null);
                    setConfirmReason('');
                  }}
                  className="rounded-xl bg-white/10 px-4 py-2 text-xs"
                >
                  Cancel
                </button>
                <button
                  disabled={confirmReason.trim().length < 3}
                  onClick={async () => {
                    await confirmAction.onConfirm(confirmReason.trim());
                    setConfirmAction(null);
                    setConfirmReason('');
                  }}
                  className="rounded-xl bg-[#FF3D71] px-4 py-2 text-xs font-semibold disabled:opacity-40"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
