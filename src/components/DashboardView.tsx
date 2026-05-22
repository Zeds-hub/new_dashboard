import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from 'recharts';
import { 
  Plus, 
  Search, 
  SlidersHorizontal, 
  Flame, 
  ShieldAlert, 
  Layers, 
  Clock, 
  Check, 
  AlertTriangle, 
  ArrowUpRight,
  Database,
  Users,
  KeyRound,
  ShieldCheck,
  Zap,
  Tag,
  Sparkles,
  Bot,
  MessageSquare,
  Send,
  ArrowRight,
  Trash2,
  Minimize2,
  Maximize2,
  ChevronDown,
  ChevronUp,
  X,
  UserCheck,
  RefreshCcw
} from 'lucide-react';
import { Ticket, TicketPriority, TicketStatus, User, Role } from '../types';

interface DashboardViewProps {
  tickets: Ticket[];
  agents: User[];
  onAddTicket: (subject: string, priority: TicketPriority, groupName: string, assigneeId: string, status: TicketStatus, organisation?: string) => void;
  onUpdateTicket: (id: string, updates: { status?: TicketStatus; priority?: TicketPriority; assigneeId?: string }) => void;
  triggerSync: () => void;
  onUpdateAgentApiKey?: (userId: string, apiKey: string) => Promise<void>;
  onAddAgent?: (name: string, email: string, role: Role, teamId: string, apiKey: string) => Promise<void>;
  activeRole?: Role;
  selectedAgentId: string;
  setSelectedAgentId: (id: string) => void;
}

const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#a855f7']; // emerald, amber, rose, purple

