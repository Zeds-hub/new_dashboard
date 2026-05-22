import React from 'react';
import { 
  BarChart3, 
  Users, 
  Clock, 
  ShieldAlert, 
  FileSpreadsheet, 
  Fingerprint, 
  RefreshCcw,
  UserCheck,
  Lock,
  ChevronLeft,
  ChevronRight,
  ClipboardList
} from 'lucide-react';
import { Role } from '../types';

interface SidebarProps {
  currentTab: string;
  setTab: (tab: string) => void;
  activeRole: Role;
  setActiveRole: (role: Role) => void;
  notificationsCount: number;
  triggerSync: () => void;
  syncing: boolean;
  fdDomain: string;
  onLogout?: () => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

export default function Sidebar({
  currentTab,
  setTab,
  activeRole,
  setActiveRole,
  notificationsCount,
  triggerSync,
  syncing,
  fdDomain,
  onLogout,
  collapsed,
  setCollapsed
}: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'KPI Dashboard', icon: BarChart3, roles: ['SUPER_ADMIN', 'OPERATIONS_MANAGER', 'TEAM_LEAD', 'EMPLOYEE'] },
    { id: 'followups', label: 'Followups Queue', icon: ClipboardList, roles: ['SUPER_ADMIN', 'OPERATIONS_MANAGER', 'TEAM_LEAD', 'EMPLOYEE'] },
    { id: 'add-agent', label: 'Commission Agent', icon: UserCheck, roles: ['SUPER_ADMIN', 'OPERATIONS_MANAGER', 'TEAM_LEAD'] },
    { id: 'performance', label: 'Employee Productivity', icon: Users, roles: ['SUPER_ADMIN', 'OPERATIONS_MANAGER', 'TEAM_LEAD'] },
    { id: 'sla', label: 'SLA Configuration', icon: Clock, roles: ['SUPER_ADMIN', 'OPERATIONS_MANAGER'] },
    { id: 'freshdesk', label: 'Freshdesk Setup', icon: RefreshCcw, roles: ['SUPER_ADMIN'] },
    { id: 'reports', label: 'Reports & Exports', icon: FileSpreadsheet, roles: ['SUPER_ADMIN', 'OPERATIONS_MANAGER', 'TEAM_LEAD'] },
    { id: 'audits', label: 'System Audits', icon: ShieldAlert, roles: ['SUPER_ADMIN'] },
  ];

  const rolesList: { value: Role; label: string }[] = [
    { value: 'SUPER_ADMIN', label: 'Super Admin' },
    { value: 'OPERATIONS_MANAGER', label: 'Ops Manager' },
    { value: 'TEAM_LEAD', label: 'Team Lead' },
    { value: 'EMPLOYEE', label: 'Employee Sub' },
  ];

  const getRoleAbbreviation = (role: Role) => {
    switch(role) {
      case 'SUPER_ADMIN': return 'SU';
      case 'OPERATIONS_MANAGER': return 'OP';
      case 'TEAM_LEAD': return 'TL';
      case 'EMPLOYEE': return 'EP';
      default: return 'US';
    }
  };

  return (
    <div 
      id="opspulse-sidebar" 
      className={`bg-white border-r border-slate-200 text-slate-700 flex flex-col h-screen shrink-0 z-20 relative transition-all duration-300 ease-in-out ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Absolute Toggle Button (Chevron) */}
      <button
        type="button"
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3.5 top-5 w-7 h-7 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center shadow-md active:scale-90 transition duration-150 z-30 cursor-pointer"
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>

      {/* Branding Head */}
      <div className={`p-4 border-b border-slate-200 flex items-center ${collapsed ? 'justify-center' : 'justify-between'}`}>
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="p-2.5 bg-gradient-to-tr from-indigo-500 to-indigo-600 rounded-xl text-white shadow-sm shrink-0">
            <Fingerprint className="w-5.5 h-5.5 text-white stroke-[2.5]" />
          </div>
          {!collapsed && (
            <div className="animate-fadeIn">
              <h1 className="font-extrabold text-sm leading-tight tracking-widest text-indigo-600 uppercase font-sans">ZED's HUB</h1>
              <p className="text-[8px] text-indigo-500 font-mono tracking-wider font-bold">HELP OPERATIONS CORE</p>
            </div>
          )}
        </div>
      </div>

      {/* Connection Quick Badge */}
      {!collapsed ? (
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] font-mono animate-fadeIn text-slate-500">
          <span className="truncate max-w-[130px]">{fdDomain || "demo.freshdesk.com"}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
            <span className="text-emerald-600 font-black text-[10px]">CONNECTED</span>
          </div>
        </div>
      ) : (
        <div className="py-2 flex justify-center border-b border-slate-200 bg-slate-50">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-sm" title="System Connected" />
        </div>
      )}

      {/* Nav menus */}
      <nav className="flex-1 px-2.5 py-4 space-y-1.5 overflow-y-auto">
        {!collapsed && (
          <div className="px-3 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono animate-fadeIn">
            Operations Hub
          </div>
        )}
        
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isAllowed = item.roles.includes(activeRole);
          
          if (!isAllowed) return null;
          const isSelected = currentTab === item.id;

          return (
            <button
              key={item.id}
              id={`nav-tab-${item.id}`}
              type="button"
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                collapsed ? 'justify-center p-2.5' : 'justify-between px-3.5 py-3'
              } ${
                isSelected 
                  ? 'bg-indigo-50 text-indigo-600 border border-indigo-100/80 shadow-xs' 
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
              title={collapsed ? item.label : undefined}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 shrink-0 transition-colors ${isSelected ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-500'}`} />
                {!collapsed && <span className="animate-fadeIn">{item.label}</span>}
              </div>
              
              {!collapsed && item.id === 'followups' && notificationsCount > 0 && (
                <span className="px-1.5 py-0.5 text-[9px] font-bold bg-indigo-600 text-white rounded-full min-w-4 text-center">
                  {notificationsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Freshdesk Quick Sync Control Button */}
      <div className={`p-3 border-t border-slate-200 ${collapsed ? 'flex justify-center' : 'bg-slate-50'}`}>
        <button
          type="button"
          onClick={triggerSync}
          disabled={syncing}
          className={`flex items-center justify-center gap-2 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-40 text-xs font-bold rounded-xl border border-indigo-100 text-indigo-600 transition active:scale-[0.98] cursor-pointer ${
            collapsed ? 'p-2.5 w-10 h-10' : 'w-full py-2.5 px-3'
          }`}
          title="Sync Freshdesk Live Data Cache"
        >
          <RefreshCcw className={`w-4 h-4 text-indigo-600 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
          {!collapsed && <span>Sync Live</span>}
        </button>
      </div>

      {/* Dynamic Clerk RBAC Role Simulation Controller */}
      <div className="p-3 border-t border-slate-200 bg-slate-50">
        {!collapsed ? (
          <>
            <div className="flex items-center gap-2 mb-2 text-[10px] font-bold font-mono text-slate-400 uppercase tracking-widest animate-fadeIn">
              <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span>Clerk SSO Simulation</span>
            </div>
            
            <select
              value={activeRole}
              onChange={(e) => {
                const role = e.target.value as Role;
                setActiveRole(role);
                // Default to allowed tab
                if (role === 'EMPLOYEE' && currentTab !== 'dashboard') {
                  setTab('dashboard');
                }
              }}
              className="w-full py-2 px-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-indigo-500 transition font-bold cursor-pointer"
            >
              {rolesList.map((r) => (
                <option key={r.value} value={r.value} className="bg-white text-slate-800">
                  {r.label}
                </option>
              ))}
            </select>
          </>
        ) : (
          <div className="flex justify-center" title="Change Role Identity Context">
            <button
              type="button"
              onClick={() => {
                const nextRoleMap: Record<Role, Role> = {
                  'SUPER_ADMIN': 'OPERATIONS_MANAGER',
                  'OPERATIONS_MANAGER': 'TEAM_LEAD',
                  'TEAM_LEAD': 'EMPLOYEE',
                  'EMPLOYEE': 'SUPER_ADMIN'
                };
                const nextRole = nextRoleMap[activeRole];
                setActiveRole(nextRole);
                if (nextRole === 'EMPLOYEE' && currentTab !== 'dashboard') {
                  setTab('dashboard');
                }
              }}
              className="w-10 h-10 rounded-full bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 flex items-center justify-center text-[10px] text-indigo-600 font-mono font-black transition shadow-inner shrink-0 cursor-pointer"
              title={`Simulation context: ${activeRole}. Click to toggle.`}
            >
              {getRoleAbbreviation(activeRole)}
            </button>
          </div>
        )}
        
        <div className={`mt-2.5 flex items-center justify-between text-[11px] font-mono ${collapsed ? 'justify-center' : ''}`}>
          {!collapsed && (
            <div className="flex items-center gap-1.5 animate-fadeIn">
              <span className="text-slate-400 font-sans">Scope:</span>
              <span className="px-1.5 py-0.5 text-[8.5px] bg-indigo-50 border border-indigo-100 text-indigo-650 rounded font-black font-mono">
                {activeRole}
              </span>
            </div>
          )}
          {onLogout && (
            <button
              onClick={onLogout}
              className={`text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition flex items-center gap-1.5 font-bold cursor-pointer rounded ${
                collapsed ? 'p-1.5' : 'px-2 py-1'
              }`}
              title="Lock Hub Session"
            >
              <Lock className="w-3 h-3 shrink-0 text-slate-400" />
              {!collapsed && <span className="animate-fadeIn">LOCK</span>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
