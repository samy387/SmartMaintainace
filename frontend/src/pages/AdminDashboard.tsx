import { TrendingUp, Users, Settings, Database, Activity, Trash2, Edit, X, Mail, Phone, User, Shield, Calendar, BarChart3, Clock, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { API_BASE } from '../config/env';
import { getStoredAccessTokenOrNull, getStoredUserEmail } from '../utils/storedSession';
import { InlineLoader } from '../components/ProfessionalLoader';

const ROLE_COLORS: Record<string, string> = {
  Admin: 'from-red-500 to-orange-500',
  Supervisor: 'from-blue-500 to-cyan-500',
  Maintenance: 'from-purple-500 to-violet-500',
  Operator: 'from-green-500 to-emerald-500',
  'Data Analyst': 'from-yellow-500 to-amber-500',
};
const ROLE_TAGS: Record<string, string> = {
  Admin: 'bg-red-500/15 text-red-300 border-red-500/30',
  Supervisor: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  Maintenance: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  Operator: 'bg-green-500/15 text-green-300 border-green-500/30',
  'Data Analyst': 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
};

function UserDrawer({ user, onClose, onRoleChange, onDelete, isCurrentUser }: {
  user: any; onClose: () => void; onRoleChange: (id: string, role: string) => void; onDelete: (id: string) => void; isCurrentUser: boolean;
}) {
  const [newRole, setNewRole] = useState(user.role);
  const grad = ROLE_COLORS[user.role] || ROLE_COLORS['Operator'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}>
      <div
        className="w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl"
        style={{ background: 'linear-gradient(160deg, #0f0a28, #080518)', border: '1px solid rgba(139,92,246,0.25)' }}
      >
        {/* Banner */}
        <div className={`h-24 bg-gradient-to-r ${grad} relative`}>
          <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/30 flex items-center justify-center text-white hover:bg-black/50 transition">
            <X size={16} />
          </button>
          {isCurrentUser && (
            <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-[11px] font-bold bg-white/20 text-white border border-white/30">
              ● You (Online)
            </span>
          )}
        </div>

        {/* Avatar */}
        <div className="px-8 -mt-10 pb-6">
          <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${grad} flex items-center justify-center text-2xl font-black text-white shadow-xl border-4 border-slate-900 mb-4`}>
            {(user.full_name || user.email || '?').charAt(0).toUpperCase()}
          </div>

          <h2 className="text-2xl font-black text-white">{user.full_name || 'Unnamed User'}</h2>
          <p className="text-slate-400 text-sm mt-0.5">{user.email}</p>

          {/* Info grid */}
          <div className="grid grid-cols-2 gap-3 mt-6">
            {[
              { icon: <Mail size={14} />, label: 'Email', value: user.email },
              { icon: <Phone size={14} />, label: 'Phone', value: user.phone_number || '—' },
              { icon: <Shield size={14} />, label: 'Role', value: user.role || '—' },
              { icon: <Calendar size={14} />, label: 'Joined', value: user.created_at ? new Date(user.created_at).toLocaleDateString() : '—' },
              { icon: <User size={14} />, label: 'User ID', value: user.id?.slice(0, 8) + '…' },
              { icon: <Clock size={14} />, label: 'Last Active', value: 'Recently' },
            ].map(row => (
              <div key={row.label} className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold uppercase tracking-wider mb-1">
                  {row.icon}{row.label}
                </div>
                <p className="text-white text-sm font-medium truncate">{row.value}</p>
              </div>
            ))}
          </div>

          {/* Role changer */}
          {!isCurrentUser && (
            <div className="mt-5 space-y-3">
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Change Role</p>
              <div className="flex gap-2">
                <select
                  value={newRole}
                  onChange={e => setNewRole(e.target.value)}
                  className="flex-1 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
                >
                  {['Admin', 'Supervisor', 'Maintenance', 'Operator', 'Data Analyst'].map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <button
                  onClick={() => { onRoleChange(user.id, newRole); onClose(); }}
                  className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-90 transition"
                >
                  Apply
                </button>
              </div>

              <button
                onClick={() => { onDelete(user.id); onClose(); }}
                className="w-full py-2.5 rounded-xl text-red-400 text-sm font-semibold border border-red-500/20 hover:bg-red-500/10 transition"
              >
                Delete User Account
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { theme, t } = useAppContext();
  const isDark = theme === 'dark';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)';
  const textPrimary = isDark ? '#e2e8f0' : '#0f172a';
  const textMuted = isDark ? '#64748b' : '#64748b';
  const [activeTab, setActiveTab] = useState('users');
  const [usersList, setUsersList] = useState<any[]>([]);
  const [machinesList, setMachinesList] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentEmail, setCurrentEmail] = useState('');

  const getToken = () => getStoredAccessTokenOrNull();

  useEffect(() => {
    setCurrentEmail(getStoredUserEmail());
  }, []);

  const fetchUsers = async (token: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/users`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      if (data.users) setUsersList(data.users);
    } catch (e) { console.error(e); }
  };

  const fetchMachines = async (token: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/machines`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      if (data.machines) setMachinesList(data.machines);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    if (activeTab === 'users') fetchUsers(token).finally(() => setLoading(false));
    else if (activeTab === 'equipment') fetchMachines(token).finally(() => setLoading(false));
    else setLoading(false);
  }, [activeTab]);

  const handleDeleteUser = async (id: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this user?')) return;
    const token = getToken();
    await fetch(`${API_BASE}/api/users/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    fetchUsers(token!);
  };

  const handleChangeRole = async (id: string, role: string) => {
    const token = getToken();
    await fetch(`${API_BASE}/api/users/${id}`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    fetchUsers(token!);
  };

  const handleResetSystem = async () => {
    if (!window.confirm('CRITICAL ACTION: Are you sure you want to PERMANENTLY WIPE ALL industrial reports and telemetry from the database? This cannot be undone.')) return;
    
    const token = getToken();
    try {
      const res = await fetch(`${API_BASE}/api/admin/reset_system`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        setMachinesList([]);
      } else {
        alert("Reset failed: " + data.detail);
      }
    } catch (e: any) {
      alert("Error calling reset: " + e.message);
    }
  };

  const tabs = [
    { id: 'users', label: 'User Management', icon: <Users size={20} />, color: 'text-blue-400' },
    { id: 'equipment', label: 'Equipment Overview', icon: <Database size={20} />, color: 'text-green-400' },
    { id: 'settings', label: 'System Settings', icon: <Settings size={20} />, color: 'text-orange-400' },
  ];

  return (
    <div className="min-h-screen p-8" style={{ background: 'var(--bg-primary)' }}>

      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 rounded-2xl p-5" style={{ background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(67,56,202,0.05)', border: isDark ? '1px solid rgba(255,255,255,0.07)' : '1px solid rgba(67,56,202,0.15)', backdropFilter: 'blur(16px)' }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center shadow-lg">
            <TrendingUp size={20} className="text-white" />
          </div>
          <div>
            <h1 className={`text-xl font-black ${isDark ? 'bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent' : 'text-[#4338ca]'}`}>Admin Command Center</h1>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Full platform control & management</p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Search bar */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users, equipment, settings..."
              className="pl-9 pr-8 py-2 rounded-xl text-sm outline-none w-64"
              style={{
                background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.9)',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                color: isDark ? '#e2e8f0' : '#0f172a',
              }}
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: isDark ? '#64748b' : '#6366f1' }} />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs px-1.5 py-0.5 rounded"
                style={{ background: 'rgba(239,68,68,0.2)', color: '#ef4444' }}
              >
                ×
              </button>
            )}
          </div>
          <button
            onClick={() => { const t = getToken(); if (t) fetchUsers(t); }}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${isDark ? 'text-purple-300 hover:bg-purple-500/10 border-purple-500/30' : 'text-purple-700 hover:bg-purple-100 border-purple-200'}`}
            style={{ border: '1px solid' }}
          >
            Refresh Data
          </button>
        </div>
      </header>

      {/* Tab cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="p-6 rounded-2xl text-left transition-all duration-300 hover:-translate-y-1"
            style={{
              background: activeTab === tab.id ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.03)',
              border: activeTab === tab.id ? '1px solid rgba(139,92,246,0.4)' : '1px solid rgba(255,255,255,0.07)',
              backdropFilter: 'blur(12px)',
            }}
          >
            <span className={`${tab.color} mb-4 block`}>{tab.icon}</span>
            <h2 className={`text-base font-bold mb-1 ${isDark ? 'text-white' : 'text-[#4338ca]'}`}>{tab.label}</h2>
            <div className={`h-0.5 w-8 rounded-full bg-gradient-to-r ${activeTab === tab.id ? 'from-purple-500 to-pink-500 opacity-100' : 'opacity-0'} transition-all duration-300`} />
          </button>
        ))}
      </div>

      {/* Content panel */}
      <div className="rounded-2xl p-6 min-h-96" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', backdropFilter: 'blur(12px)' }}>
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <InlineLoader text="Loading..." />
          </div>
        ) : (
          <>
            {/* ── Users Tab ── */}
            {activeTab === 'users' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Registered Users <span className="text-slate-500 text-base font-normal ml-1">({usersList.length})</span></h2>
                </div>

                {usersList.length === 0 ? (
                  <p className="text-slate-500 text-center mt-10">No users found in the system.</p>
                ) : (
                  <div className="space-y-3">
                    {usersList.map(u => {
                      const isCurrent = u.email === currentEmail;
                      const grad = ROLE_COLORS[u.role] || ROLE_COLORS['Operator'];
                      const tag = ROLE_TAGS[u.role] || ROLE_TAGS['Operator'];
                      return (
                        <div
                          key={u.id}
                          onClick={() => setSelectedUser(u)}
                          className="flex items-center gap-4 px-5 py-4 rounded-xl cursor-pointer transition-all duration-200 hover:-translate-y-0.5 group"
                          style={{
                            background: isCurrent ? 'rgba(139,92,246,0.1)' : 'rgba(255,255,255,0.03)',
                            border: isCurrent ? '1px solid rgba(139,92,246,0.35)' : '1px solid rgba(255,255,255,0.06)',
                          }}
                        >
                          {/* Avatar */}
                          <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${grad} flex items-center justify-center text-base font-black text-white shadow-md flex-shrink-0`}>
                            {(u.full_name || u.email || '?').charAt(0).toUpperCase()}
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`${isDark ? 'text-white' : 'text-slate-900'} font-bold text-sm truncate`}>{u.full_name || '—'}</span>
                              {isCurrent && <span className="text-[10px] bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded-full font-bold">You</span>}
                            </div>
                            <p className="text-slate-500 text-xs truncate">{u.email}</p>
                          </div>

                          {/* Phone */}
                          <div className="hidden md:block text-slate-500 text-xs flex-shrink-0">{u.phone_number || '—'}</div>

                          {/* Role badge */}
                          <span className={`px-3 py-1 rounded-full text-[11px] font-bold border flex-shrink-0 ${tag}`}>{u.role}</span>

                          {/* Actions */}
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" onClick={e => e.stopPropagation()}>
                            <button onClick={() => setSelectedUser(u)} className="p-1.5 rounded-lg text-blue-400 hover:bg-blue-500/10 transition"><Edit size={15} /></button>
                            {!isCurrent && <button onClick={() => handleDeleteUser(u.id)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 transition"><Trash2 size={15} /></button>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ── Equipment Tab ── */}
            {activeTab === 'equipment' && (
              <div>
                <h2 className="text-xl font-bold text-white mb-6">Active Machinery Fleet</h2>
                {machinesList.length === 0 ? (
                  <p className="text-slate-400 text-center mt-10">No machine data uploaded yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {machinesList.map((m, idx) => (
                      <div key={idx} className="rounded-2xl p-5 group hover:-translate-y-1 transition-all duration-200 overflow-hidden relative" style={{ background: isDark ? 'rgba(34,197,94,0.05)' : 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)' }}>
                        <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-10 transition"><Activity className="w-20 h-20 text-green-400" /></div>
                        <h3 className={`text-base font-bold mb-1 truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{m.system_id.replace('.csv', '')}</h3>
                        <p className="text-xs text-slate-500 mb-4">Last report: {new Date(m.created_at).toLocaleString()}</p>
                        <button onClick={() => navigate(`/machine/${m.system_id}`)} className="w-full py-2 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-green-600 to-emerald-600 hover:opacity-90 transition">
                          View Report →
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Settings Tab ── */}
            {activeTab === 'settings' && (
              <div>
                <h2 className={`text-xl font-bold mb-6 ${isDark ? 'text-white' : 'text-slate-900'}`}>Global Configuration</h2>
                <p className="text-slate-400 text-sm mb-6">These settings apply platform-wide to the Predictive AI pipeline.</p>
                <div className="space-y-4 max-w-lg">
                  {[
                    'Auto-generate detailed PDF on CSV upload',
                    'Calculate RUL (Remaining Useful Life) tracking',
                    'Enable Strict Realtime Polling (every 5 seconds)',
                    'Send email alerts on critical anomaly detection',
                  ].map(label => (
                    <label key={label} className="flex items-center gap-3 group cursor-pointer">
                      <div className="w-10 h-6 rounded-full bg-purple-600 flex items-center transition-all duration-200 px-0.5">
                        <div className="w-5 h-5 rounded-full bg-white shadow-md translate-x-4 transition-transform" />
                      </div>
                      <span className="text-slate-300 text-sm group-hover:text-white transition-colors">{label}</span>
                    </label>
                  ))}
                  
                  <div className="mt-12 pt-8 border-t border-red-500/20">
                    <h3 className="text-red-400 font-bold mb-2 flex items-center gap-2 uppercase tracking-widest text-xs">
                       <Shield size={14} /> Master Reset Suite
                    </h3>
                    <p className="text-slate-500 text-xs mb-4 leading-relaxed">
                       This action will permanently purge all telemetry rows and diagnostic reports from the database. 
                       <br/><b className="text-red-400 text-[10px]">CAUTION: THIS OPERATION CANNOT BE UNDONE.</b>
                    </p>
                    <button 
                      onClick={handleResetSystem}
                      className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-sm transition-all shadow-lg hover:shadow-red-500/20 flex items-center gap-2"
                    >
                      <Trash2 size={18} />
                      Wipe All Industrial Data
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* User Profile Drawer */}
      {selectedUser && (
        <UserDrawer
          user={selectedUser}
          isCurrentUser={selectedUser.email === currentEmail}
          onClose={() => setSelectedUser(null)}
          onRoleChange={handleChangeRole}
          onDelete={handleDeleteUser}
        />
      )}
    </div>
  );
}
