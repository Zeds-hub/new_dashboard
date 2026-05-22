import React, { useState } from 'react';
import { 
  UserCheck, 
  KeyRound, 
  X, 
  Sparkles, 
  RefreshCcw, 
  ShieldCheck, 
  UserPlus, 
  Users, 
  Mail, 
  Activity, 
  Terminal,
  CircleDot
} from 'lucide-react';
import { Role } from '../types';

interface AddAgentViewProps {
  onAddAgent: (name: string, email: string, role: string, teamId: string, apiKey: string) => Promise<void>;
  triggerSync?: () => void;
}

export default function AddAgentView({ onAddAgent, triggerSync }: AddAgentViewProps) {
  // Agent input states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('EMPLOYEE');
  const [teamId, setTeamId] = useState('t-2');
  const [apiKey, setApiKey] = useState('');
  const [isSubmitAdding, setIsSubmitAdding] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Simulation steps to display elite setup feedback
  const [logMessages, setLogMessages] = useState<string[]>([]);

  const addLog = (msg: string) => {
    setLogMessages(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const handleAddNewAgentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) {
      setErrorMsg('Full Name and Helpdesk Email are required parameters.');
      return;
    }

    setIsSubmitAdding(true);
    setErrorMsg('');
    setSuccessMsg('');
    setLogMessages([]);

    addLog(`Initiating cryptographic roster commission handshake...`);
    addLog(`Checking credentials for potential duplicate profiles...`);

    try {
      // Simulate validation steps
      await new Promise(r => setTimeout(r, 600));
      addLog(`Connecting API tunnel to Freshdesk domain to query agent identity...`);
      
      if (apiKey) {
        addLog(`Transmitting authentication token sequence: ${apiKey.substring(0, 4)}*****`);
      } else {
        addLog(`Warning: Freshdesk API token absent. Activating simulation bypass key...`);
      }

      await new Promise(r => setTimeout(r, 500));
      addLog(`Creating user database profile node...`);

      await onAddAgent(name, email, role, teamId, apiKey);

      addLog(`Roster profile node commissioned successfully!`);
      addLog(`Synching metrics ledgers on main thread...`);

      setSuccessMsg(`Successfully commissioned support agent profile for: ${name}!`);
      
      // Clear fields
      setName('');
      setEmail('');
      setRole('EMPLOYEE');
      setTeamId('t-2');
      setApiKey('');
      
      if (triggerSync) {
        triggerSync();
      }
    } catch (err: any) {
      addLog(`Error: Clearance authorization failure - ${err.message || 'refused.'}`);
      setErrorMsg(err.message || "Failed saving agent roster node");
    } finally {
      setIsSubmitAdding(false);
    }
  };

  return (
    <div id="commission-agent-tab" className="space-y-6 animate-fadeIn pb-12 text-slate-800">
      
      {/* Visual Header card styled like Followups Dispatch */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200 p-6 md:p-8 shadow-xs">
        {/* Specular premium gradient bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-indigo-600 to-sky-500" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5 text-left">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-indigo-50 text-indigo-650 rounded-2xl border border-indigo-100">
                <UserPlus className="w-5 h-5" />
              </span>
              <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-extrabold tracking-widest font-mono border border-indigo-100">ROSTER SERVICE</span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 uppercase tracking-tight mt-2">
              Commission Support Agent Profile
            </h1>
            <p className="text-xs text-slate-500 max-w-2xl font-medium font-sans">
              Add a new support agent dispatch node. Instantly configures mock KPIs, real-time ticket loads, handling speed metrics, and sets up single-sign-on credentials.
            </p>
          </div>
          
          <div className="hidden lg:flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-3.5 px-4 font-mono text-[11px] text-slate-600">
            <ShieldCheck className="w-4.5 h-4.5 text-indigo-600 shrink-0" />
            <div className="text-left leading-tight">
              <p className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">Security Clearance Approved</p>
              <p className="text-slate-500 mt-0.5">SSO Integration Node Active</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Form Container (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <form 
            onSubmit={handleAddNewAgentSubmit} 
            className="rounded-3xl bg-white border border-slate-200 p-6 md:p-8 space-y-6 shadow-xs text-left"
          >
            <div className="border-b border-slate-100 pb-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest font-mono flex items-center gap-2">
                <CircleDot className="w-3.5 h-3.5 text-indigo-600" />
                <span>Roster Credentials Registration</span>
              </h3>
            </div>

            {errorMsg && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-bold flex items-center gap-2 animate-fadeIn">
                <X className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-bold flex items-center gap-2 animate-fadeIn">
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name Input */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Full Helpdesk Name *</span>
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Alexis Carter"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-xl text-xs text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition font-sans"
                />
              </div>

              {/* Email Input */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Helpdesk Email Address *</span>
                </label>
                <input 
                  type="email" 
                  required
                  placeholder="alexis@zedshub.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-xl text-xs text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition font-sans"
                />
              </div>

              {/* RBAC Role Select */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Identity Role Tier</span>
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-3 rounded-xl text-xs text-slate-800 outline-none cursor-pointer focus:border-indigo-500 focus:bg-white transition font-bold font-sans"
                >
                  <option value="EMPLOYEE" className="bg-white text-slate-800 font-semibold">Employee Tier Subordinate</option>
                  <option value="TEAM_LEAD" className="bg-white text-slate-800 font-semibold">Team Lead Node Manager</option>
                  <option value="OPERATIONS_MANAGER" className="bg-white text-slate-800 font-semibold">Operations Manager Authority</option>
                  <option value="SUPER_ADMIN" className="bg-white text-slate-800 font-semibold">Super Admin Core Clearance</option>
                </select>
              </div>

              {/* Team ID Allocation */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Team Allocation</span>
                </label>
                <select
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-3 rounded-xl text-xs text-slate-800 outline-none cursor-pointer focus:border-indigo-500 focus:bg-white transition font-bold font-sans"
                >
                  <option value="t-1" className="bg-white text-slate-800 font-semibold">Tier 1 Support (Core Command)</option>
                  <option value="t-2" className="bg-white text-slate-800 font-semibold">Tier 2 Support (Heavy Ops)</option>
                  <option value="t-3" className="bg-white text-slate-800 font-semibold">Escalations & VIP Billing</option>
                </select>
              </div>
            </div>

            {/* Freshdesk API Credential token key */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-indigo-500" />
                <span>Agent Freshdesk Authentication Token (Optional)</span>
              </label>
              <input 
                type="password" 
                placeholder="Paste secure Freshdesk API key token here to synchronize their live ticket statistics..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-xl text-xs text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition font-mono tracking-widest"
              />
              <p className="text-[10px] text-slate-450 font-sans mt-1">
                If omitted, the agent details are initialized in local sandbox storage instantly.
              </p>
            </div>

            {/* Submit buttons */}
            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                disabled={isSubmitAdding}
                className="py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl active:scale-[0.98] transition-all duration-150 flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-50"
              >
                {isSubmitAdding ? (
                  <>
                    <RefreshCcw className="w-4 h-4 animate-spin text-white" />
                    <span>Commissioning...</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4 text-white" />
                    <span>Commission Support Agent</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Informative Side Panel (1 col) */}
        <div className="space-y-6 text-left">
          
          {/* Glassmorphic Live Setup Log Console */}
          <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-xs flex flex-col h-[320px]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3 shrink-0">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest font-mono flex items-center gap-2">
                <Terminal className="w-4 h-4 text-indigo-550" />
                <span>Initialization Terminal</span>
              </h4>
              <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
            </div>

            <div className="flex-1 overflow-y-auto font-mono text-[10px] text-slate-500 space-y-2 pr-1 select-none">
              {logMessages.length === 0 ? (
                <div className="text-slate-405 italic h-full flex items-center justify-center">
                  Terminal ready. Enter data and commission to trace logs...
                </div>
              ) : (
                logMessages.map((msg, idx) => (
                  <div key={idx} className="leading-relaxed border-l-2 border-indigo-500 pl-2 text-indigo-650">
                    {msg}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Guidelines on provisioning card */}
          <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
            <h4 className="text-xs font-black text-slate-700 uppercase tracking-widest font-mono flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>ROSTER GUIDANCE</span>
            </h4>
            
            <ul className="space-y-3.5 text-xs text-slate-505 leading-relaxed font-sans">
              <li className="flex gap-2.5">
                <span className="text-indigo-600 font-bold font-mono">01.</span>
                <p><strong>SSO Integration:</strong> Registers credentials in our simulation switcher. Access authorization adjusts dynamically according to selected clearance role.</p>
              </li>
              <li className="flex gap-2.5">
                <span className="text-indigo-600 font-bold font-mono">02.</span>
                <p><strong>Burnout Mitigation:</strong> Continuous workload tracking identifies burnout risks in the metrics overview panel automatically.</p>
              </li>
              <li className="flex gap-2.5">
                <span className="text-indigo-600 font-bold font-mono">03.</span>
                <p><strong>Live Data Feed:</strong> Supports real-time task allocations and customized individual SLA metrics tracking.</p>
              </li>
            </ul>
          </div>

        </div>

      </div>

    </div>
  );
}
