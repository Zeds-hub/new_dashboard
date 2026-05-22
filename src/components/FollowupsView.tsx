import React, { useState, useMemo, useEffect } from 'react';
import { 
  ClipboardList, 
  Search, 
  Filter, 
  FileDown, 
  RefreshCw, 
  User, 
  Check, 
  X, 
  ChevronDown, 
  ChevronUp, 
  Copy, 
  Edit3, 
  Plus, 
  TrendingUp, 
  Clock, 
  Database, 
  ShieldAlert, 
  Printer, 
  CheckCircle, 
  Grid, 
  ArrowUp, 
  ArrowDown, 
  CheckCircle2, 
  HelpCircle,
  Bell,
  FileText
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as ChartTooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { Ticket, User as SystemUser, Role, TicketStatus, TicketPriority } from '../types';
import { initAuth, googleSignIn, logout } from '../lib/googleAuth';
import { createGoogleDoc } from '../lib/googleDocs';
import { User as FirebaseUser } from 'firebase/auth';

interface FollowupsViewProps {
  tickets: Ticket[];
  agents: SystemUser[];
  activeRole: Role;
  onUpdateTicket: (id: string, updates: { status?: TicketStatus; priority?: TicketPriority; assigneeId?: string }) => void;
  triggerSync: () => void;
  syncing: boolean;
}

// Dash layout mapping according to user master prompt style
const CATEGORY_DASHES: Record<string, string> = {
  'Pending': '--',
  'Billing': '---',
  'Orders & Dispatch': '---',
  'Integrations': '--',
  'Mobile': '--',
  'Shipper Portal': '---',
  'Waiting for Response': '--',
  'Resolved': '-'
};

// Main operational business categories requested
const DEFAULT_CATEGORIES = [
  'Pending',
  'Billing',
  'Orders & Dispatch',
  'Integrations',
  'Mobile',
  'Shipper Portal',
  'Waiting for Response',
  'Resolved'
];

export default function FollowupsView({ 
  tickets, 
  agents, 
  activeRole, 
  onUpdateTicket,
  triggerSync,
  syncing 
}: FollowupsViewProps) {

  // Dynamic state for inline subject and category overrides
  const [subjectOverrides, setSubjectOverrides] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem('followups_subject_overrides') || '{}');
    } catch {
      return {};
    }
  });

  const [categoryOverrides, setCategoryOverrides] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem('followups_category_overrides') || '{}');
    } catch {
      return {};
    }
  });

  // Reorder-able categories state
  const [categoriesOrder, setCategoriesOrder] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('followups_categories_order');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [...DEFAULT_CATEGORIES];
  });

  // Collapsed categories state
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState<string>('ALL');
  const [filterAgent, setFilterAgent] = useState<string>('ALL');

  // Copy Feedback state
  const [copyFeedback, setCopyFeedback] = useState<Record<string, boolean>>({});
  const [copiedEntire, setCopiedEntire] = useState(false);

  // Active click-edit ticket model
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [editSubjectInput, setEditSubjectInput] = useState('');
  const [editCategorySelect, setEditCategorySelect] = useState('');
  const [editStatusSelect, setEditStatusSelect] = useState<TicketStatus>('OPEN');
  const [editPrioritySelect, setEditPrioritySelect] = useState<TicketPriority>('MEDIUM');
  const [editAssigneeSelect, setEditAssigneeSelect] = useState('');

  // Google Docs Integration States
  const [googleUser, setGoogleUser] = useState<FirebaseUser | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [exportingDoc, setExportingDoc] = useState(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
      }
    );
    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, []);

  const handleExportGoogleDoc = async () => {
    try {
      let token = googleToken;
      let user = googleUser;

      if (!token) {
        setExportingDoc(true);
        const result = await googleSignIn();
        if (result) {
          token = result.accessToken;
          user = result.user;
          setGoogleUser(user);
          setGoogleToken(token);
        } else {
          setExportingDoc(false);
          return;
        }
      }

      if (!token) {
        alert("Failed to authenticate with Google Docs scopes. Please verify permissions.");
        setExportingDoc(false);
        return;
      }

      const confirmed = window.confirm(
        `Export current Operational Followups Handover Sheet directly to a new Google Doc?`
      );
      if (!confirmed) {
        setExportingDoc(false);
        return;
      }

      setExportingDoc(true);
      const title = `Zed's Hub - Follow Ups Dispatch Handover (${new Date().toLocaleDateString()})`;
      const content = buildPlainTextSheet(classifiedGroups, categoriesOrder);

      const documentId = await createGoogleDoc(title, content, token);
      const docUrl = `https://docs.google.com/document/d/${documentId}/edit`;

      const viewResult = window.confirm(
        `Successfully created Google Document "${title}"!\n\nWould you like to open it in a new tab now?`
      );
      if (viewResult) {
        window.open(docUrl, '_blank');
      }
    } catch (err: any) {
      console.error("Google Docs Export Error:", err);
      alert(`Google Docs Export Failed: ${err.message || err}`);
    } finally {
      setExportingDoc(false);
    }
  };

  // Save overrides to localStorage
  useEffect(() => {
    localStorage.setItem('followups_subject_overrides', JSON.stringify(subjectOverrides));
  }, [subjectOverrides]);

  useEffect(() => {
    localStorage.setItem('followups_category_overrides', JSON.stringify(categoryOverrides));
  }, [categoryOverrides]);

  useEffect(() => {
    localStorage.setItem('followups_categories_order', JSON.stringify(categoriesOrder));
  }, [categoriesOrder]);

  // Sync Timestamp Info
  const [lastRefreshedAt, setLastRefreshedAt] = useState(() => new Date().toLocaleTimeString());
  useEffect(() => {
    if (!syncing) {
      setLastRefreshedAt(new Date().toLocaleTimeString());
    }
  }, [syncing, tickets]);

  // Clean formatting utility
  const formatSubjectAndId = (subject: string, ticketId: string | number) => {
    let cleanSubject = subject || 'No Subject';
    if (!cleanSubject.toLowerCase().startsWith('re:')) {
      cleanSubject = `Re: ${cleanSubject}`;
    }
    
    let formattedId = String(ticketId);
    if (/^\d+$/.test(formattedId)) {
      formattedId = `FE${formattedId}`;
    }
    return `${cleanSubject} - ${formattedId}`;
  };

  // Rule-based classification engine matching guidelines
  const classifyTicket = (t: Ticket): string => {
    // 1. Check manual client-side override first
    if (categoryOverrides[t.id]) {
      return categoryOverrides[t.id];
    }

    const status = (t.status || '').toUpperCase();
    
    // Resolved statuses
    if (status === 'RESOLVED' || status === 'CLOSED') {
      return 'Resolved';
    }

    const subject = (t.subject || '').toLowerCase();
    const group = (t.groupName || '').toLowerCase();
    const customFields = JSON.stringify(t.customFields || {}).toLowerCase();
    const tags = (t.customFields?.tags || []).map((tg: string) => tg.toLowerCase());

    // Billing Category
    if (
      subject.includes('invoice') || subject.includes('quote') || subject.includes('billing') || 
      subject.includes('charge') || subject.includes('payment') ||
      group.includes('billing') || group.includes('finance') ||
      customFields.includes('billing') || tags.includes('billing')
    ) {
      return 'Billing';
    }

    // Integrations Category
    if (
      subject.includes('edi') || subject.includes('api') || subject.includes('integration') || 
      subject.includes('webhook') || subject.includes('xml') || subject.includes('payload') ||
      group.includes('integration') || group.includes('api')
    ) {
      return 'Integrations';
    }

    // Orders & Dispatch
    if (
      subject.includes('driver') || subject.includes('manifest') || subject.includes('dispatch') || 
      subject.includes('order') || subject.includes('freight') || subject.includes('fleet') || 
      subject.includes('printing') || group.includes('dispatch') || group.includes('order')
    ) {
      return 'Orders & Dispatch';
    }

    // Mobile Category
    if (
      subject.includes('app') || subject.includes('android') || subject.includes('iphone') || 
      subject.includes('ios') || subject.includes('mobile') || subject.includes('russ') ||
      group.includes('mobile')
    ) {
      return 'Mobile';
    }

    // Shipper Portal
    if (
      subject.includes('portal') || subject.includes('shipper') || subject.includes('control tower') || 
      subject.includes('access') || subject.includes('tgh') || group.includes('portal')
    ) {
      return 'Shipper Portal';
    }

    // Waiting for Response
    if (status === 'PENDING') {
      return 'Waiting for Response';
    }

    return 'Pending';
  };

  // Group tickets and filter
  const classifiedGroups = useMemo(() => {
    const groups: Record<string, Ticket[]> = {};
    categoriesOrder.forEach(cat => {
      groups[cat] = [];
    });

    tickets.forEach(ticket => {
      // Apply filters
      if (filterPriority !== 'ALL' && ticket.priority !== filterPriority) return;
      if (filterAgent !== 'ALL' && ticket.assigneeId !== filterAgent) return;

      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        // search over Subject, ID, custom segment, assignee name
        const matchSubject = ticket.subject.toLowerCase().includes(query);
        const matchId = String(ticket.freshdeskId).includes(query);
        const matchAssignee = (ticket.assigneeName || '').toLowerCase().includes(query);
        const matchCustom = JSON.stringify(ticket.customFields || {}).toLowerCase().includes(query);
        
        if (!matchSubject && !matchId && !matchAssignee && !matchCustom) {
          return;
        }
      }

      const category = classifyTicket(ticket);
      // Ensure group list exists
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(ticket);
    });

    // Sort within each group: latest created/updated first
    Object.keys(groups).forEach(cat => {
      groups[cat].sort((a,b) => new Date(b.createdTime).getTime() - new Date(a.createdTime).getTime());
    });

    return groups;
  }, [tickets, categoriesOrder, subjectOverrides, categoryOverrides, searchQuery, filterPriority, filterAgent]);

  // Build the text block representating the Followup Handover Sheet
  const buildPlainTextSheet = (groups: Record<string, Ticket[]>, order: string[]) => {
    let plainText = "Follow Ups:--\n\n";
    order.forEach(category => {
      const list = groups[category] || [];
      if (list.length === 0) return; // Only print active operational sections

      const dashes = CATEGORY_DASHES[category] || '--';
      plainText += `${category}:${dashes}\n\n`;

      list.forEach(t => {
        const subj = subjectOverrides[t.id] || t.subject;
        plainText += `${formatSubjectAndId(subj, t.freshdeskId || t.id)}\n`;
      });
      plainText += "\n";
    });
    return plainText.trim();
  };

  // Plain Text Clip copy
  const handleCopySection = (categoryName: string, ticketsList: Ticket[]) => {
    const dashes = CATEGORY_DASHES[categoryName] || '--';
    let output = `${categoryName}:${dashes}\n\n`;
    ticketsList.forEach(t => {
      const subj = subjectOverrides[t.id] || t.subject;
      output += `${formatSubjectAndId(subj, t.freshdeskId || t.id)}\n`;
    });

    navigator.clipboard.writeText(output);
    setCopyFeedback(prev => ({ ...prev, [categoryName]: true }));
    setTimeout(() => {
      setCopyFeedback(prev => ({ ...prev, [categoryName]: false }));
    }, 2000);
  };

  const handleCopyEntireSheet = () => {
    const textBlob = buildPlainTextSheet(classifiedGroups, categoriesOrder);
    navigator.clipboard.writeText(textBlob);
    setCopiedEntire(true);
    setTimeout(() => setCopiedEntire(false), 2000);
  };

  // Reordering helpers (Up / Down)
  const handleMoveCategory = (direction: 'UP' | 'DOWN', index: number) => {
    const newOrder = [...categoriesOrder];
    if (direction === 'UP' && index > 0) {
      const temp = newOrder[index];
      newOrder[index] = newOrder[index - 1];
      newOrder[index - 1] = temp;
    } else if (direction === 'DOWN' && index < newOrder.length - 1) {
      const temp = newOrder[index];
      newOrder[index] = newOrder[index + 1];
      newOrder[index + 1] = temp;
    }
    setCategoriesOrder(newOrder);
  };

  // Exporters
  const handleExportDocx = () => {
    const sheetText = buildPlainTextSheet(classifiedGroups, categoriesOrder);
    const blob = new Blob([sheetText], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `Follow_Ups_Handover_Sheet.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPdf = () => {
    window.print();
  };

  const handleExportCsv = () => {
    const csvRows = ['Operational Category,Formatted Entry,Subject,Ticket ID,Original Priority,Original Status'];
    categoriesOrder.forEach(category => {
      const list = classifiedGroups[category] || [];
      list.forEach(t => {
        const subj = subjectOverrides[t.id] || t.subject;
        const entry = formatSubjectAndId(subj, t.freshdeskId || t.id);
        const cleanEntry = entry.replace(/"/g, '""');
        const cleanSubj = subj.replace(/"/g, '""');
        csvRows.push(`"${category}","${cleanEntry}","${cleanSubj}","FE${t.freshdeskId || t.id}","${t.priority}","${t.status}"`);
      });
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `Follow_Ups_Manifest.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Inline Quick-Edit Trigger
  const handleOpenEdit = (t: Ticket) => {
    setEditingTicket(t);
    setEditSubjectInput(subjectOverrides[t.id] || t.subject);
    setEditCategorySelect(classifyTicket(t));
    setEditStatusSelect(t.status);
    setEditPrioritySelect(t.priority);
    setEditAssigneeSelect(t.assigneeId || 'UNASSIGNED');
  };

  const handleSaveEdit = () => {
    if (!editingTicket) return;

    // 1. Save local subject override
    setSubjectOverrides(prev => ({
      ...prev,
      [editingTicket.id]: editSubjectInput
    }));

    // 2. Save local manual category override
    setCategoryOverrides(prev => ({
      ...prev,
      [editingTicket.id]: editCategorySelect
    }));

    // 3. Trigger server update for status, priority, and assigneeId if changed
    const needsServerUpdate = 
      editStatusSelect !== editingTicket.status || 
      editPrioritySelect !== editingTicket.priority || 
      (editAssigneeSelect !== (editingTicket.assigneeId || 'UNASSIGNED'));

    if (needsServerUpdate) {
      onUpdateTicket(editingTicket.id, {
        status: editStatusSelect,
        priority: editPrioritySelect,
        assigneeId: editAssigneeSelect === 'UNASSIGNED' ? undefined : editAssigneeSelect
      });
    }

    setEditingTicket(null);
  };

  // Re-initialize default layout config
  const handleResetLayout = () => {
    setCategoriesOrder([...DEFAULT_CATEGORIES]);
    setCategoryOverrides({});
    setSubjectOverrides({});
    setCollapsedCategories({});
  };

  // Recharts metric calculations for GOODFOOD style visuals
  const barChartData = useMemo(() => {
    return categoriesOrder.map(cat => ({
      name: cat,
      volume: (classifiedGroups[cat] || []).length
    })).filter(item => item.volume > 0);
  }, [classifiedGroups, categoriesOrder]);

  // Overall performance KPIs (Simulated concentric rating metadata matching GOODFOOD format)
  const kpiData = useMemo(() => {
    let totalAll = 0;
    let resolvedAll = 0;
    let slaComplianceAll = 0;
    
    tickets.forEach(t => {
      totalAll++;
      if (t.status === 'RESOLVED' || t.status === 'CLOSED') {
        resolvedAll++;
      }
      if (!t.isSlaBreached) {
        slaComplianceAll++;
      }
    });

    const complianceRatio = totalAll > 0 ? Math.round((slaComplianceAll / totalAll) * 100) : 92;
    const resolutionRatio = totalAll > 0 ? Math.round((resolvedAll / totalAll) * 100) : 85;
    
    return {
      slaCompliance: complianceRatio,
      resolutionRate: resolutionRatio,
      shiftCompletion: 85 // standard daily target
    };
  }, [tickets]);

  return (
    <div id="followups-operations-dashboard" className="w-full space-y-6 animate-fadeIn pb-12">
      
      {/* 1. TOP LIGHT GLASS BAR - Clean GOODFOOD Style Header */}
      <div className="no-print bg-white/95 backdrop-blur-xl border border-slate-200 shadow-sm rounded-2xl px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-50 border border-indigo-100 flex items-center justify-center rounded-xl text-indigo-600 shadow-xs">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800 tracking-tight">Followups Dispatch</h1>
            <p className="text-xs text-slate-500 font-medium">Real-time Shift Handover & Escalation Queue</p>
          </div>
        </div>

        {/* Live status indicators & Sticky search and action filters bar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-xs sm:w-60">
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Subject or ID..."
              className="w-full text-xs font-mono bg-slate-50 border border-slate-200 text-slate-700 placeholder:text-slate-400 rounded-xl pl-9 pr-8 py-2 outline-none focus:ring-1 focus:ring-slate-300 focus:border-slate-400 focus:bg-white transition"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 p-1 rounded-xl">
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="bg-transparent text-[11px] font-bold text-slate-600 outline-none px-2 py-0.5 cursor-pointer"
            >
              <option value="ALL">All Priorities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>

          <button
            onClick={triggerSync}
            disabled={syncing}
            className={`p-2 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-500 rounded-xl transition ${syncing ? 'opacity-50' : ''}`}
            title="Reload from Freshdesk"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleResetLayout}
            className="text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-2 rounded-xl border border-slate-200 transition"
          >
            Clear Settings Overrides
          </button>
        </div>
      </div>

      {/* 2. DYNAMIC ANALYTICS GRID ROW - Inspired directly by the concentric graphics and modern bar charts */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Overlapping concentric circle charts module ("Your Rating" style visual) */}
        <div className="bg-white/95 border border-slate-200 shadow-sm rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Operations Quality Ratio</span>
            <p className="text-[11px] text-slate-450 mt-1 font-medium">Concentric Support Health Index</p>
          </div>

          {/* Concentric Circle Visual Rendering */}
          <div className="my-6 flex items-center justify-center">
            <div className="relative w-40 h-40 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                {/* Track 1: SLA ratio */}
                <circle cx="80" cy="80" r="60" stroke="#f1f5f9" strokeWidth="12" fill="none" />
                <circle cx="80" cy="80" r="60" stroke="#06b6d4" strokeWidth="12" fill="none"
                  strokeDasharray={`${2 * Math.PI * 60}`}
                  strokeDashoffset={`${2 * Math.PI * 60 * (1 - kpiData.slaCompliance / 100)}`}
                  strokeLinecap="round"
                />

                {/* Track 2: Resolution ratio */}
                <circle cx="80" cy="80" r="44" stroke="#f1f5f9" strokeWidth="12" fill="none" />
                <circle cx="80" cy="80" r="44" stroke="#f97316" strokeWidth="12" fill="none"
                  strokeDasharray={`${2 * Math.PI * 44}`}
                  strokeDashoffset={`${2 * Math.PI * 44 * (1 - kpiData.resolutionRate / 100)}`}
                  strokeLinecap="round"
                />

                {/* Track 3: Shift Completion ratio */}
                <circle cx="80" cy="80" r="28" stroke="#f1f5f9" strokeWidth="12" fill="none" />
                <circle cx="80" cy="80" r="28" stroke="#8b5cf6" strokeWidth="12" fill="none"
                  strokeDasharray={`${2 * Math.PI * 28}`}
                  strokeDashoffset={`${2 * Math.PI * 28 * (1 - kpiData.shiftCompletion / 100)}`}
                  strokeLinecap="round"
                />
              </svg>

              {/* Central text display */}
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-xl font-extrabold text-slate-800">{kpiData.slaCompliance}%</span>
                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Health Index</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1">
                <span className="w-2   h-2 rounded-full bg-cyan-500" />
                <span className="text-[13px] font-extrabold text-slate-700">{kpiData.slaCompliance}%</span>
              </div>
              <p className="text-[9px] text-slate-400 uppercase font-mono font-bold">SLA Adherence</p>
            </div>
            <div className="text-center border-x border-slate-100">
              <div className="flex items-center justify-center gap-1">
                <span className="w-2 h-2 rounded-full bg-orange-500" />
                <span className="text-[13px] font-extrabold text-slate-700">{kpiData.resolutionRate}%</span>
              </div>
              <p className="text-[9px] text-slate-400 uppercase font-mono font-bold">Resolved Rate</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1">
                <span className="w-2 h-2 rounded-full bg-purple-500" />
                <span className="text-[13px] font-extrabold text-slate-700">{kpiData.shiftCompletion}%</span>
              </div>
              <p className="text-[9px] text-slate-400 uppercase font-mono font-bold">Shift Complete</p>
            </div>
          </div>
        </div>

        {/* Workload Index thin bar-chart mimicking the clean "Revenue" representation */}
        <div className="bg-white/95 border border-slate-200 shadow-sm rounded-2xl p-5 flex flex-col justify-between lg:col-span-2">
          <div className="flex justify-between items-center mb-4">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Escalation Workload volume</span>
              <p className="text-xs text-slate-700 font-bold">Category Distribution Load index</p>
            </div>
            <span className="bg-emerald-50 text-emerald-600 font-mono font-bold text-[10px] px-2 py-0.5 rounded-full border border-emerald-100">
              Active Backlog size
            </span>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  stroke="#94a3b8" 
                  fontSize={9} 
                  tickLine={false} 
                  axisLine={false}
                  tickFormatter={(val) => val.length > 12 ? `${val.substring(0,10)}..` : val}
                />
                <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} axisLine={false} />
                <ChartTooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  labelStyle={{ color: '#1e293b', fontWeight: 'bold', fontSize: '10px' }}
                />
                <Bar dataKey="volume" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="text-[10px] text-slate-450 italic mt-3 font-mono">
            * Operational queue categories are auto-generated from subject algorithms in real time.
          </p>
        </div>
      </div>

      {/* 3. SPLIT MAIN LAYOUT: Left is the dispatch controller board; Right is the real-time Slack/Teams Plain Text copy module */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* Dynamic Dispatch Category Board - Collapsible, reorderable, inline renamable */}
        <div className="xl:col-span-8 space-y-4">
          <div className="no-print bg-white/95 border border-slate-200 shadow-xs rounded-2xl px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h2 className="text-xs font-mono font-bold text-slate-700 uppercase tracking-widest">
                Active Operations Controller Board
              </h2>
            </div>
            <div className="text-[10px] font-mono text-slate-500 font-medium">
              Click individual entry line to quick edit/rename/reclassify.
            </div>
          </div>

          {/* Render individual operational sections */}
          {categoriesOrder.map((category, index) => {
            const list = classifiedGroups[category] || [];
            const isCollapsed = collapsedCategories[category] || false;
            const dashes = CATEGORY_DASHES[category] || '--';

            return (
              <div 
                key={category} 
                className={`bg-white border rounded-xl shadow-xs overflow-hidden transition-all duration-200 ${
                  isCollapsed ? 'border-slate-100 bg-slate-50/50' : 'border-slate-200/80'
                }`}
              >
                {/* Category Header Bar with customized interactive reordering, collapsing, copying */}
                <div className="bg-slate-50/70 border-b border-slate-100 px-4 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <button 
                      onClick={() => setCollapsedCategories(prev => ({ ...prev, [category]: !isCollapsed }))}
                      className="text-slate-400 hover:text-slate-600 focus:outline-none transition"
                      title={isCollapsed ? "Expand Category" : "Collapse Category"}
                    >
                      {isCollapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xs font-mono font-bold text-slate-800">
                        {category}:{dashes}
                      </span>
                      <span className="bg-slate-200/80 text-slate-600 font-mono font-black text-[9px] px-1.5 py-0.2 rounded-full">
                        {list.length}
                      </span>
                    </div>
                  </div>

                  {/* Actions inside header */}
                  <div className="no-print flex items-center gap-1">
                    {/* Compact Move controls */}
                    <button 
                      onClick={() => handleMoveCategory('UP', index)}
                      disabled={index === 0}
                      className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-200/80 rounded transition disabled:opacity-30 disabled:hover:bg-transparent"
                      title="Move Group Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={() => handleMoveCategory('DOWN', index)}
                      disabled={index === categoriesOrder.length - 1}
                      className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-200/80 rounded transition disabled:opacity-30 disabled:hover:bg-transparent"
                      title="Move Group Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>

                    <span className="text-slate-300 mx-1">|</span>

                    {/* Section Copy Button */}
                    <button 
                      onClick={() => handleCopySection(category, list)}
                      disabled={list.length === 0}
                      className="flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-200/80 px-2 py-1 rounded transition disabled:opacity-30 disabled:hover:bg-transparent"
                      title="Copy just this category lines to clipboard"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copyFeedback[category] ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* Tickets lines content list (displays exact NOC layout guidelines) */}
                {!isCollapsed && (
                  <div className="divide-y divide-slate-100">
                    {list.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-slate-400 italic font-mono font-medium">
                        No outstanding followups identified in this segment.
                      </div>
                    ) : (
                      list.map(t => {
                        const subj = subjectOverrides[t.id] || t.subject;
                        const formattedEntry = formatSubjectAndId(subj, t.freshdeskId || t.id);
                        
                        return (
                          <div 
                            key={t.id}
                            onClick={() => handleOpenEdit(t)}
                            className="group flex items-center justify-between px-4 py-2 hover:bg-indigo-50/40 cursor-pointer transition select-none"
                            title="Click to quickly modify, rename subject or reclassify category"
                          >
                            <div className="flex items-center gap-3 w-0 flex-1">
                              <span className={`w-1.5 h-1.5 rounded-full ${
                                t.priority === 'URGENT' ? 'bg-rose-500' :
                                t.priority === 'HIGH' ? 'bg-orange-500' :
                                t.priority === 'MEDIUM' ? 'bg-cyan-500' : 'bg-slate-300'
                              }`} />
                              <div className="font-mono text-xs text-slate-700 truncate font-semibold">
                                {formattedEntry}
                              </div>
                            </div>

                            {/* Icons and interactive values visible on hover */}
                            <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition duration-150">
                              <span className="text-[9px] font-mono font-bold bg-indigo-50 text-indigo-600 px-1.5 py-0.2 rounded border border-indigo-150">
                                {t.assigneeName || 'Unassigned'}
                              </span>
                              <span className="text-[9px] text-slate-400 font-mono">
                                {new Date(t.createdTime).toLocaleDateString()}
                              </span>
                              <Edit3 className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 ml-1" />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        
        {/* RIGHT SIDEBAR PANEL: Slack / Teams Copy-Paste Live Manifest Clipboard Box */}
        <div className="no-print xl:col-span-4 sticky top-6">
          <div className="bg-slate-900 border border-slate-800 shadow-xl rounded-2xl p-5 text-white flex flex-col justify-between space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-indigo-500 animate-ping" />
                <span className="text-xs font-mono font-extrabold uppercase tracking-widest text-[#00E5FF]">
                  Copy-Paste Terminal Center
                </span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono font-medium">Slack / Teams Mode</span>
            </div>

            <p className="text-xs text-slate-400 font-medium leading-relaxed">
              This widget renders the active followup items in a continuous NOC logs handover format. As categories are reordered, collapsed, or updated, this block synchronizes immediately.
            </p>

            {/* Structured readout scroll text-area */}
            <div className="relative">
              <pre className="w-full h-80 bg-slate-950/90 border border-slate-850 rounded-xl p-4 text-xs font-mono text-emerald-350 overflow-y-auto whitespace-pre-wrap select-all leading-relaxed">
                {buildPlainTextSheet(classifiedGroups, categoriesOrder)}
              </pre>
              
              <div className="absolute top-2 right-2 flex items-center gap-1.5">
                <span className="bg-slate-900 text-slate-400 text-[9px] font-mono font-bold px-2 py-0.5 rounded border border-slate-800">
                  Ready
                </span>
              </div>
            </div>

            {/* Quick-Copy Trigger button */}
            <button
              onClick={handleCopyEntireSheet}
              className="w-full py-3 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-405 hover:to-indigo-505 text-white font-extrabold font-mono text-xs uppercase tracking-wider rounded-xl transition cursor-pointer active:scale-[98%] shadow-lg shadow-indigo-950/80 flex items-center justify-center gap-2"
            >
              <Copy className="w-4 h-4" />
              <span>{copiedEntire ? 'Copied to Clipboard!' : 'Copy Entire Handover Sheet'}</span>
            </button>

            {/* Administrative Export manifest section */}
            {googleUser && (
              <div className="flex items-center justify-between text-[10px] bg-slate-950/50 border border-slate-850 px-3 py-2 rounded-xl text-slate-400 font-sans no-print">
                <span className="truncate max-w-[200px]" title={googleUser.email || ''}>
                  Connected: {googleUser.email}
                </span>
                <button 
                  onClick={logout}
                  className="text-rose-400 hover:text-rose-300 font-bold cursor-pointer hover:underline"
                >
                  Sign Out
                </button>
              </div>
            )}

            <div className="border-t border-slate-800 pt-3.5 grid grid-cols-4 gap-2">
              <button
                onClick={handleExportPdf}
                className="flex flex-col items-center justify-center gap-1 p-2 bg-slate-950 border border-slate-800 hover:bg-slate-850 text-rose-400 hover:text-rose-350 rounded-xl transition cursor-pointer"
                title="Save clean print output"
              >
                <Printer className="w-4 h-4" />
                <span className="text-[9px] font-bold uppercase font-mono tracking-widest">PDF Print</span>
              </button>

              <button
                onClick={handleExportDocx}
                className="flex flex-col items-center justify-center gap-1 p-2 bg-slate-950 border border-slate-800 hover:bg-slate-850 text-indigo-450 hover:text-indigo-350 rounded-xl transition cursor-pointer"
                title="Download direct text handover ledger file"
              >
                <FileDown className="w-4 h-4" />
                <span className="text-[9px] font-bold uppercase font-mono tracking-widest">TXT File</span>
              </button>

              <button
                onClick={handleExportCsv}
                className="flex flex-col items-center justify-center gap-1 p-2 bg-slate-950 border border-slate-800 hover:bg-slate-850 text-emerald-450 hover:text-emerald-350 rounded-xl transition cursor-pointer"
                title="Export values spreadsheet CSV"
              >
                <FileDown className="w-4 h-4" />
                <span className="text-[9px] font-bold uppercase font-mono tracking-widest">CSV Data</span>
              </button>

              <button
                onClick={handleExportGoogleDoc}
                disabled={exportingDoc}
                className="flex flex-col items-center justify-center gap-1 p-2 bg-slate-950 border border-slate-800 hover:bg-slate-850 text-cyan-400 hover:text-cyan-333 rounded-xl transition cursor-pointer disabled:opacity-50"
                title="Create Google Doc instantly"
              >
                <FileText className="w-4 h-4" />
                <span className="text-[9px] font-bold uppercase font-mono tracking-widest leading-none">
                  {exportingDoc ? "Saving..." : "Google Doc"}
                </span>
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* 4. MODAL DRAWER DIALOG: Interactive Inline Editor */}
      {editingTicket && (
        <div className="no-print fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl w-full max-w-lg overflow-hidden animate-scaleIn">
            
            {/* Header */}
            <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-indigo-600" />
                <span className="text-sm font-bold text-slate-800 font-mono">
                  Quick Modifier Center: ID #{editingTicket.freshdeskId || editingTicket.id}
                </span>
              </div>
              <button 
                onClick={() => setEditingTicket(null)}
                className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-200/50 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Inputs Form Body */}
            <div className="px-6 py-5 space-y-4">
              
              {/* Renaming the Subject line */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  Subject Override Title
                </label>
                <input 
                  type="text"
                  value={editSubjectInput}
                  onChange={(e) => setEditSubjectInput(e.target.value)}
                  className="w-full text-xs font-mono bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 rounded-xl p-3 outline-none focus:ring-1 focus:ring-indigo-300 focus:border-indigo-400 transition"
                  placeholder="Subject Line Title..."
                />
              </div>

              {/* Categorization overriding */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  Operational Business Category
                </label>
                <select
                  value={editCategorySelect}
                  onChange={(e) => setEditCategorySelect(e.target.value)}
                  className="w-full text-xs font-mono bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3 outline-none focus:ring-1 focus:ring-indigo-300 focus:border-indigo-400 transition cursor-pointer"
                >
                  {categoriesOrder.map(cat => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-450 italic font-medium">
                  Selecting a category overrides automated rule-based keyword classifications immediately.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Status selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wide font-mono">
                    Status
                  </label>
                  <select
                    value={editStatusSelect}
                    onChange={(e) => setEditStatusSelect(e.target.value as TicketStatus)}
                    className="w-full text-xs bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-indigo-300 focus:border-indigo-400 transition cursor-pointer"
                  >
                    <option value="OPEN">Open</option>
                    <option value="PENDING">Pending (Waiting for Response)</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>

                {/* Priority Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wide font-mono">
                    Priority
                  </label>
                  <select
                    value={editPrioritySelect}
                    onChange={(e) => setEditPrioritySelect(e.target.value as TicketPriority)}
                    className="w-full text-xs bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-indigo-300 focus:border-indigo-400 transition cursor-pointer"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent (NOC Breach Risk)</option>
                  </select>
                </div>
              </div>

              {/* Assignee selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide font-mono">
                  Assigned Operator / Specialist
                </label>
                <select
                  value={editAssigneeSelect}
                  onChange={(e) => setEditAssigneeSelect(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-250 text-slate-800 rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-indigo-300 focus:border-indigo-400 transition cursor-pointer font-mono"
                >
                  <option value="UNASSIGNED">Unassigned Operations Panel</option>
                  {agents.map(ag => (
                    <option key={ag.id} value={ag.id}>
                      {ag.name} ({ag.role.replace('_', ' ')})
                    </option>
                  ))}
                </select>
              </div>

            </div>

            {/* Footer buttons */}
            <div className="bg-slate-50 px-6 py-4 flex justify-end gap-2 border-t border-slate-100">
              <button 
                onClick={() => setEditingTicket(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl transition"
              >
                Cancel
              </button>
              
              <button 
                onClick={handleSaveEdit}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-xs"
              >
                Save Live Overrides
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 5. DEDICATED PRINT CONTAINER: Outputs EXACT plain-text formatting when printing from PDF Exporter */}
      <div className="hidden print:block text-black font-mono p-12 bg-white text-sm leading-relaxed" style={{ fontFamily: 'Courier, monospace' }}>
        <pre className="white-space-pre-wrap">
          {buildPlainTextSheet(classifiedGroups, categoriesOrder)}
        </pre>
      </div>

    </div>
  );
}