export default function DashboardView({ 
  tickets, 
  agents, 
  onAddTicket, 
  onUpdateTicket,
  triggerSync,
  onUpdateAgentApiKey,
  onAddAgent,
  activeRole,
  selectedAgentId,
  setSelectedAgentId
}: DashboardViewProps) {
  // Filter States
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [slaFilter, setSlaFilter] = useState<string>('ALL'); // ALL, BREACHED, MET
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [selectedCustomFieldFilters, setSelectedCustomFieldFilters] = useState<{ key: string; value: string }[]>([]);

  // Dynamically extract all available custom fields across all tickets
  const extractedCustomFields = React.useMemo(() => {
    const summary: Record<string, { label: string; values: Record<string, number> }> = {};
    tickets.forEach(t => {
      if (t.customFields) {
        Object.entries(t.customFields).forEach(([key, value]) => {
          if (value === null || value === undefined || value === '') return;
          const label = t.customFieldLabels?.[key] || key
            .replace(/_/g, ' ')
            .split(' ')
            .map(w => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ');
          
          if (!summary[key]) {
            summary[key] = { label, values: {} };
          }
          const valStr = String(value);
          summary[key].values[valStr] = (summary[key].values[valStr] || 0) + 1;
        });
      }
    });

    return Object.entries(summary).map(([key, data]) => ({
      key,
      label: data.label,
      values: Object.entries(data.values).map(([val, count]) => ({
        value: val,
        count
      }))
    }));
  }, [tickets]);

  // Roster Addition States
  const [isAddingAgent, setIsAddingAgent] = useState(false);
  const [addAgentName, setAddAgentName] = useState('');
  const [addAgentEmail, setAddAgentEmail] = useState('');
  const [addAgentRole, setAddAgentRole] = useState<Role>('EMPLOYEE');
  const [addAgentTeamId, setAddAgentTeamId] = useState('t-2');
  const [addAgentApiKey, setAddAgentApiKey] = useState('');
  const [isSubmitAdding, setIsSubmitAdding] = useState(false);
  
  // Collapse States for Premium Clean Dashboard Presentation
  const [isAgentMonitorCollapsed, setIsAgentMonitorCollapsed] = useState(false);
  const [isAnalyticsCollapsed, setIsAnalyticsCollapsed] = useState(false);
  const [isAiHubCollapsed, setIsAiHubCollapsed] = useState(false);
  const [isSimulationCollapsed, setIsSimulationCollapsed] = useState(true);

  // Active Selected Ticket for Detailed Context Review Drawer panel
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const selectedTicketForReview = selectedTicketId ? tickets.find(t => t.id === selectedTicketId) : null;

  // AI Copilot & Assist Engine States
  const [copilotQuery, setCopilotQuery] = useState('');
  const [copilotHistory, setCopilotHistory] = useState<{ role: 'user' | 'model'; content: string }[]>([
    { role: 'model', content: "Hello! I am your ZED's HUB AI Copilot. I have direct access to your current secure connection stats, agent burnout risks, and ticket queues. Ask me anything, or tap one of the instant telemetry action cards below!" }
  ]);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [activeAiTab, setActiveAiTab] = useState<'CHAT' | 'DRAFT'>('CHAT');
  const [aiDraftOutput, setAiDraftOutput] = useState('');
  const [draftingForTicket, setDraftingForTicket] = useState<Ticket | null>(null);
  const [copiedDraft, setCopiedDraft] = useState(false);
  
  // New Ticket State & Form Toggle
  const [newSubject, setNewSubject] = useState('');
  const [newPriority, setNewPriority] = useState<TicketPriority>('MEDIUM');
  const [newGroup, setNewGroup] = useState('Tier 2 Support');
  const [newAssignee, setNewAssignee] = useState('');
  const [newOrganisation, setNewOrganisation] = useState('');

  // Auto select default assignee on load
  useEffect(() => {
    if (!newAssignee && agents.length > 0) {
      setNewAssignee(agents[0].id);
    }
  }, [agents, newAssignee]);

  // Derived state replaces the manual synchronization effect

  // Handle Form Submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim()) return;
    onAddTicket(newSubject, newPriority, newGroup, newAssignee || agents[0]?.id || '', 'OPEN', newOrganisation.trim() || undefined);
    setNewSubject('');
    setNewOrganisation('');
    setIsSimulationCollapsed(true);
  };

  // Dispatch live chat interaction with AI Copilot
  const handleSendCopilot = async (overridePrompt?: string) => {
    const textToSend = overridePrompt || copilotQuery;
    if (!textToSend.trim()) return;
    
    // reset input
    if (!overridePrompt) setCopilotQuery('');
    
    const updatedHistory = [...copilotHistory, { role: 'user' as const, content: textToSend }];
    setCopilotHistory(updatedHistory);
    setCopilotLoading(true);
    setActiveAiTab('CHAT');

    try {
      const response = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          chatHistory: copilotHistory
        })
      });
      const data = await response.json();
      setCopilotHistory([...updatedHistory, { role: 'model', content: data.text }]);
    } catch (err: any) {
      setCopilotHistory([...updatedHistory, { role: 'model', content: `ZED's HUB AI connection error: ${err.message}` }]);
    } finally {
      setCopilotLoading(false);
    }
  };

  // Spark AI draft support response
  const generateAiDraft = async (ticket: Ticket) => {
    setDraftingForTicket(ticket);
    setActiveAiTab('DRAFT');
    setAiDraftOutput('Contacting telemetry model inside secure cloud segment, drafting resolver mail...');
    setCopiedDraft(false);

    try {
      const response = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `The ticket assignee is "${ticket.assigneeName || 'Unassigned'}". Please draft a warm, professional, empathetic, and direct email response to the customer regarding ticket #${ticket.freshdeskId}, subject "${ticket.subject}", priority level ${ticket.priority}. Offer to troubleshoot immediately. Provide a clear solution structure in bullet points. Do not include mock placeholder values or fake configuration files. Make it elegant.`,
          chatHistory: []
        })
      });
      const data = await response.json();
      setAiDraftOutput(data.text || 'Error finalizing support answer. Let\'s try again.');
    } catch (err: any) {
      setAiDraftOutput(`Failed to dispatch assistant draft session: ${err.message}`);
    }
  };

  // Dynamically extract all available ticket group names from standard field AND custom fields
  const ticketGroups = Array.from(new Set(tickets.flatMap(t => {
    const list: string[] = [];
    if (t.groupName) list.push(t.groupName);
    if (t.customFields) {
      Object.entries(t.customFields).forEach(([key, value]) => {
        if (key.toLowerCase().includes('group') && typeof value === 'string' && value) {
          list.push(value);
        }
      });
    }
    return list;
  }).filter(Boolean)));

  const handleAddNewAgentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addAgentName || !addAgentEmail) return;
    setIsSubmitAdding(true);
    try {
      if (onAddAgent) {
        await onAddAgent(addAgentName, addAgentEmail, addAgentRole, addAgentTeamId, addAgentApiKey);
      } else {
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: addAgentName,
            email: addAgentEmail,
            role: addAgentRole,
            teamId: addAgentTeamId,
            apiKey: addAgentApiKey,
            status: 'ACTIVE'
          })
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.error || "Failed to add agent node.");
        triggerSync();
      }
      setAddAgentName('');
      setAddAgentEmail('');
      setAddAgentRole('EMPLOYEE');
      setAddAgentTeamId('t-2');
      setAddAgentApiKey('');
      setIsAddingAgent(false);
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsSubmitAdding(false);
    }
  };

  // Filter Logic - includes Agent Monitor select filter
  const selectedAgent = agents.find(a => a.id === selectedAgentId);

  const filteredTickets = tickets.filter(t => {
    const matchesSearch = t.subject.toLowerCase().includes(search.toLowerCase()) || 
                          (t.assigneeName && t.assigneeName.toLowerCase().includes(search.toLowerCase()));
    
    const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
    
    let matchesSla = true;
    if (slaFilter === 'BREACHED') matchesSla = t.isSlaBreached;
    if (slaFilter === 'MET') matchesSla = !t.isSlaBreached;

    const matchesGroup = groupFilter === 'ALL' || 
                         t.groupName === groupFilter || 
                         (t.customFields && Object.entries(t.customFields).some(([key, value]) => 
                           key.toLowerCase().includes('group') && value === groupFilter
                         ));

    const matchesAgent = selectedAgentId === 'ALL' 
      ? true 
      : (selectedAgentId === 'UNASSIGNED' 
         ? (!t.assigneeId || t.assigneeId === '' || t.assigneeId === 'unassigned') 
         : t.assigneeId === selectedAgentId);

    const matchesCustomField = (() => {
      if (selectedCustomFieldFilters.length === 0) return true;
      if (!t.customFields) return false;
      const groupedFilters: Record<string, string[]> = {};
      selectedCustomFieldFilters.forEach(f => {
        if (!groupedFilters[f.key]) {
          groupedFilters[f.key] = [];
        }
        groupedFilters[f.key].push(f.value);
      });
      return Object.entries(groupedFilters).every(([key, allowedValues]) => {
        const ticketVal = String(t.customFields[key] || '');
        return allowedValues.includes(ticketVal);
      });
    })();

    return matchesSearch && matchesPriority && matchesSla && matchesAgent && matchesGroup && matchesCustomField;
  });

  // Chart analytics tickets are filtered to the selected Agent when drilldown active
  const analyticsTickets = selectedAgentId === 'ALL' 
    ? tickets 
    : (selectedAgentId === 'UNASSIGNED' 
       ? tickets.filter(t => !t.assigneeId || t.assigneeId === '' || t.assigneeId === 'unassigned') 
       : tickets.filter(t => t.assigneeId === selectedAgentId));

  // Recharts: Priority distribution counts
  const priorityCountMap = analyticsTickets.reduce((acc, current) => {
    acc[current.priority] = (acc[current.priority] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.keys(priorityCountMap).map((key) => ({
    name: key,
    value: priorityCountMap[key]
  }));

  // Recharts: SLA compliance by department/group
  const groupSlaPerformance = analyticsTickets.reduce((acc, t) => {
    const grp = t.groupName || 'General Support';
    if (!acc[grp]) {
      acc[grp] = { group: grp, met: 0, breached: 0 };
    }
    if (t.isSlaBreached) {
      acc[grp].breached += 1;
    } else {
      acc[grp].met += 1;
    }
    return acc;
  }, {} as Record<string, { group: string; met: number; breached: number }>);

  const barData = Object.values(groupSlaPerformance);

  return (
    <div id="opspulse-dashboard-tabs" className="space-y-6">
      
      {/* 1. Agent Monitoring & Performance DRILL-DOWN Workspace Console (Collapsible Card) */}
      <div id="admin-agent-monitor-console" className="glass-panel text-slate-100 p-5 font-sans animate-fadeIn">
        <div className="flex justify-between items-center pb-3 border-b border-slate-800/70 mb-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-indigo-500/10 text-indigo-400 rounded-lg border border-indigo-500/20 text-[9px] font-black font-mono tracking-widest uppercase animate-pulse">
              Roster Drill-Down
            </span>
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-tight">Personnel Telemetry</h3>
          </div>
          
          <button 
            onClick={() => setIsAgentMonitorCollapsed(!isAgentMonitorCollapsed)}
            className="text-slate-400 hover:text-white p-1.5 hover:bg-slate-800/60 rounded-lg border border-slate-800 transition shrink-0 cursor-pointer"
            title={isAgentMonitorCollapsed ? "Expand Agent Panel" : "Collapse Agent Panel"}
          >
            {isAgentMonitorCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>

        {!isAgentMonitorCollapsed && (
          <div className="space-y-4 pt-1">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <p className="text-xs text-slate-400 max-w-xl font-medium">
                Analyze active workload capacity, manage live representative Freshdesk secure keys, and evaluate burnout thresholds.
              </p>
            </div>

            {/* Premium Liquid Glass Tabs for Personnel Selection */}
            <div className="flex items-center gap-2.5 overflow-x-auto pb-3 pt-2 scrollbar-thin">
              {/* COMBINED TAB */}
              <button
                type="button"
                onClick={() => setSelectedAgentId('ALL')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold font-mono tracking-wider transition-all duration-300 shrink-0 cursor-pointer ${
                  selectedAgentId === 'ALL'
                    ? 'bg-slate-950 border border-indigo-500/50 ring-4 ring-indigo-500/10 text-white shadow-md'
                    : 'bg-slate-900/50 border border-slate-800/70 text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <Users className={`w-3.5 h-3.5 ${selectedAgentId === 'ALL' ? 'text-indigo-450' : 'text-slate-500'}`} />
                <span>COMBINED TEAM</span>
                <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded-lg font-mono ${
                  selectedAgentId === 'ALL'
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                    : 'bg-slate-950 text-slate-500'
                }`}>
                  {tickets.length}
                </span>
              </button>

              {/* UNASSIGNED QUEUE TAB WITH AMBER GLOW GLASS */}
              {(() => {
                const unassignedCount = tickets.filter(t => !t.assigneeId || t.assigneeId === '' || t.assigneeId === 'unassigned').length;
                return (
                  <button
                    type="button"
                    onClick={() => setSelectedAgentId('UNASSIGNED')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold font-mono tracking-wider transition-all duration-305 shrink-0 cursor-pointer ${
                      selectedAgentId === 'UNASSIGNED'
                        ? 'bg-slate-950 border border-amber-500/50 ring-4 ring-amber-500/10 text-amber-300 shadow-md animate-pulse'
                        : 'bg-slate-900/50 border border-slate-800/70 text-slate-450 hover:text-amber-400 hover:bg-slate-800/50'
                    }`}
                  >
                    <ShieldAlert className={`w-3.5 h-3.5 ${selectedAgentId === 'UNASSIGNED' ? 'text-amber-400' : 'text-slate-500'}`} />
                    <span>UNASSIGNED QUEUE</span>
                    <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded-lg font-mono ${
                      selectedAgentId === 'UNASSIGNED'
                        ? 'bg-amber-500/20 text-amber-305 border border-amber-500/30'
                        : 'bg-slate-950 text-slate-550'
                    }`}>
                      {unassignedCount}
                    </span>
                  </button>
                );
              })()}

              {/* INDIVIDUAL STAFF LABELS */}
              {agents.map((ag) => {
                const agentTicketsCount = tickets.filter(t => t.assigneeId === ag.id).length;
                const isSelected = selectedAgentId === ag.id;
                return (
                  <button
                    key={ag.id}
                    type="button"
                    onClick={() => setSelectedAgentId(ag.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold font-mono tracking-wider transition-all duration-300 shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-slate-950 border border-indigo-500/50 ring-4 ring-indigo-500/10 text-white shadow-md'
                        : 'bg-slate-900/50 border border-slate-800/70 text-slate-400 hover:text-white hover:bg-slate-800/50'
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded-full text-[8px] font-black flex items-center justify-center font-sans tracking-tight border ${
                      isSelected ? 'bg-indigo-500/20 text-indigo-305 border-indigo-500/30' : 'bg-slate-950 text-slate-550 border-slate-805'
                    }`}>
                      {ag.name ? ag.name.substring(0, 2).toUpperCase() : 'OP'}
                    </span>
                    <span className="uppercase">{ag.name.split(' ')[0]}</span>
                    <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded-lg font-mono ${
                      isSelected
                        ? 'bg-indigo-500/20 text-indigo-305 border border-indigo-500/30'
                        : 'bg-slate-950 text-slate-550'
                    }`}>
                      {agentTicketsCount}
                    </span>
                  </button>
                );
              })}

              {/* ADD NEW AGENT BUTTON TAB IN THE ROSTER */}
              <button
                type="button"
                onClick={() => setIsAddingAgent(!isAddingAgent)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold font-mono tracking-wider transition-all duration-300 shrink-0 cursor-pointer ${
                  isAddingAgent
                    ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-300 shadow-lg'
                    : 'bg-slate-900/50 border border-dashed border-cyan-500/30 text-cyan-400 hover:text-white hover:bg-cyan-500/10'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ADD NEW AGENT</span>
              </button>
            </div>

            {/* Frosted Glass Add New Agent Registration Form */}
            {isAddingAgent && (
              <form onSubmit={handleAddNewAgentSubmit} className="pt-4 border-t border-cyan-500/30 bg-slate-950/40 backdrop-blur-xl p-5 rounded-2xl border border-white/10 space-y-4 animate-fadeIn">
                <div className="flex justify-between items-center pb-2 border-b border-white/5">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">Commission New Support Roster Profile</span>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setIsAddingAgent(false)}
                    className="text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {/* Name field */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest font-mono">Full Name</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Alexis Carter"
                      value={addAgentName}
                      onChange={(e) => setAddAgentName(e.target.value)}
                      className="w-full bg-slate-900/80 border border-white/10 px-3 py-2 rounded-lg text-xs text-white outline-none focus:border-cyan-400 transition"
                    />
                  </div>

                  {/* Email field */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest font-mono">Helpdesk Email Address</label>
                    <input 
                      type="email" 
                      required
                      placeholder="alexis@zedshub.com"
                      value={addAgentEmail}
                      onChange={(e) => setAddAgentEmail(e.target.value)}
                      className="w-full bg-slate-900/80 border border-white/10 px-3 py-2 rounded-lg text-xs text-white outline-none focus:border-cyan-400 transition"
                    />
                  </div>

                  {/* Role field */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest font-mono">Rbac Role Selection</label>
                    <select
                      value={addAgentRole}
                      onChange={(e) => setAddAgentRole(e.target.value as Role)}
                      className="w-full bg-slate-900/90 border border-white/10 px-2 py-2 rounded-lg text-xs text-white outline-none cursor-pointer focus:border-cyan-400 transition font-semibold"
                    >
                      <option value="EMPLOYEE" className="bg-slate-950 text-white font-semibold">Employee Tier Sub</option>
                      <option value="TEAM_LEAD" className="bg-slate-950 text-white font-semibold">Team Lead node</option>
                      <option value="OPERATIONS_MANAGER" className="bg-slate-950 text-white font-semibold">Ops Manager Authority</option>
                      <option value="SUPER_ADMIN" className="bg-slate-950 text-white font-semibold">Super Admin Clearance</option>
                    </select>
                  </div>

                  {/* Team node select */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest font-mono">Team Allocation id</label>
                    <select
                      value={addAgentTeamId}
                      onChange={(e) => setAddAgentTeamId(e.target.value)}
                      className="w-full bg-slate-900/90 border border-white/10 px-2 py-2 rounded-lg text-xs text-white outline-none cursor-pointer focus:border-cyan-400 transition font-semibold"
                    >
                      <option value="t-1" className="bg-slate-950 text-white font-semibold">Tier 1 Support (Core)</option>
                      <option value="t-2" className="bg-slate-950 text-white font-semibold">Tier 2 Support (Heavy)</option>
                      <option value="t-3" className="bg-slate-950 text-white font-semibold">Escalations & VIP</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  {/* API KEY INPUT */}
                  <div className="md:col-span-3 space-y-1.5 font-sans">
                    <label className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest font-mono flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Freshdesk API Key / Authentication Token</span>
                    </label>
                    <input 
                      type="password" 
                      placeholder="Paste agent personal Freshdesk API token credential here..."
                      value={addAgentApiKey}
                      onChange={(e) => setAddAgentApiKey(e.target.value)}
                      className="w-full bg-slate-900/80 border border-white/10 px-3 py-2 rounded-lg text-xs text-white outline-none focus:border-cyan-400 transition font-mono"
                    />
                  </div>

                  {/* Submit button */}
                  <div>
                    <button
                      type="submit"
                      disabled={isSubmitAdding}
                      className="w-full py-2 bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-black text-xs rounded-xl active:scale-95 transition flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isSubmitAdding ? (
                        <>
                          <RefreshCcw className="w-3.5 h-3.5 animate-spin text-slate-950" />
                          <span>Provisioning...</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3.5 h-3.5 text-slate-950" />
                          <span>Provision Agent Node</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Active Agent Profile Inspect details */}
            {selectedAgentId !== 'ALL' && (() => {
              if (selectedAgentId === 'UNASSIGNED') {
                const unassignedTickets = tickets.filter(t => !t.assigneeId || t.assigneeId === '' || t.assigneeId === 'unassigned');
                const openCount = unassignedTickets.filter(t => t.status === 'OPEN').length;
                const pendingCount = unassignedTickets.filter(t => t.status === 'PENDING').length;
                const resolvedCount = unassignedTickets.filter(t => t.status === 'RESOLVED' || t.status === 'CLOSED').length;
                const breachCount = unassignedTickets.filter(t => t.isSlaBreached).length;
                const highRiskCount = unassignedTickets.filter(t => t.riskCategory === 'HIGH').length;

                return (
                  <div className="pt-4 border-t border-slate-800/60 grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
                    {/* Left unassigned queue info badge with heavy liquid glass gradient */}
                    <div className="space-y-3.5 bg-gradient-to-br from-amber-500/10 via-orange-600/5 to-transparent backdrop-blur-xl border border-amber-500/20 p-4 rounded-xl shadow-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-400 font-bold font-mono flex items-center justify-center shrink-0 border border-amber-500/30 uppercase text-sm animate-pulse">
                          ⚠️
                        </div>
                        <div>
                          <h4 className="font-bold text-amber-250 text-sm leading-tight uppercase font-mono tracking-wider">Unassigned Queue Buffer</h4>
                          <p className="text-[10px] text-slate-450 font-mono mt-0.5">Awaiting human resource allocation</p>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-[11px] font-mono text-slate-300 pt-1">
                        <div className="flex justify-between">
                          <span>SLA Violations occurred:</span>
                          <span className={`font-bold ${breachCount > 0 ? "text-rose-400 animate-pulse" : "text-slate-400"}`}>{breachCount}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>High Breach Danger risk:</span>
                          <span className={`font-bold ${highRiskCount > 0 ? "text-amber-400 font-black" : "text-slate-400"}`}>{highRiskCount}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Capacity recommendations:</span>
                          <span className="text-emerald-400 font-bold font-mono uppercase">High Team bandwidth</span>
                        </div>
                      </div>
                    </div>

                    {/* Mid metrics */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-slate-950/20 p-3 rounded-lg border border-slate-850 text-center flex flex-col justify-center">
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-mono">Awaiting Review</span>
                        <span className="text-lg font-black text-slate-250 mt-1">{openCount}</span>
                      </div>
                      <div className="bg-slate-950/20 p-3 rounded-lg border border-slate-850 text-center flex flex-col justify-center">
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-mono">In Progress</span>
                        <span className="text-lg font-black text-amber-400 mt-1">{pendingCount}</span>
                      </div>
                      <div className="bg-slate-950/20 p-3 rounded-lg border border-slate-850 text-center flex flex-col justify-center">
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-mono">Historical Resolved</span>
                        <span className="text-lg font-black text-emerald-400 mt-1">{resolvedCount}</span>
                      </div>
                    </div>

                    {/* Right automated advice block */}
                    <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-850 flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-slate-205 text-xs mb-1 uppercase tracking-wider font-mono flex items-center gap-1.5 text-indigo-305">
                          <Bot className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Queue Balancing Plan</span>
                        </h4>
                        <p className="text-[10.5px] text-slate-400 leading-normal mb-3">
                          Empower your roster. Ask ZED's AI Copilot to analyze historical staff queues and balance assignments automatically using telemetry.
                        </p>
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => handleSendCopilot("Analyze the unassigned ticket buffer! Recommend allocations based on current agent workload capacities.")}
                        className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-heavy rounded-xl text-xs shadow-md shadow-indigo-600/15 active:scale-95 transition cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Load Balancer Recommendation</span>
                      </button>
                    </div>
                  </div>
                );
              }

              const activeAgent = agents.find(a => a.id === selectedAgentId);
              if (!activeAgent) return null;

              const agentTickets = tickets.filter(t => t.assigneeId === activeAgent.id);
              const openCount = agentTickets.filter(t => t.status === 'OPEN').length;
              const pendingCount = agentTickets.filter(t => t.status === 'PENDING').length;
              const resolvedCount = agentTickets.filter(t => t.status === 'RESOLVED' || t.status === 'CLOSED').length;
              
              // Find unique departments/groups the agent operates under
              const activeGroups = Array.from(new Set(agentTickets.map(t => t.groupName || 'Default Support')));

              return (
                <div className="pt-4 border-t border-slate-800/60 grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
                  
                  {/* Left profile badge details info */}
                  <div className="space-y-3.5 bg-slate-950/40 p-4 rounded-xl border border-slate-850">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-600/30 text-indigo-350 font-bold font-sans flex items-center justify-center shrink-0 border border-indigo-500/30 uppercase text-sm">
                        {activeAgent.name ? activeAgent.name.substring(0, 2) : "OP"}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-150 text-sm leading-tight">{activeAgent.name}</h4>
                        <p className="text-[10px] text-slate-450 font-mono mt-0.5">{activeAgent.email || "node.agent@secured.io"}</p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[11px] font-mono text-slate-400">
                      <div className="flex justify-between">
                        <span>Role Clearance:</span>
                        <span className="font-bold text-indigo-400">{activeAgent.role}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Allocated Teams:</span>
                        <span className="text-slate-300 font-medium">{activeGroups.join(', ') || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Mid stress metrics widgets */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-slate-950/20 p-3 rounded-lg border border-slate-850 text-center flex flex-col justify-center">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-mono">Open</span>
                      <span className="text-lg font-black text-slate-202 mt-1">{openCount}</span>
                    </div>
                    <div className="bg-slate-950/20 p-3 rounded-lg border border-slate-850 text-center flex flex-col justify-center">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-mono">Pending</span>
                      <span className="text-lg font-black text-amber-400 mt-1">{pendingCount}</span>
                    </div>
                    <div className="bg-slate-950/20 p-3 rounded-lg border border-slate-850 text-center flex flex-col justify-center">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-mono">Completed</span>
                      <span className="text-lg font-black text-emerald-400 mt-1">{resolvedCount}</span>
                    </div>
                  </div>

                  {/* Right credentials API Key card placeholder */}
                  <AgentApiKeyCard agent={activeAgent} onUpdateKey={onUpdateAgentApiKey} />

                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* 2. Operational Metrics Visual Graphs (Collapsible Card) */}
      <div id="opspulse-analytics-charts" className="glass-panel text-white p-5 font-sans animate-fadeIn">
        <div className="flex justify-between items-center pb-3 border-b border-slate-800/60 mb-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-emerald-500/10 text-emerald-350 rounded-lg border border-emerald-500/25 text-[9px] font-black font-mono tracking-widest uppercase">
              Operational IQ
            </span>
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-tight">Workload Visual Analytics</h3>
          </div>
          
          <button 
            onClick={() => setIsAnalyticsCollapsed(!isAnalyticsCollapsed)}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800/70 transition shrink-0"
            title={isAnalyticsCollapsed ? "Expand Analytics" : "Collapse Analytics"}
          >
            {isAnalyticsCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>

        {!isAnalyticsCollapsed && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-3">
            {/* Left priority partition chart */}
            <div className="lg:col-span-4 bg-slate-950/30 p-4 rounded-xl border border-slate-850">
              <h4 className="text-xs font-bold text-slate-350 mb-4 font-mono tracking-wider uppercase">Active Queue Weights By Priority</h4>
              <div className="h-44 flex items-center justify-center relative">
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#020617', borderColor: '#334155', borderRadius: '12px' }}
                        itemStyle={{ color: '#f1f5f9', fontFamily: 'monospace', fontSize: '11px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <span className="text-slate-400 font-mono text-xs">No chart coordinates logged</span>
                )}
                {/* Center text overlay */}
                <div className="absolute flex flex-col justify-center items-center text-center">
                  <span className="text-lg font-black text-slate-100 leading-none">{analyticsTickets.length}</span>
                  <span className="text-[9px] text-slate-400 font-mono uppercase tracking-tight mt-1">Total Cases</span>
                </div>
              </div>

              {/* Pie labels indicator */}
              <div className="grid grid-cols-2 gap-2 mt-2 text-[10px] font-mono text-slate-4e text-center">
                {pieData.map((lbl, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 justify-center bg-slate-900/60 p-1 rounded-md border border-slate-850">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                    <span className="text-slate-300 font-semibold uppercase">{lbl.name} ({lbl.value})</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Group SLA Performance SLA metrics */}
            <div className="lg:col-span-8 bg-slate-950/30 p-4 rounded-xl border border-slate-850 flex flex-col justify-between">
              <h4 className="text-xs font-bold text-slate-350 mb-2 font-mono tracking-wider uppercase">Support Unit SLA Adherence Ratio</h4>
              <div className="h-44 w-full">
                {barData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="group" stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#020617', borderColor: '#334155', borderRadius: '12px' }}
                        itemStyle={{ fontFamily: 'monospace', fontSize: '11px' }}
                        labelStyle={{ color: '#f1f5f9', fontWeight: 'bold' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '10px', marginTop: '10px' }} />
                      <Bar dataKey="met" name="SLA Met" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="breached" name="Violated (Breach)" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center">
                    <span className="text-slate-400 font-mono text-xs">No active compliance matrices</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. ZED's HUB Live Gemini AI Command Hub (Collapsible Card) */}
      <div id="opspulse-ai-command-hub" className="glass-panel text-white border-none shadow-2xl overflow-hidden font-sans">
        <div className="p-5 border-b border-white/5 bg-gradient-to-r from-cyan-950/20 via-blue-950/10 to-transparent flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-cyan-500 to-[#00E5FF] rounded-xl text-slate-950 shadow-[0_0_15px_rgba(0,229,255,0.35)] shrink-0 font-bold">
              <Sparkles className="w-5 h-5 animate-pulse text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] bg-cyan-500/10 border border-cyan-500/25 text-[#00E5FF] font-black font-mono px-1.5 py-0.5 rounded uppercase tracking-wider accent-glow">
                  Gemini Flash AI Core Active
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              </div>
              <h4 className="text-sm font-black text-slate-100 uppercase tracking-tight mt-1">AI Copilot Hub & Responder</h4>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* Tab Selector pills for AI hub */}
            <div className="flex bg-slate-950/60 p-1 rounded-xl border border-slate-850 text-[11px] font-sans font-semibold w-full sm:w-auto">
              <button
                onClick={() => setActiveAiTab('CHAT')}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeAiTab === 'CHAT' ? 'bg-indigo-600 text-white shadow-sm font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Operations Copilot</span>
              </button>
              <button
                onClick={() => {
                  setActiveAiTab('DRAFT');
                  if (!aiDraftOutput && tickets.length > 0) {
                    generateAiDraft(tickets[0]);
                  }
                }}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeAiTab === 'DRAFT' ? 'bg-indigo-600 text-white shadow-sm font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Templates Draft</span>
                {draftingForTicket && (
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
                )}
              </button>
            </div>

            <button 
              onClick={() => setIsAiHubCollapsed(!isAiHubCollapsed)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800/70 transition shrink-0"
              title={isAiHubCollapsed ? "Expand AI Hub" : "Collapse AI Hub"}
            >
              {isAiHubCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {!isAiHubCollapsed && (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-900">
            
            {/* Main Interactive workspace context */}
            <div className="lg:col-span-8 p-5 h-[340px] flex flex-col justify-between bg-slate-950/20">
              {activeAiTab === 'CHAT' ? (
                <div className="flex flex-col h-full justify-between">
                  {/* Chat Message Scroll */}
                  <div className="flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-thin scrollbar-thumb-slate-800">
                    {copilotHistory.map((m, idx) => {
                      const isBot = m.role === 'model';
                      return (
                        <div key={idx} className={`flex gap-3 items-start ${isBot ? '' : 'flex-row-reverse'}`}>
                          <div className={`p-1.5 rounded-md shrink-0 border ${
                            isBot ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300' : 'bg-slate-800 border-slate-700 text-white'
                          }`}>
                            {isBot ? <Bot className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
                          </div>
                          <div className={`text-xs p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                            isBot ? 'bg-slate-900/60 text-slate-200 border border-slate-800/80 shadow-md' : 'bg-indigo-650 text-white font-medium shadow-lg'
                          }`}>
                            <div className="whitespace-pre-wrap font-sans text-[11px]">{m.content}</div>
                          </div>
                        </div>
                      );
                    })}
                    {copilotLoading && (
                      <div className="flex gap-3 items-start">
                        <div className="p-1.5 rounded-md shrink-0 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300">
                          <Bot className="w-3.5 h-3.5 animate-spin" />
                        </div>
                        <div className="text-xs p-3 rounded-2xl bg-slate-900/40 border border-slate-805 text-slate-400 font-bold font-mono tracking-wide mt-0.5 animate-pulse">
                          ZED's Copilot Engine consulting roster workloads...
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Inline Message sender input block */}
                  <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center gap-2">
                    <input
                      type="text"
                      value={copilotQuery}
                      onChange={(e) => setCopilotQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendCopilot()}
                      disabled={copilotLoading}
                      placeholder="Ask telemetry: Who has outstanding SLA breaches? Suggest roster balance changes..."
                      className="flex-1 bg-slate-950/70 border border-slate-800/85 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 outline-none transition"
                    />
                    <button
                      onClick={() => handleSendCopilot()}
                      disabled={copilotLoading || !copilotQuery.trim()}
                      className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl transition active:scale-95 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                /* SMART RESPONSE DRAFT PREVIEW */
                <div className="flex flex-col h-full justify-between">
                  <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 font-mono text-[10.5px]">
                    <div className="flex justify-between items-center text-slate-400 border-b border-slate-800/60 pb-2">
                      <span>Live Response Autopilot:</span>
                      {draftingForTicket ? (
                        <span className="text-indigo-400 font-bold uppercase">TICKET #{draftingForTicket.freshdeskId}</span>
                      ) : (
                        <span className="text-slate-500">No active context loaded</span>
                      )}
                    </div>
                    
                    <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl leading-relaxed whitespace-pre-wrap text-slate-300 font-sans tracking-wide min-h-[160px]">
                      {aiDraftOutput || 'Tap "Review Details" on any support row below and call the auto-draft responder client instantly!'}
                    </div>
                  </div>

                  {aiDraftOutput && (
                    <div className="mt-4 pt-3 border-t border-slate-800/60 flex justify-end gap-2 text-xs">
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(aiDraftOutput);
                          setCopiedDraft(true);
                          setTimeout(() => setCopiedDraft(false), 2000);
                        }}
                        className="py-1.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-205 font-bold rounded-xl active:scale-95 transition cursor-pointer"
                      >
                        {copiedDraft ? "Copied To clipboard ✓" : "Copy Raw Text Content"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Quick Telemetry Prompt suggestions panel */}
            <div className="lg:col-span-4 p-5 bg-slate-950/30 flex flex-col justify-between">
              <div>
                <h5 className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold mb-3">AI Operations Triggers</h5>
                <div className="space-y-2">
                  <button
                    onClick={() => handleSendCopilot("Who is the most bottlenecked agent? Check current ticket backlogs and burnout rating score.")}
                    className="w-full flex items-center justify-between text-left p-2.5 bg-slate-950/40 hover:bg-slate-900/70 text-slate-305 hover:text-white font-medium text-xs rounded-xl border border-slate-850 hover:border-indigo-500/30 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                      <span className="truncate">Bottleneck & Stress Evaluation</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-650 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-transform" />
                  </button>

                  <button
                    onClick={() => handleSendCopilot("Identify all Freshdesk tickets currently breaching or at danger of breaching SLAs. Tell me their due targets.")}
                    className="w-full flex items-center justify-between text-left p-2.5 bg-slate-950/40 hover:bg-slate-900/70 text-slate-305 hover:text-white font-medium text-xs rounded-xl border border-slate-850 hover:border-indigo-500/30 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      <span className="truncate">Active SLA Breach Isolation</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-650 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-transform" />
                  </button>

                  <button
                    onClick={() => handleSendCopilot("Give a short consolidated operations summary: include total open tickets, total breaches, and roster balance status.")}
                    className="w-full flex items-center justify-between text-left p-2.5 bg-slate-950/40 hover:bg-slate-900/70 text-slate-305 hover:text-white font-medium text-xs rounded-xl border border-slate-850 hover:border-indigo-500/30 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      <span className="truncate">Macro Executive Ops Briefing</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-650 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-850 mt-4 flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>Core Token Safe SSL:</span>
                <span className="text-emerald-500 font-bold uppercase tracking-wider">● ENCRYPTED SECURE</span>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* Dynamic Freshdesk Custom Fields Telemetry Explorer */}
      <div className="glass-panel p-5 space-y-4 font-sans animate-fadeIn text-white">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-cyan-500/15 text-cyan-300 rounded-xl border border-cyan-400/20">
              <Tag className="w-4 h-4" />
            </span>
            <div className="text-left">
              <h4 className="text-xs font-black uppercase tracking-widest font-mono">Freshdesk Synced Custom Fields Explorer</h4>
              <p className="text-[10px] text-slate-450 font-sans mt-0.5">Click any attribute node below to slice and focus the real-time queue data instantly.</p>
            </div>
          </div>

          {selectedCustomFieldFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 max-w-full md:max-w-xl">
              {selectedCustomFieldFilters.map((filter, index) => {
                const fieldData = extractedCustomFields.find(f => f.key === filter.key);
                const fieldLabel = fieldData?.label || filter.key;
                return (
                  <div
                    key={`${filter.key}-${filter.value}-${index}`}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-cyan-400/10 text-cyan-300 border border-cyan-400/30 text-[10px] font-bold font-mono rounded-lg transition-all animate-fadeIn"
                  >
                    <span className="opacity-70 text-[9px] uppercase">{fieldLabel}:</span>
                    <span className="truncate max-w-[100px]">{filter.value}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedCustomFieldFilters(prev => prev.filter(f => !(f.key === filter.key && f.value === filter.value)))}
                      className="hover:text-red-400 text-slate-400 transition-colors p-0.5 cursor-pointer ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => setSelectedCustomFieldFilters([])}
                className="text-[10px] font-bold font-mono text-slate-400 hover:text-slate-200 hover:underline transition-all cursor-pointer ml-1.5"
              >
                Clear All
              </button>
            </div>
          )}
        </div>

        {extractedCustomFields.length === 0 ? (
          <div className="py-4 text-center text-slate-500 text-xs font-mono">
            No active Freshdesk custom fields detected in the current schema segment.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            {extractedCustomFields.map((field) => (
              <div 
                key={field.key} 
                className="bg-slate-950/50 rounded-xl border border-white/5 p-3.5 space-y-2 text-left"
              >
                <div className="flex items-center gap-1.5 border-b border-white/5 pb-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#00e5ff]" />
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest font-mono truncate" title={field.label}>
                    {field.label}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {field.values.map((v) => {
                    const isActive = selectedCustomFieldFilters.some(f => f.key === field.key && f.value === v.value);
                    return (
                      <button
                        key={v.value}
                        onClick={() => {
                          if (isActive) {
                            setSelectedCustomFieldFilters(prev => prev.filter(f => !(f.key === field.key && f.value === v.value)));
                          } else {
                            setSelectedCustomFieldFilters(prev => [...prev, { key: field.key, value: v.value }]);
                          }
                        }}
                        className={`px-2.5 py-1 text-[10px] rounded-lg font-bold font-mono transition-all flex items-center justify-between gap-1.5 border cursor-pointer ${
                          isActive 
                            ? 'bg-cyan-400 text-slate-950 border-cyan-450 font-black shadow-[0_0_12px_rgba(6,182,212,0.3)] animate-pulse' 
                            : 'bg-slate-900/60 hover:bg-slate-900 text-slate-305 border-white/5 hover:border-slate-700'
                        }`}
                      >
                        <span className="truncate max-w-[130px]">{v.value}</span>
                        <span className={`text-[8px] px-1 py-0.2 rounded font-extrabold ${isActive ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-950 text-cyan-400'}`}>
                          {v.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Filter Bar & Simulation Drawer Toggle Segment */}
      <div className="glass-panel p-5 space-y-4 font-sans animate-fadeIn text-white">
        
        {/* Filter Bar Controls */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-450 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Filter subjects, keywords, agents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 rounded-xl text-xs text-white outline-none transition shadow-inner font-bold"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 w-full md:w-auto items-center">
            
            {/* Priority selection filter */}
            <div className="flex items-center gap-1.5 bg-slate-955 border border-slate-800 px-3 py-1.5 rounded-xl text-xs shadow-md font-bold text-slate-350">
              <SlidersHorizontal className="w-3.5 text-slate-500" />
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="bg-transparent border-none text-slate-300 font-semibold cursor-pointer outline-none text-[11px]"
              >
                <option value="ALL" className="bg-slate-900 text-slate-200">All Priority Weights</option>
                <option value="LOW" className="bg-slate-900 text-slate-200">Low Priority Weights</option>
                <option value="MEDIUM" className="bg-slate-900 text-slate-200">Medium Priority</option>
                <option value="HIGH" className="bg-slate-900 text-slate-200">High Priority</option>
                <option value="URGENT" className="bg-slate-900 text-slate-200">Urgent Priority</option>
              </select>
            </div>

            {/* SLA breaches filter selection */}
            <div className="flex items-center gap-1.5 bg-slate-955 border border-slate-800 px-3 py-1.5 rounded-xl text-xs shadow-md font-bold text-slate-350">
              <Clock className="w-3.5 text-slate-500" />
              <select
                value={slaFilter}
                onChange={(e) => setSlaFilter(e.target.value)}
                className="bg-transparent border-none text-slate-300 font-semibold cursor-pointer outline-none text-[11px]"
              >
                <option value="ALL" className="bg-slate-900 text-slate-200">All SLA States</option>
                <option value="BREACHED" className="bg-slate-900 text-slate-200">SLA Violations Only</option>
                <option value="MET" className="bg-slate-900 text-slate-200">Compliant (Met)</option>
              </select>
            </div>

            {/* Ticket Group selection filter */}
            <div className="flex items-center gap-1.5 bg-slate-955 border border-slate-800 px-3 py-1.5 rounded-xl text-xs shadow-md font-bold text-slate-350">
              <Layers className="w-3.5 text-slate-500" />
              <select
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                className="bg-transparent border-none text-slate-300 font-semibold cursor-pointer outline-none text-[11px]"
              >
                <option value="ALL" className="bg-slate-900 text-slate-200">All Ticket Groups</option>
                {ticketGroups.map((group) => (
                  <option key={group} value={group} className="bg-slate-900 text-slate-200">
                    {group}
                  </option>
                ))}
              </select>
            </div>

            {/* Simulated Live ticket creator switch */}
            <button
              onClick={() => setIsSimulationCollapsed(!isSimulationCollapsed)}
              id="btn-simulate-ticket"
              className="ml-auto md:ml-0 flex items-center gap-2 bg-slate-950 border border-slate-805 hover:bg-slate-800 hover:border-slate-700 text-slate-300 font-bold text-xs px-4 py-2 rounded-xl active:scale-95 transition cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-400" />
              <span>{isSimulationCollapsed ? "Simulate Ticket Generator" : "Collapse Generator Panel"}</span>
            </button>

          </div>
        </div>

        {/* Dynamic Ticket Insert Drawer Simulator (Collapsible) */}
        {!isSimulationCollapsed && (
          <form onSubmit={handleSubmit} className="p-4 bg-slate-950/60 rounded-xl border border-dashed border-slate-800 grid grid-cols-1 md:grid-cols-5 gap-4 animate-fadeIn">
            <div className="md:col-span-2 space-y-1">
              <label className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider font-mono">Simulated Ticket Subject</label>
              <input
                type="text"
                required
                placeholder="e.g. SSO Handshake Failure or DB Node Outages"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                className="w-full bg-slate-905 border border-slate-800 px-3 py-1.5 rounded-lg text-xs text-white outline-none focus:border-indigo-500 shadow-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider font-mono">Simulated Org</label>
              <input
                type="text"
                placeholder="e.g. Google Amaraudni"
                value={newOrganisation}
                onChange={(e) => setNewOrganisation(e.target.value)}
                className="w-full bg-slate-905 border border-slate-800 px-3 py-1.5 rounded-lg text-xs text-white outline-none focus:border-indigo-500 shadow-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider font-mono">Priority Weight</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TicketPriority)}
                className="w-full bg-slate-905 border border-slate-800 px-2 py-1.5 rounded-lg text-xs text-white outline-none cursor-pointer shadow-sm"
              >
                <option value="LOW" className="bg-slate-900 text-slate-100">Low (SLA due: 24hr)</option>
                <option value="MEDIUM" className="bg-slate-900 text-slate-100">Medium (SLA due: 8hr)</option>
                <option value="HIGH" className="bg-slate-900 text-slate-100">High (SLA due: 4hr)</option>
                <option value="URGENT" className="bg-slate-900 text-slate-100">Urgent (SLA due: 15min)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider font-mono">Assignee Staff Node</label>
              <div className="flex gap-2">
                <select
                  value={newAssignee}
                  onChange={(e) => setNewAssignee(e.target.value)}
                  className="w-full bg-slate-905 border border-slate-800 px-2 py-1.5 rounded-lg text-xs text-white outline-none cursor-pointer shrink shadow-sm"
                >
                  {agents.map((u) => (
                    <option key={u.id} value={u.id} className="bg-slate-900 text-slate-100 font-sans">
                      {u.name} ({u.role.substring(0, 5)})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="bg-indigo-650 hover:bg-indigo-600 text-white font-bold text-xs px-4 py-1.5 rounded-lg active:scale-95 transition cursor-pointer shadow-md"
                >
                  Ingest
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* 5. SPLIT WORKSPACE: Core Ticket Feed (left) vs. Detailed Context Review (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: Clean visual scannable row feed */}
        <div className={`transition-all duration-300 space-y-4 ${selectedTicketForReview ? 'col-span-1 lg:col-span-7' : 'col-span-1 lg:col-span-12'}`}>
          <div className="glass-panel overflow-hidden">
            <div className="px-5 py-4 border-b border-white/5 flex justify-between items-center bg-slate-950/20 text-slate-100">
              <div className="flex items-center gap-1.5">
                <Database className="w-4 h-4 text-indigo-400 animate-pulse" />
                <h4 className="text-xs font-black text-slate-100 font-mono uppercase tracking-widest">Active Freshdesk Synchronized Stream</h4>
              </div>
              <span className="text-[10px] bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-black px-2 py-0.5 rounded-full font-mono">
                {filteredTickets.length} cases shown
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-955 border-b border-slate-800 text-slate-400 uppercase tracking-widest font-mono text-[9px]">
                    <th className="py-4 px-4 font-bold text-center w-16">ID</th>
                    <th className="py-4 px-4 font-bold">Ticket Subject & Alert Telemetries</th>
                    <th className="py-4 px-3 font-bold text-center w-18">Priority</th>
                    <th className="py-4 px-3 font-bold text-center w-20">Status</th>
                    <th className="py-4 px-3 font-bold">Assignee</th>
                    <th className="py-4 px-3 font-bold text-center w-20">Created</th>
                    <th className="py-4 px-3 font-bold text-right w-36">SLA Countdown</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850/60 text-slate-300">
                  {filteredTickets.map((t) => {
                    const isCurrentlyInspected = selectedTicketForReview?.id === t.id;

                    const priorityClass = {
                      LOW: "bg-slate-950 text-slate-400 border-slate-800/60",
                      MEDIUM: "bg-indigo-500/10 text-indigo-300 border-indigo-505/20",
                      HIGH: "bg-amber-500/10 text-amber-300 border-amber-500/20",
                      URGENT: "bg-rose-500/15 text-rose-300 border-rose-550/20 font-black animate-pulse"
                    }[t.priority] || "bg-slate-950 text-slate-400 border-slate-800/60";

                    const statusClass = {
                      OPEN: "bg-emerald-500/10 text-emerald-305 border-emerald-500/20",
                      PENDING: "bg-amber-500/10 text-amber-305 border-amber-500/20",
                      RESOLVED: "bg-indigo-500/15 text-indigo-300 border-indigo-500/20",
                      CLOSED: "bg-slate-950 text-slate-400 border-slate-805"
                    }[t.status] || "bg-slate-950 text-slate-400 border-slate-805";

                    const hoursLeft = Math.round((new Date(t.firstResponseDue).getTime() - Date.now()) / 60000);
                    const isOverdue = hoursLeft <= 0;

                    return (
                      <tr 
                        key={t.id} 
                        onClick={() => setSelectedTicketId(t.id)}
                        className={`hover:bg-slate-800/40 transition cursor-pointer group ${isCurrentlyInspected ? 'bg-indigo-500/15 border-l-[3px] border-l-indigo-500' : ''}`}
                      >
                        {/* FD Ticket Id */}
                        <td className="py-4 px-4 font-mono font-bold text-slate-500 text-center">
                          #{t.freshdeskId}
                        </td>

                        {/* Subject */}
                        <td className="py-4 px-4">
                          <div className="font-bold text-slate-100 group-hover:text-indigo-400 transition text-[12.5px] leading-snug">{t.subject}</div>
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                             <span className="text-[9.5px] text-slate-450 font-mono font-medium">UNIT: {t.groupName || "Support"}</span>
                            {(() => {
                              const customGroupVal = t.customFields ? (
                                t.customFields.group || 
                                t.customFields.cf_group || 
                                Object.entries(t.customFields).find(([k, v]) => k.toLowerCase() === 'group' || k.toLowerCase() === 'cf_group' || k.toLowerCase().replace(/[^a-z0-9]/g, '') === 'group')?.[1]
                              ) : null;
                              if (customGroupVal) {
                                return (
                                  <span className="px-2 py-0.2 bg-cyan-500/10 text-cyan-300 border border-cyan-400/20 text-[8.5px] font-extrabold font-mono rounded inline-flex items-center gap-1 uppercase tracking-wider">
                                    <span className="w-1 h-1 rounded-full bg-cyan-400 animate-pulse" />
                                    <span>GROUP: {String(customGroupVal).toUpperCase()}</span>
                                  </span>
                                );
                              }
                              return null;
                            })()}
                            {t.smartCategory && (
                              <span className="px-1.5 py-0.2 bg-indigo-500/15 text-indigo-300 border border-indigo-500/20 text-[8.5px] font-black font-mono rounded">
                                {t.smartCategory.toUpperCase()}
                              </span>
                            )}
                            {t.isSlaBreached && (
                              <span className="px-2 py-0.2 bg-rose-500/15 text-[8.5px] text-rose-450 font-black font-mono rounded-full inline-flex items-center gap-0.5 border border-rose-500/20">
                                <AlertTriangle className="w-2.5 h-2.5" />
                                <span>BREACH</span>
                              </span>
                            )}
                            {t.burnoutSign && (
                              <span className="px-2 py-0.2 bg-rose-600/20 text-[8.5px] text-rose-400 font-black font-mono rounded-full inline-flex items-center gap-0.5 border border-rose-600/30">
                                <Flame className="w-2.5 h-2.5" />
                                <span>HOURS EXCEEDED</span>
                              </span>
                            )}
                            {t.riskCategory === 'HIGH' && (
                              <span className="px-2 py-0.2 bg-purple-500/15 text-[8.5px] text-purple-400 font-black font-mono rounded-full inline-flex items-center gap-0.5 border border-purple-500/20">
                                <ShieldAlert className="w-2.5 h-2.5" />
                                <span>SLA THREAT: HIGH</span>
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Priority */}
                        <td className="py-4 px-3 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold border ${priorityClass}`}>
                            {t.priority}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-4 px-3 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold border uppercase tracking-wider ${statusClass}`}>
                            {t.customStatusLabel || t.status}
                          </span>
                        </td>

                        {/* Assignee */}
                        <td className="py-4 px-3 font-semibold text-slate-300">
                          {t.assigneeName || "Unassigned Operations"}
                        </td>

                        {/* Created */}
                        <td className="py-4 px-3 text-center text-slate-400 font-mono text-[10px]">
                          <div className="font-bold text-slate-200">
                            {new Date(t.createdTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          </div>
                          <div className="text-[8.5px] text-slate-450 mt-0.5">
                            {new Date(t.createdTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                          </div>
                        </td>

                        {/* SLA Target State Alert */}
                        <td className="py-4 px-3 text-right">
                          {t.status === 'RESOLVED' || t.status === 'CLOSED' ? (
                            <div className="text-emerald-400 font-bold font-mono flex items-center justify-end gap-1 text-[10px]">
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span>SLA MET</span>
                            </div>
                          ) : (
                            <div className="space-y-0.5">
                              {isOverdue ? (
                                <span className="text-rose-400 font-black font-mono text-[10.5px]">
                                  BREACHED {Math.abs(hoursLeft)}m AGO
                                </span>
                              ) : (
                                <span className="text-slate-300 font-bold font-mono text-[10.5px]">
                                  Due in {Math.round(hoursLeft / 60)}h {hoursLeft % 60}m
                                </span>
                              )}
                              <div className="text-[8.5px] text-slate-450 font-mono">
                                first-resp: {new Date(t.firstResponseDue).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}

                  {filteredTickets.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-500 font-mono bg-slate-950/20">
                        No active Freshdesk tickets match current filter constraints.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: DETAILED REVIEW CONTEXT PANE */}
        {selectedTicketForReview && (
          <div className="col-span-1 lg:col-span-5 bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6 animate-slideLeft sticky top-4 text-slate-100">
            
            {/* Header block with close button */}
            <div className="flex justify-between items-start border-b border-slate-800/80 pb-3">
              <div>
                <span className="text-[9px] font-mono font-black bg-indigo-500/10 text-indigo-305 px-2 py-0.5 rounded border border-indigo-500/20">
                  TICKET INSPECTOR # {selectedTicketForReview.freshdeskId}
                </span>
                <h4 className="text-sm font-black text-slate-100 tracking-tight mt-2.5 leading-snug">
                  {selectedTicketForReview.subject}
                </h4>
              </div>
              <button 
                onClick={() => setSelectedTicketId(null)}
                className="text-slate-400 hover:text-white p-1.5 hover:bg-slate-800 rounded-lg border border-slate-800 active:scale-95 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Core Issue Ticket Body Description */}
            <div className="bg-slate-950/60 p-4 border border-slate-800/80 rounded-xl space-y-1.5">
              <span className="text-[9px] font-bold uppercase tracking-widest text-indigo-400 font-mono">
                Core Issue Details
              </span>
              <p className="text-xs font-normal text-slate-300 leading-relaxed max-h-36 overflow-y-auto whitespace-pre-wrap select-text">
                {selectedTicketForReview.description || "No core query body was pulled for this ticket."}
              </p>
            </div>

            {/* Quick Update Segment */}
            <div className="space-y-3.5">
              <h5 className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold border-l-2 border-l-indigo-500 pl-2">State Transition Board</h5>
              <div className="grid grid-cols-2 gap-3">
                {/* Status Selection list */}
                <div className="space-y-1">
                  <label className="text-[10px] font-sans font-bold text-indigo-400">Update Status</label>
                  <select
                    value={selectedTicketForReview.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as TicketStatus;
                      onUpdateTicket(selectedTicketForReview.id, { status: nextStatus });
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 p-2 focus:border-indigo-500 outline-none cursor-pointer font-bold shadow-sm"
                  >
                    <option value="OPEN" className="bg-slate-900 text-white">OPEN</option>
                    <option value="PENDING" className="bg-slate-900 text-white">PENDING</option>
                    <option value="RESOLVED" className="bg-slate-900 text-white">RESOLVED</option>
                    <option value="CLOSED" className="bg-slate-900 text-white">CLOSED</option>
                  </select>
                </div>

                {/* Priority Selection list */}
                <div className="space-y-1">
                  <label className="text-[10px] font-sans font-bold text-indigo-400">SLA Priority</label>
                  <select
                    value={selectedTicketForReview.priority}
                    onChange={(e) => {
                      const nextPri = e.target.value as TicketPriority;
                      onUpdateTicket(selectedTicketForReview.id, { priority: nextPri });
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 p-2 focus:border-indigo-500 outline-none cursor-pointer font-bold shadow-sm"
                  >
                    <option value="LOW" className="bg-slate-900 text-white font-sans">LOW (24hr)</option>
                    <option value="MEDIUM" className="bg-slate-900 text-white font-sans">MEDIUM (8hr)</option>
                    <option value="HIGH" className="bg-slate-900 text-white font-sans">HIGH (4hr)</option>
                    <option value="URGENT" className="bg-slate-900 text-white font-sans">URGENT (15m)</option>
                  </select>
                </div>
              </div>

              {/* Change Assignee */}
              <div className="space-y-1">
                <label className="text-[10px] font-sans font-bold text-indigo-400">Reassign Personnel Node</label>
                <select
                  value={selectedTicketForReview.assigneeId || ""}
                  onChange={(e) => {
                    const nextAssId = e.target.value;
                    onUpdateTicket(selectedTicketForReview.id, { assigneeId: nextAssId });
                  }}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 p-2 focus:border-indigo-500 outline-none cursor-pointer font-bold shadow-sm"
                >
                  <option value="" className="bg-slate-900 text-slate-500">Unassigned Personnel</option>
                  {agents.map(ag => (
                    <option key={ag.id} value={ag.id} className="bg-slate-900 text-slate-100">
                      {ag.name} ({ag.role === 'SUPER_ADMIN' ? 'Site Administrator' : 'Staff Agent'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Freshdesk Synced Custom Fields */}
            {selectedTicketForReview.customFields && Object.keys(selectedTicketForReview.customFields).length > 0 && (
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl space-y-3 p-4">
                <h5 className="text-[10px] font-mono uppercase tracking-widest text-slate-300 font-bold border-b border-slate-805 pb-1.5 flex items-center justify-between">
                  <span>Custom Fields (Synced)</span>
                  <span className="text-[8px] bg-indigo-500/10 text-indigo-305 px-1.5 py-0.5 rounded border border-indigo-500/25 font-bold font-mono">FRESHDESK v2</span>
                </h5>
                
                <div className="grid grid-cols-1 gap-2 text-xs text-slate-305 max-h-40 overflow-y-auto">
                  {Object.entries(selectedTicketForReview.customFields).map(([key, val]) => {
                    if (val === null || val === undefined || val === '') return null;
                    const friendlyKey = selectedTicketForReview.customFieldLabels?.[key] || key
                      .replace(/_/g, ' ')
                      .split(' ')
                      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(' ');
                    
                    let friendlyVal = String(val);
                    if (typeof val === 'boolean') {
                      friendlyVal = val ? 'Yes' : 'No';
                    }
                    if (Array.isArray(val)) {
                      friendlyVal = val.join(', ');
                    }
                    return (
                      <div key={key} className="flex flex-col border-b border-slate-850 pb-1.5 last:border-0 last:pb-0">
                        <span className="text-[9px] font-bold text-indigo-400 uppercase font-mono">{friendlyKey}</span>
                        <span className="text-slate-200 font-medium pl-1 mt-0.5">{friendlyVal}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Details / SLA timers */}
            <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-3.5">
              <h5 className="text-[10px] font-mono uppercase tracking-widest text-slate-300 font-bold border-b border-slate-805 pb-1.5 flex items-center justify-between">
                <span>Timelines & SLA Bounds</span>
                <span className="text-[8px] text-indigo-400 font-bold font-mono">ENCRYPTION MONITORING</span>
              </h5>
              
              <div className="space-y-2.5 text-xs text-slate-300 font-sans">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-450 font-medium">First Response Target:</span>
                  <span className="font-mono text-slate-100 font-bold">
                    {new Date(selectedTicketForReview.firstResponseDue).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({new Date(selectedTicketForReview.firstResponseDue).toLocaleDateString()})
                  </span>
                </div>

                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-450 font-medium">Resolution Settle Target:</span>
                  <span className="font-mono text-slate-100 font-bold">
                    {new Date(selectedTicketForReview.resolutionDue).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({new Date(selectedTicketForReview.resolutionDue).toLocaleDateString()})
                  </span>
                </div>

                <div className="flex justify-between items-center text-[11px] border-t border-slate-850 pt-2.5">
                  <span className="text-slate-450 font-medium">SLA Breach Incident Status:</span>
                  {selectedTicketForReview.isSlaBreached ? (
                    <span className="text-rose-400 font-black font-mono">⚠️ VIOLATION DETECTED</span>
                  ) : (
                    <span className="text-emerald-400 font-black font-mono">✓ TARGET COMPLIANT</span>
                  )}
                </div>

                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-450 font-medium">Representative Threat Alert:</span>
                  {selectedTicketForReview.burnoutSign ? (
                    <span className="text-rose-450 font-black font-mono flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-rose-550 animate-pulse" />
                      <span>BURNOUT DANGER</span>
                    </span>
                  ) : (
                    <span className="text-indigo-450 font-bold font-mono">NOMINAL REFRESH STATE</span>
                  )}
                </div>
              </div>
            </div>

            {/* AI Response Drafting block */}
            <div className="space-y-3 pt-2">
              <div className="flex justify-between items-center">
                <h5 className="text-[10px] font-mono uppercase tracking-widest text-indigo-400 font-bold">Autopilot Draft Responder</h5>
                <button
                  onClick={() => generateAiDraft(selectedTicketForReview)}
                  className="text-[9px] font-black font-sans text-indigo-300 hover:text-white bg-indigo-500/10 border border-indigo-500/20 px-2 py-1 rounded-lg hover:bg-slate-800 transition active:scale-95 cursor-pointer flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-indigo-400" />
                  <span>REFRESH DRAFT</span>
                </button>
              </div>

              <div className="w-full bg-slate-950 border border-slate-805 rounded-xl p-3 min-h-[140px] max-h-[220px] overflow-y-auto text-[11px] text-slate-350 leading-relaxed whitespace-pre-wrap font-sans relative shadow-inner select-text">
                {draftingForTicket?.id === selectedTicketForReview.id ? (
                  <span className="text-indigo-400 animate-pulse font-bold font-sans">
                     Contacting telemetry model inside secure cloud segment, drafting resolver mail...
                  </span>
                ) : aiDraftOutput || "Ready to draft an empathetic auto-response. Call the responder from above!"}

                {aiDraftOutput && draftingForTicket?.id !== selectedTicketForReview.id && (
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(aiDraftOutput);
                      setCopiedDraft(true);
                      setTimeout(() => setCopiedDraft(false), 2000);
                    }}
                    className="absolute bottom-2 right-2 px-2.5 py-1 bg-indigo-500/15 border border-indigo-550/20 text-[10px] text-indigo-305 rounded hover:bg-slate-850 active:scale-95 transition cursor-pointer font-bold font-sans"
                  >
                    {copiedDraft ? "COPIED ✓" : "COPY ACTION"}
                  </button>
                )}
              </div>
            </div>

          </div>
        )}
      </div>

    </div>
  );
}

function AgentApiKeyCard({ agent, onUpdateKey }: { agent: User; onUpdateKey?: (id: string, key: string) => Promise<void> }) {
  const [editedKey, setEditedKey] = useState(agent.apiKey || '');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Sync state if agent selector changes
  useEffect(() => {
    setEditedKey(agent.apiKey || '');
    setIsEditing(false);
  }, [agent]);

  const handleSave = async () => {
    if (!onUpdateKey) return;
    setSaving(true);
    await onUpdateKey(agent.id, editedKey);
    setSaving(false);
    setIsEditing(false);
  };

  return (
    <div className="bg-slate-950/30 border border-slate-850 rounded-xl p-4 flex flex-col justify-between">
      <div className="space-y-1.5">
        <div className="flex justify-between items-center">
          <span className="text-slate-400 font-mono text-[9px] uppercase block font-bold">API Key Vault</span>
          <span className="text-[8px] bg-emerald-500/10 text-emerald-450 border border-emerald-500/20 font-bold px-1 py-0.5 rounded uppercase tracking-wider font-mono">
            SECURED AES
          </span>
        </div>
        
        {isEditing ? (
          <div className="space-y-2">
            <input
              type="text"
              value={editedKey}
              onChange={(e) => setEditedKey(e.target.value)}
              placeholder="e.g. sk_fd_live_abcdefg12345"
              className="w-full bg-slate-900 border border-slate-800 px-2.5 py-1.5 text-slate-100 placeholder-slate-500 rounded text-xs outline-none focus:border-indigo-500 transition font-mono"
            />
          </div>
        ) : (
          <div className="bg-slate-900/50 px-2.5 py-2.5 rounded border border-slate-850 flex items-center justify-between font-mono text-[11px] text-indigo-300">
            <span className="truncate max-w-[140px] text-slate-400 font-medium">
              {agent.apiKey ? agent.apiKey.replace(/.(?=.{4})/g, "•") : "No API credentials configured."}
            </span>
            <span className="text-[8px] text-slate-500 select-none">MASKED</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 pt-3 border-t border-slate-850 mt-3.5">
        {isEditing ? (
          <>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold rounded text-[11px] font-sans active:scale-[0.98] transition cursor-pointer"
            >
              {saving ? 'Encrypting...' : 'Save Credentials'}
            </button>
            <button
              onClick={() => {
                setEditedKey(agent.apiKey || '');
                setIsEditing(false);
              }}
              className="py-1.5 px-2 bg-slate-800 hover:bg-slate-705 text-slate-300 rounded text-[11px] font-medium transition cursor-pointer"
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            onClick={() => setIsEditing(true)}
            className="w-full py-1.5 bg-slate-900/60 hover:bg-slate-800/80 text-slate-200 hover:text-white font-bold rounded-lg text-[11px] font-sans transition flex items-center justify-center gap-1.5 cursor-pointer border border-slate-800 hover:border-slate-700"
          >
            <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
            <span>Overwrite API Credentials</span>
          </button>
        )}
      </div>
    </div>
  );
}
