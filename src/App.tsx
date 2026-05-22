import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  Sparkles, 
  X, 
  CheckCircle,
  AlertOctagon,
  Flame,
  KeyRound,
  Inbox,
  RefreshCcw,
  Menu
} from 'lucide-react';

import { 
  Ticket, 
  PerformanceMetric, 
  SlaPolicy, 
  FreshdeskConnection, 
  AuditLog, 
  Notification, 
  Role,
  TicketPriority,
  TicketStatus,
  User
} from './types';

// Component imports
import Sidebar from './components/Sidebar';
import KPICards from './components/KPICards';
import DashboardView from './components/DashboardView';
import PerformanceView from './components/PerformanceView';
import SlaSettingsView from './components/SlaSettingsView';
import FreshdeskSettingsView from './components/FreshdeskSettingsView';
import AuditsView from './components/AuditsView';
import ReportsView from './components/ReportsView';
import AddAgentView from './components/AddAgentView';
import FollowupsView from './components/FollowupsView';

export default function App() {
  // ZED's HUB Unlock Authentication Lock State
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    return localStorage.getItem('zeds_hub_unlocked') === 'true';
  });
  const [loginError, setLoginError] = useState<string>('');

  const handleUnlock = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanPw = passwordInput.trim();
    if (cleanPw === 'Silent Killer' || cleanPw.toUpperCase() === 'SILENT KILLER') {
      setIsUnlocked(true);
      localStorage.setItem('zeds_hub_unlocked', 'true');
      setLoginError('');
      // Trigger data pull immediately upon successful validation
      fetchAllData();
    } else {
      setLoginError('Access Denied: Invalid Security Cipher.');
    }
  };

  const handleLogoutHandler = () => {
    setIsUnlocked(false);
    localStorage.removeItem('zeds_hub_unlocked');
    setPasswordInput('');
  };

  // Tab Routing
  const [currentTab, setTab] = useState<string>('dashboard');
  const [activeRole, setActiveRole] = useState<Role>('SUPER_ADMIN');

  // Core Data States
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetric[]>([]);
  const [slaPolicies, setSlaPolicies] = useState<SlaPolicy[]>([]);
  const [connection, setConnection] = useState<FreshdeskConnection>({ id: "fc-1", domain: "enterprisehelp.freshdesk.com", status: "CONNECTED" });
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('ALL');

  // Telemetry loading states
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [aiSummaryMap, setAiSummaryMap] = useState<Record<string, { burnoutRiskScore: number; riskCategory: string; productivityScore: number; recommendation: string; loading?: boolean }>>({});

  // Elegant Notification Center panel toggle
  const [showNotifPanel, setShowNotifPanel] = useState<boolean>(false);

  // Elegant Toast alerting queue
  const [toast, setToast] = useState<{ id: string; type: 'success' | 'info' | 'error'; message: string } | null>(null);
  
  // Dynamic sync progress registry for dynamic toasts
  const [syncProgress, setSyncProgress] = useState<{ percentage: number; status: string; active: boolean } | null>(null);

  // Sidebar collapsible state
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  const triggerToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ id: Math.random().toString(), type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Pull operational metrics & tickets from node server
  const fetchAllData = async () => {
    try {
      const [ticketsRes, metricsRes, slaRes, connRes, notifRes, auditRes, usersRes] = await Promise.all([
        fetch('/api/tickets'),
        fetch('/api/performance'),
        fetch('/api/sla-policies'),
        fetch('/api/freshdesk/connection'),
        fetch('/api/notifications'),
        fetch('/api/audit-logs'),
        fetch('/api/users')
      ]);

      if (ticketsRes.ok) setTickets(await ticketsRes.json());
      if (metricsRes.ok) setPerformanceMetrics(await metricsRes.json());
      if (slaRes.ok) setSlaPolicies(await slaRes.json());
      if (connRes.ok) setConnection(await connRes.json());
      if (notifRes.ok) setNotifications(await notifRes.json());
      if (auditRes.ok) setAuditLogs(await auditRes.json());
      if (usersRes.ok) setUsersList(await usersRes.json());

    } catch (err) {
      console.error("OpsPulse database pull failed", err);
      triggerToast("Error pulls operational state. Database sandbox offline.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
    // Automatic refresh interval mapping background processes
    const timer = setInterval(fetchAllData, 15000);
    return () => clearInterval(timer);
  }, []);

  // Sync Freshdesk simulation/live pipeline with dynamic percentages progress
  const handleBulkSync = async () => {
    setSyncing(true);
    setSyncProgress({ percentage: 0, status: "Starting Freshdesk background synchronization crawl...", active: true });
    setToast({ id: 'sync-toast', type: 'info', message: "Syncing: 0% - Handshaking..." });

    // Set up non-blocking progress status polling
    const progressInterval = setInterval(async () => {
      try {
        const statusRes = await fetch('/api/tickets/sync-status');
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          if (statusData.success && statusData.syncProgress) {
            const prog = statusData.syncProgress;
            setSyncProgress(prog);
            setToast({
              id: 'sync-toast',
              type: 'info',
              message: `Syncing: ${prog.percentage}% - ${prog.status}`
            });
          }
        }
      } catch (pollErr) {
        console.error("Error polling sync status:", pollErr);
      }
    }, 250);

    try {
      const res = await fetch('/api/tickets/bulk-sync', { method: 'POST' });
      const data = await res.json();
      
      clearInterval(progressInterval);
      setSyncProgress(null);
      setToast(null);

      if (data.success) {
        triggerToast(data.message, "success");
        fetchAllData();
      } else {
        throw new Error(data.error || data.message || "Integration endpoint fail");
      }
    } catch (err: any) {
      clearInterval(progressInterval);
      setSyncProgress(null);
      setToast(null);
      triggerToast(err.message || "Failed syncing cases", "error");
    } finally {
      setSyncing(false);
    }
  };

  // Connect Freshdesk with domain credentials
  const handleConnectFreshdesk = async (domain: string, apiKey: string) => {
    try {
      const res = await fetch('/api/freshdesk/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain, apiKey })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        triggerToast("Credentials verified. Handshake verified successfully!", "success");
        fetchAllData();
        return { success: true, message: data.message };
      } else {
        triggerToast(data.error || "HANDSHAKE FAILED", "error");
        return { success: false, message: data.message || data.error || "Credentials testing failed." };
      }
    } catch (err: any) {
      triggerToast(err.message || " HANDSHAKE FAILED", "error");
      return { success: false, message: err.message };
    }
  };

  // Add/Ingest Simulated ticket to evaluate SLA breaches
  const handleAddTicket = async (subject: string, priority: TicketPriority, groupName: string, assigneeId: string, status: TicketStatus, organisation?: string) => {
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, priority, groupName, assigneeId, status, organisation })
      });
      const data = await res.json();
      if (data.success) {
        triggerToast(`Ticket #${data.ticket.freshdeskId} successfully ingested to queue!`, "success");
        fetchAllData();
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      triggerToast(err.message || "Ticket feed ingest failed", "error");
    }
  };

  const handleUpdateTicket = async (id: string, updates: { status?: TicketStatus; priority?: TicketPriority; assigneeId?: string }) => {
    try {
      const res = await fetch(`/api/tickets/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data.success) {
        triggerToast(`Ticket #${data.ticket.freshdeskId || id} successfully modified!`, "success");
        fetchAllData();
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      triggerToast(err.message || "Ticket status change failed", "error");
    }
  };

  // Save Severity priority configuration rules to database
  const handleSaveSlaPolicy = async (policy: { priority: TicketPriority; firstResponseTargetMinutes: number; resolutionTargetMinutes: number; isActive: boolean }) => {
    try {
      const res = await fetch('/api/sla-policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(policy)
      });
      const data = await res.json();
      if (data.success) {
        triggerToast(`SLA severity thresholds updated for ${policy.priority}!`, "success");
        fetchAllData();
      } else {
        throw new Error(data.error || "Policy change refused");
      }
    } catch (err: any) {
      triggerToast(err.message, "error");
      throw err;
    }
  };

  // Save/Update individual agent API key for admin monitoring
  const handleUpdateUserApiKey = async (userId: string, key: string) => {
    try {
      const user = usersList.find(u => u.id === userId);
      if (!user) {
        triggerToast("Target user not found", "error");
        return;
      }
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...user, apiKey: key })
      });
      const data = await res.json();
      if (data.success) {
        triggerToast(`Saved Freshdesk credentials for agent: ${user.name}!`, "success");
        fetchAllData();
      } else {
        throw new Error(data.error || "Could not write credential payload.");
      }
    } catch (err: any) {
      triggerToast(err.message || "Failed saving credentials update", "error");
    }
  };

  // Add new agent with Freshdesk API Key for admin monitoring
  const handleAddAgent = async (name: string, email: string, role: string, teamId: string, apiKey: string) => {
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          role,
          teamId,
          apiKey,
          status: 'ACTIVE'
        })
      });
      const data = await res.json();
      if (data.success) {
        triggerToast(`Persisted agent node: ${name}!`, "success");
        fetchAllData();
      } else {
        throw new Error(data.error || "Endpoint refused to commission agent node.");
      }
    } catch (err: any) {
      triggerToast(err.message || "Failed saving agent roster node", "error");
      throw err;
    }
  };

  // Trigger server-side AI cognitive diagnosis
  const handleTriggerAiDiagnosis = async (agentId: string) => {
    // Set loading
    setAiSummaryMap(prev => ({
      ...prev,
      [agentId]: { ...prev[agentId], loading: true, burnoutRiskScore: 0, riskCategory: 'LOW', productivityScore: 0, recommendation: '' }
    }));

    try {
      const res = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId })
      });
      const data = await res.json();
      
      if (res.ok && data.success) {
        setAiSummaryMap(prev => ({
          ...prev,
          [agentId]: { ...data.data, loading: false }
        }));
        triggerToast("Gemini intelligence report generated!", "success");
        // Update audits to log success
        fetchAllData();
      } else {
        throw new Error("Failed to process Gemini insights");
      }
    } catch (err: any) {
      triggerToast("AI server lookup failed, running offline rule fallbacks instead.", "info");
      setAiSummaryMap(prev => ({
        ...prev,
        [agentId]: { 
          burnoutRiskScore: 65, 
          riskCategory: 'WARNING', 
          productivityScore: 70, 
          recommendation: "EMERGENCY FALLBACK: Core operational trends suggest workload rebalancing is required. Reduce active High Priority ticketing limits to prevent employee churn.", 
          loading: false 
        }
      }));
    }
  };

  // Mark alerts read
  const handleMarkRead = async (notifId: string) => {
    try {
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: notifId })
      });
      fetchAllData();
    } catch (err) {
      console.error(err);
    }
  };

  const agentsList = performanceMetrics.map(m => ({ id: m.userId, name: m.userName, role: 'Agent' }));
  const unreadNotifications = notifications.filter(n => !n.isRead);

  // Dynamic user context resolution based on user list and permission role
  const currentAdmin = usersList.find(u => u.id === 'u-1' || u.role === 'SUPER_ADMIN' || u.email === 'zedcategory@gmail.com');
  const displayName = currentAdmin ? currentAdmin.name : 'ZED (Admin)';
  const displayEmail = currentAdmin ? currentAdmin.email : 'zedcategory@gmail.com';
  const cleanInitialsName = displayName.replace(/\s*\(.*?\)\s*/g, ''); 
  const displayInitials = cleanInitialsName.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase() || 'ZD';

  if (!isUnlocked) {
    return (
      <div id="zeds-hub-gate" className="flex min-h-screen items-center justify-center bg-transparent font-sans text-slate-800 p-6 selection:bg-indigo-550 selection:text-white relative">
        {toast && (
          <div id="opspulse-toast" className="fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4.5 py-3.5 glass-panel text-slate-850 rounded-xl shadow-2xl animate-slideLeft font-sans">
            {toast.type === 'success' && <CheckCircle className="w-4.5 h-4.5 text-emerald-600" />}
            {toast.type === 'info' && <Sparkles className="w-4.5 h-4.5 text-indigo-505" />}
            {toast.type === 'error' && <AlertOctagon className="w-4.5 h-4.5 text-rose-600" />}
            <span className="text-xs font-semibold tracking-wide">{toast.message}</span>
          </div>
        )}

        {/* Dynamic background mesh blur glowing lights */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-[450px] h-[450px] rounded-full bg-indigo-500/5 blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] rounded-full bg-blue-600/5 blur-3xl pointer-events-none"></div>
        </div>

        <div className="w-full max-w-sm glass-panel p-7 relative z-10">
          <div className="flex flex-col items-center text-center">
            
            <div className="w-14 h-14 rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-605 flex items-center justify-center text-white mb-5 border border-indigo-400 shadow-[0_4px_12px_rgba(99,102,241,0.2)] animate-pulse">
              <KeyRound className="w-6 h-6 text-white stroke-[2.5]" />
            </div>

            <span className="text-[9px] bg-indigo-500/10 text-indigo-600 font-bold font-mono px-2.5 py-0.5 rounded-full uppercase tracking-wider mb-2 border border-indigo-500/20">
              Clearance Guard Queue
            </span>
            
            <h1 className="text-xl font-black text-slate-800 tracking-widest uppercase font-sans">
              ZED's HUB
            </h1>
            <p className="text-[10px] text-slate-500 tracking-wider font-mono uppercase mt-0.5">
              Secure Session Segment
            </p>

            <div className="w-full border-t border-slate-205 my-5"></div>

            <form onSubmit={handleUnlock} className="w-full space-y-4">
              
              <div className="space-y-1.5 text-left font-sans">
                <label htmlFor="clearance-key" className="text-[10px] font-bold text-slate-550 tracking-wider uppercase font-mono">
                  Clearance Password
                </label>
                <input
                  id="clearance-key"
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (loginError) setLoginError('');
                  }}
                  autoFocus
                  placeholder="ENTER ACCESS CIPHER..."
                  className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-4 py-3.5 text-xs text-slate-800 font-mono text-center tracking-widest placeholder:text-slate-400 placeholder:font-sans placeholder:tracking-normal outline-none transition shadow-xs"
                />
              </div>

              {loginError && (
                <div className="text-rose-600 text-[10px] font-mono leading-relaxed rounded-lg bg-rose-500/10 border border-rose-500/20 py-2 px-3 text-left">
                  Refused: {loginError}
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest py-3.5 rounded-xl border-y border-indigo-500/20 transition active:scale-95 shadow-md cursor-pointer font-sans"
              >
                Unlock Dispatch
              </button>

            </form>

            <p className="text-[9px] text-slate-450 font-mono mt-6">
              Clearance Identity: AUTHORIZED READ REQUIRED
            </p>

          </div>
        </div>

      </div>
    );
  }

  return (
    <div id="opspulse-application-frame" className="flex h-screen bg-transparent text-slate-800 overflow-hidden font-sans antialiased relative">
      
      {/* Soft light-themed ambient mesh gradients */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[5%] left-[20%] w-[550px] h-[550px] rounded-full bg-indigo-500/5 blur-[130px]" />
        <div className="absolute bottom-[10%] right-[10%] w-[650px] h-[650px] rounded-full bg-sky-500/5 blur-[150px]" />
        <div className="absolute top-[35%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[750px] h-[750px] rounded-full bg-indigo-550/5 blur-[160px]" />
      </div>

      {/* Toast Feed alerts wrapper */}
      {toast && (
        <div id="opspulse-toast" className="fixed top-5 right-5 z-50 flex flex-col gap-2 px-4.5 py-3.5 bg-white border border-slate-200 text-slate-800 rounded-xl shadow-2xl animate-slideLeft min-w-[320px] max-w-[420px]">
          <div className="flex items-center gap-2.5">
            {toast.type === 'success' && <CheckCircle className="w-4.5 h-4.5 text-emerald-600 font-sans" />}
            {toast.type === 'info' && <Sparkles className="w-4.5 h-4.5 text-indigo-500 font-sans" />}
            {toast.type === 'error' && <AlertOctagon className="w-4.5 h-4.5 text-rose-600 font-sans" />}
            <span className="text-xs font-bold tracking-wide font-sans truncate">{toast.message}</span>
          </div>
          {toast.id === 'sync-toast' && syncProgress && (
            <div className="w-full bg-slate-150 h-1.5 rounded-full overflow-hidden mt-1">
              <div 
                className="bg-indigo-600 h-full transition-all duration-200"
                style={{ width: `${syncProgress.percentage}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Global Sidebar Controller navigation */}
      <Sidebar 
        currentTab={currentTab} 
        setTab={setTab} 
        activeRole={activeRole} 
        setActiveRole={setActiveRole}
        notificationsCount={unreadNotifications.length}
        triggerSync={handleBulkSync}
        syncing={syncing}
        fdDomain={connection.domain}
        onLogout={handleLogoutHandler}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />

      {/* Primary Workspace shell container - automatically collapses sidebar on active interaction */}
      <main 
        onClickCapture={() => {
          if (!sidebarCollapsed) {
            setSidebarCollapsed(true);
          }
        }}
        className="flex-1 flex flex-col h-screen overflow-hidden z-10 relative"
      >
        
        {/* Header toolbar */}
        <header className="h-16 border-b border-slate-200 bg-white/90 backdrop-blur-md px-6 shrink-0 flex items-center justify-between z-10 text-slate-800">
          <div className="flex items-center gap-3">
            {sidebarCollapsed && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSidebarCollapsed(false);
                }}
                className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-505 hover:text-slate-800 transition active:scale-90 mr-1 animate-fadeIn cursor-pointer"
                title="Expand sidebar"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}
            <div>
              <h2 className="text-sm font-bold text-slate-800 tracking-tight leading-none uppercase font-sans">
                {currentTab === 'dashboard' && `Operations KPI Command — ${displayName}`}
                {currentTab === 'add-agent' && 'Commission Support Roster Profile'}
                {currentTab === 'performance' && 'Employee Productivity & Stress Insights'}
                {currentTab === 'sla' && 'SLA Policy Configuration'}
                {currentTab === 'freshdesk' && 'Freshdesk API Integration Setup'}
                {currentTab === 'reports' && 'Custom Reports Compiled Hub'}
                {currentTab === 'audits' && 'Immutable Event Audits Archive'}
              </h2>
              <p className="text-[10px] text-slate-500 mt-0.5 font-mono">
                Role Permission Context: <span className="font-extrabold text-indigo-600 font-sans">{activeRole}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            
            {/* Dynamic Status Badges showing sandbox configurations and keys */}
            <div className="hidden sm:flex items-center gap-2 text-xs font-mono">
              <div className="flex items-center gap-1 bg-indigo-50 text-indigo-600 px-2 py-0.8 rounded border border-indigo-100">
                <KeyRound className="w-3" />
                <span>SERVER-SIDE GEMINI</span>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 text-slate-600 px-2 py-0.8 rounded border border-slate-200">
                <Inbox className="w-3" />
                <span>FRESHDESK v2</span>
              </div>
            </div>

            {/* Notification alert bells */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifPanel(!showNotifPanel)}
                id="btn-alerts-toggle"
                className="p-2 text-slate-500 hover:text-slate-850 transition bg-slate-50 border border-slate-200 rounded-lg relative active:scale-95 cursor-pointer"
              >
                <Bell className="w-4.5 h-4.5" />
                {unreadNotifications.length > 0 && (
                  <span className="w-2.5 h-2.5 bg-indigo-650 border border-white rounded-full absolute -top-0.5 -right-0.5 animate-bounce shadow"></span>
                )}
              </button>

              {/* Alerts Drawer Panel dropdown */}
              {showNotifPanel && (
                <div id="alerts-drawer-dropdown" className="absolute right-0 mt-2 w-80 glass-panel p-4 shrink-0 space-y-3 z-50 text-slate-800">
                  <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                    <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono">Active Incident Feeds</h5>
                    <button onClick={() => setShowNotifPanel(false)} className="text-slate-500 hover:text-slate-800 cursor-pointer">
                      <X className="w-4" />
                    </button>
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {unreadNotifications.map(n => (
                      <div key={n.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1 relative group">
                        <div className="flex justify-between font-bold text-slate-700 border-b border-dashed border-slate-200 pb-1 pr-4">
                          <span>{n.title}</span>
                          <span className="text-[9px] font-mono font-medium text-slate-450">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-slate-605 text-[11px] leading-snug">{n.message}</p>
                        
                        <button
                          onClick={() => handleMarkRead(n.id)}
                          className="absolute right-2 top-2 p-0.5 text-slate-400 hover:text-indigo-600 max-h-4 text-[10px] font-bold cursor-pointer"
                          title="Dismiss"
                        >
                          <X className="w-3" />
                        </button>
                      </div>
                    ))}

                    {unreadNotifications.length === 0 && (
                      <p className="text-center text-xs text-slate-500 font-mono py-6">All alert incidents cleared.</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Simulated account profile badge */}
            <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-indigo-605 text-white flex items-center justify-center font-bold text-sm tracking-wide shrink-0 shadow-sm">
                {displayInitials}
              </div>
              <div className="hidden md:block leading-none text-left">
                <p className="text-xs font-bold text-slate-800">{displayName}</p>
                <p className="text-[10px] font-mono text-slate-500">{displayEmail}</p>
              </div>
            </div>

          </div>
        </header>

        {/* Loading overlay screen */}
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center space-y-3 bg-white text-slate-500 font-mono text-xs">
            <RefreshCcw className="w-10 h-10 animate-spin text-indigo-600" />
            <p className="font-semibold text-slate-800">Loading Enterprise state...</p>
            <p className="text-[10px] text-slate-400">Validating port heartbeats and database synchronizations</p>
          </div>
        ) : (
          /* Client scroll wrapper */
          <div className="flex-1 p-6 overflow-y-auto space-y-6">
            
            {/* Display KPI Cards on top if the active tab is dashboard */}
            {currentTab === 'dashboard' && (() => {
              const activeTickets = selectedAgentId === 'ALL' 
                ? tickets 
                : (selectedAgentId === 'UNASSIGNED'
                  ? tickets.filter(t => !t.assigneeId || t.assigneeId === '' || t.assigneeId === 'unassigned')
                  : tickets.filter(t => t.assigneeId === selectedAgentId));
              const activeMetrics = selectedAgentId === 'ALL' 
                ? performanceMetrics 
                : (selectedAgentId === 'UNASSIGNED' ? [] : performanceMetrics.filter(m => m.userId === selectedAgentId));
              return (
                <KPICards 
                   tickets={activeTickets} 
                   performanceMetrics={activeMetrics} 
                />
              );
            })()}

            {/* RBAC Route guard warning if employee clicks prohibited screens */}
            {currentTab !== 'dashboard' && activeRole === 'EMPLOYEE' ? (
              <div className="p-8 text-center bg-white border border-rose-105 rounded-xl border-dashed max-w-lg mx-auto space-y-3 shadow-md">
                <AlertOctagon className="w-12 h-12 text-rose-500 mx-auto animate-bounce" />
                <h4 className="text-sm font-bold text-slate-800 uppercase tracking-widest font-mono">Access Authorization Forbidden</h4>
                <p className="text-xs text-slate-500 font-medium">
                  The requested screen requires Super Admin, Operations Manager, or Team Leader role access rights. Your active authenticated SSO Clerk session (Employee) has bypass restrictions.
                </p>
                <button
                  onClick={() => setTab('dashboard')}
                  className="px-4 py-2 bg-slate-900 text-white text-xs rounded-lg hover:bg-slate-800 transition font-bold"
                >
                  Return to allowed Dashboard
                </button>
              </div>
            ) : (
              /* TAB RENDERS */
              <div id="tab-canvas-view">
                {currentTab === 'dashboard' && (
                  <DashboardView 
                    tickets={tickets} 
                    agents={usersList} 
                    onAddTicket={handleAddTicket} 
                    onUpdateTicket={handleUpdateTicket}
                    triggerSync={handleBulkSync}
                    onUpdateAgentApiKey={handleUpdateUserApiKey}
                    onAddAgent={handleAddAgent}
                    activeRole={activeRole}
                    selectedAgentId={selectedAgentId}
                    setSelectedAgentId={setSelectedAgentId}
                  />
                )}

                {currentTab === 'followups' && (
                  <FollowupsView 
                    tickets={tickets} 
                    agents={usersList} 
                    activeRole={activeRole}
                    onUpdateTicket={handleUpdateTicket}
                    triggerSync={handleBulkSync}
                    syncing={syncing}
                  />
                )}

                {currentTab === 'add-agent' && (
                  <AddAgentView 
                    onAddAgent={handleAddAgent}
                    triggerSync={handleBulkSync}
                  />
                )}

                {currentTab === 'performance' && (
                  <PerformanceView 
                    performanceMetrics={performanceMetrics} 
                    agents={agentsList}
                    onTriggerAiDiagnosis={handleTriggerAiDiagnosis}
                    aiSummaryMap={aiSummaryMap}
                  />
                )}

                {currentTab === 'sla' && (
                  <SlaSettingsView 
                    policies={slaPolicies} 
                    onSavePolicy={handleSaveSlaPolicy}
                  />
                )}

                {currentTab === 'freshdesk' && (
                  <FreshdeskSettingsView 
                    connection={connection} 
                    onConnectFreshdesk={handleConnectFreshdesk}
                  />
                )}

                {currentTab === 'reports' && (
                  <ReportsView 
                    tickets={tickets} 
                    metrics={performanceMetrics}
                  />
                )}

                {currentTab === 'audits' && (
                  <AuditsView logs={auditLogs} />
                )}
              </div>
            )}

            {/* Footer with obsidian frosted glass badge */}
            <footer id="opspulse-footer" className="pt-8 pb-4 border-t border-white/5 flex items-center justify-center">
              <div className="px-4 py-2 bg-slate-950/40 border border-white/5 rounded-full backdrop-blur-md text-[10px] uppercase tracking-widest font-mono font-bold text-slate-400 flex items-center gap-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.1)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF] animate-pulse" />
                <span>Made by ZED</span>
              </div>
            </footer>

          </div>
        )}

      </main>

    </div>
  );
}
