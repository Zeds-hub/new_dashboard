import React, { useState, useMemo } from 'react';
import { 
  FileSpreadsheet, 
  Download, 
  Printer, 
  Calendar, 
  ChevronRight, 
  CheckCircle,
  Settings,
  Filter,
  Eye,
  Columns,
  RefreshCw,
  Search,
  Check,
  Plus,
  Trash2,
  TableProperties
} from 'lucide-react';
import { Ticket, PerformanceMetric } from '../types';

interface ReportsViewProps {
  tickets: Ticket[];
  metrics: PerformanceMetric[];
}

export default function ReportsView({ tickets, metrics }: ReportsViewProps) {
  // 1. Core State
  const [datasetType, setDatasetType] = useState<'TICKETS' | 'AGENTS'>('TICKETS');
  
  // Customization Metadata state
  const [reportTitle, setReportTitle] = useState('CUSTOM INTEGRITY EXPORT LEDGER');
  const [reportDescription, setReportDescription] = useState('Audit compilation report of active support tickets, real-time response times, and compliance metrics.');
  
  // Filters for TICKETS
  const [ticketStatusFilter, setTicketStatusFilter] = useState<string>('ALL');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState<string>('ALL');
  const [ticketGroupFilter, setTicketGroupFilter] = useState<string>('ALL');
  const [ticketSlaFilter, setTicketSlaFilter] = useState<string>('ALL');
  const [ticketSearch, setTicketSearch] = useState('');

  // Filters for AGENTS
  const [minProductivity, setMinProductivity] = useState<number>(0);
  const [burnoutRiskFilter, setBurnoutRiskFilter] = useState<string>('ALL');
  const [agentSearch, setAgentSearch] = useState('');

  // Sorting
  const [ticketSortBy, setTicketSortBy] = useState<string>('freshdeskId');
  const [agentSortBy, setAgentSortBy] = useState<string>('productivityScore');
  const [sortDirection, setSortDirection] = useState<'ASC' | 'DESC'>('DESC');

  // Aggregation / Grouping (Pivot style)
  const [groupBy, setGroupBy] = useState<'NONE' | 'STATUS' | 'PRIORITY' | 'GROUP_NAME'>('NONE');

  // Dynamic Column Selector State
  // Ticket Dataset columns toggles
  const [ticketColumns, setTicketColumns] = useState<Record<string, { label: string; active: boolean }>>({
    freshdeskId: { label: 'Ticket ID', active: true },
    subject: { label: 'Subject', active: true },
    status: { label: 'Status', active: true },
    priority: { label: 'Priority', active: true },
    groupName: { label: 'Support Unit', active: true },
    customGroup: { label: 'Custom Field Group', active: true },
    assigneeName: { label: 'Assignee', active: true },
    createdTime: { label: 'Created Time', active: true },
    isSlaBreached: { label: 'SLA Status', active: true },
    smartCategory: { label: 'Category Classifier', active: false },
    riskCategory: { label: 'Risk Rating', active: false }
  });

  // Agent Dataset columns toggles
  const [agentColumns, setAgentColumns] = useState<Record<string, { label: string; active: boolean }>>({
    userName: { label: 'Agent Name', active: true },
    ticketsHandled: { label: 'Tickets Solved', active: true },
    avgHandlingMinutes: { label: 'Avg Speed (Min)', active: true },
    slaAdherencePercent: { label: 'SLA Adherence', active: true },
    resolutionRate: { label: 'Resolution Rate %', active: true },
    burnoutRiskScore: { label: 'Burnout Stress Index', active: true },
    productivityScore: { label: 'Productivity Index', active: true }
  });

  const ticketEntries = (Object.entries(ticketColumns) as [string, { label: string; active: boolean }][]);
  const agentEntries = (Object.entries(agentColumns) as [string, { label: string; active: boolean }][]);

  // Extraction helpers for filter option lists
  const uniqueGroupNames = useMemo(() => {
    const groups = tickets.map(t => t.groupName).filter((g): g is string => !!g);
    // Include custom cf_group options
    tickets.forEach(t => {
      const gVal = t.customFields?.group || t.customFields?.cf_group;
      if (gVal) groups.push(String(gVal));
    });
    return Array.from(new Set(groups)).sort();
  }, [tickets]);

  // Toggle Column Visibility
  const handleToggleTicketColumn = (key: string) => {
    setTicketColumns(prev => ({
      ...prev,
      [key]: { ...prev[key], active: !prev[key].active }
    }));
  };

  const handleToggleAgentColumn = (key: string) => {
    setAgentColumns(prev => ({
      ...prev,
      [key]: { ...prev[key], active: !prev[key].active }
    }));
  };

  // Helper: Format string values for safe CSV download
  const cleanCsvField = (val: any): string => {
    if (val === undefined || val === null) return '';
    const str = String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  // Compile Final Report Rows (Filters -> Group & Agg -> Sort)
  const reportData = useMemo(() => {
    if (datasetType === 'TICKETS') {
      // 1. Filter Tickets
      let filtered = tickets.filter(t => {
        // Status filter
        if (ticketStatusFilter !== 'ALL' && t.status !== ticketStatusFilter) return false;
        // Priority filter
        if (ticketPriorityFilter !== 'ALL' && t.priority !== ticketPriorityFilter) return false;
        // Group filter
        if (ticketGroupFilter !== 'ALL') {
          const customGrp = t.customFields?.group || t.customFields?.cf_group;
          const matchesBase = t.groupName === ticketGroupFilter;
          const matchesCustom = customGrp && String(customGrp) === ticketGroupFilter;
          if (!matchesBase && !matchesCustom) return false;
        }
        // SLA breach filter
        if (ticketSlaFilter === 'BREACHED' && !t.isSlaBreached) return false;
        if (ticketSlaFilter === 'COMPLIANT' && t.isSlaBreached) return false;
        
        // Search filter
        if (ticketSearch) {
          const term = ticketSearch.toLowerCase();
          const pSubject = (t.subject || '').toLowerCase();
          const pAssignee = (t.assigneeName || '').toLowerCase();
          if (!pSubject.includes(term) && !pAssignee.includes(term)) return false;
        }
        return true;
      });

      // 2. Perform Grouping / Aggregate Pivot if enabled
      if (groupBy !== 'NONE') {
        const groups: Record<string, { count: number; breached: number; pending: number; resolved: number }> = {};
        filtered.forEach(t => {
          let gKey = 'Unknown';
          if (groupBy === 'STATUS') gKey = t.status;
          else if (groupBy === 'PRIORITY') gKey = t.priority;
          else if (groupBy === 'GROUP_NAME') {
            const customGrp = t.customFields?.group || t.customFields?.cf_group;
            gKey = t.groupName || (customGrp ? String(customGrp) : 'Unassigned Node');
          }

          if (!groups[gKey]) {
            groups[gKey] = { count: 0, breached: 0, pending: 0, resolved: 0 };
          }
          groups[gKey].count += 1;
          if (t.isSlaBreached) groups[gKey].breached += 1;
          if (t.status === 'PENDING') groups[gKey].pending += 1;
          if (t.status === 'RESOLVED' || t.status === 'CLOSED') groups[gKey].resolved += 1;
        });

        // Convert grouped hash to array of dynamic rows
        const groupedRows = Object.entries(groups).map(([key, stats]) => {
          const complianceRate = stats.count > 0 
            ? `${Math.round(((stats.count - stats.breached) / stats.count) * 100)}%`
            : '100%';
          return {
            groupKey: key,
            totalTickets: stats.count,
            slaBreaches: stats.breached,
            pendingTickets: stats.pending,
            resolvedTickets: stats.resolved,
            slaComplianceRate: complianceRate
          };
        });

        // Sort grouped results
        groupedRows.sort((a: any, b: any) => {
          let fieldA = a.totalTickets;
          let fieldB = b.totalTickets;
          if (sortDirection === 'ASC') {
            return fieldA > fieldB ? 1 : -1;
          } else {
            return fieldA < fieldB ? 1 : -1;
          }
        });

        return { type: 'GROUPED_TICKETS', rows: groupedRows };
      }

      // 3. Sort plain tickets
      filtered.sort((a, b) => {
        let valA: any = (a as any)[ticketSortBy];
        let valB: any = (b as any)[ticketSortBy];

        if (ticketSortBy === 'customGroup') {
          valA = a.customFields?.group || a.customFields?.cf_group || '';
          valB = b.customFields?.group || b.customFields?.cf_group || '';
        }

        if (typeof valA === 'string') {
          return sortDirection === 'ASC' 
            ? valA.localeCompare(valB)
            : valB.localeCompare(valA);
        } else {
          valA = valA || 0;
          valB = valB || 0;
          return sortDirection === 'ASC' ? (valA - valB) : (valB - valA);
        }
      });

      return { type: 'TICKETS', rows: filtered };
    } else {
      // datasetType === 'AGENTS'
      let filtered = metrics.map((m: any) => {
        const matchedAgent = metrics.find(user => user.userId === m.userId);
        return {
          ...m,
          productivityScore: matchedAgent ? matchedAgent.productivityScore : m.productivityScore
        };
      }).filter(m => {
        // Minimum Productivity threshold
        if (m.productivityScore < minProductivity) return false;
        
        // Burnout Risk Range
        if (burnoutRiskFilter === 'SAFE' && m.burnoutRiskScore >= 50) return false;
        if (burnoutRiskFilter === 'STRESSED' && m.burnoutRiskScore < 75) return false;

        // Search Term
        if (agentSearch) {
          const term = agentSearch.toLowerCase();
          if (!m.userName.toLowerCase().includes(term)) return false;
        }
        return true;
      });

      // Sort Support Operators
      filtered.sort((a, b) => {
        const valA = (a as any)[agentSortBy] || 0;
        const valB = (b as any)[agentSortBy] || 0;
        if (typeof valA === 'string') {
          return sortDirection === 'ASC' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        return sortDirection === 'ASC' ? (valA - valB) : (valB - valA);
      });

      return { type: 'AGENTS', rows: filtered };
    }
  }, [
    datasetType, 
    tickets, 
    metrics, 
    ticketStatusFilter, 
    ticketPriorityFilter, 
    ticketGroupFilter, 
    ticketSlaFilter, 
    ticketSearch,
    minProductivity,
    burnoutRiskFilter,
    agentSearch,
    ticketSortBy,
    agentSortBy,
    sortDirection,
    groupBy
  ]);

  // Handle Export / Download spreadsheet
  const triggerCsvDownload = () => {
    if (reportData.rows.length === 0) return;

    let headers: string[] = [];
    let csvRows: string[][] = [];

    if (reportData.type === 'TICKETS') {
      const activeKeys = ticketEntries
        .filter(([_, conf]) => conf.active)
        .map(([k]) => k);
      
      headers = activeKeys.map(k => ticketColumns[k].label);
      csvRows = reportData.rows.map((t: any) => {
        return activeKeys.map(k => {
          if (k === 'customGroup') {
            return t.customFields?.group || t.customFields?.cf_group || 'none';
          }
          if (k === 'createdTime' || k === 'firstResponseDue' || k === 'resolutionDue') {
            return t[k] ? new Date(t[k]).toLocaleString() : '';
          }
          if (k === 'isSlaBreached') {
            return t.isSlaBreached ? 'BREACHED' : 'COMPLIANT';
          }
          return t[k];
        });
      });
    } else if (reportData.type === 'GROUPED_TICKETS') {
      headers = ['Group Mapping Vector', 'Total Ticket Volume', 'Active SLA Breaches', 'Pending Items', 'Resolved Items', 'SLA Adherence Ratio'];
      csvRows = reportData.rows.map((r: any) => [
        r.groupKey,
        r.totalTickets,
        r.slaBreaches,
        r.pendingTickets,
        r.resolvedTickets,
        r.slaComplianceRate
      ]);
    } else {
      // AGENTS
      const activeKeys = agentEntries
        .filter(([_, conf]) => conf.active)
        .map(([k]) => k);

      headers = activeKeys.map(k => agentColumns[k].label);
      csvRows = reportData.rows.map((m: any) => {
        return activeKeys.map(k => {
          if (k === 'slaAdherencePercent' || k === 'resolutionRate' || k === 'burnoutRiskScore') {
            return `${m[k]}%`;
          }
          return m[k];
        });
      });
    }

    const csvContent = [
      headers.join(','),
      ...csvRows.map(row => row.map(cleanCsvField).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    const cleanTitle = reportTitle.toLowerCase().replace(/[^a-z0-9]/g, '_');
    link.setAttribute("download", `ZedHub_${cleanTitle}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const triggerPrintAction = () => {
    window.print();
  };

  return (
    <div id="opspulse-reports-hub" className="space-y-6 animate-fadeIn text-slate-800">
      
      {/* Configuration Workspace Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
        
        {/* LEFT COLUMN PANEL: Dynamic Controller Form Setup */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Base Report Settings Card */}
          <div className="glass-panel p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Settings className="w-4 h-4 text-indigo-650" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-tight">
                Report Setup Engine
              </h4>
            </div>

            {/* Pivot Dataset Selector */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">
                Primary Master Dataset
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setDatasetType('TICKETS'); setGroupBy('NONE'); }}
                  className={`py-2 px-3.5 text-xs font-bold rounded-xl border transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer ${
                    datasetType === 'TICKETS'
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-xs'
                      : 'bg-white border-slate-205 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <TableProperties className="w-3.5" />
                  <span>Ticket Records</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setDatasetType('AGENTS'); setGroupBy('NONE'); }}
                  className={`py-2 px-3.5 text-xs font-bold rounded-xl border transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer ${
                    datasetType === 'AGENTS'
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-xs'
                      : 'bg-white border-slate-205 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <CheckCircle className="w-3.5" />
                  <span>Staff Metrics</span>
                </button>
              </div>
            </div>

            {/* Custom Headers Input fields */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Custom Report Title</label>
                <input
                  type="text"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="E.G. ACTIVE COMPLIANCE REPORT"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Executive Description Subsystem</label>
                <textarea
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  rows={2}
                  placeholder="E.G. Dynamic compliance review metrics summary..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition resize-none leading-relaxed"
                />
              </div>
            </div>
          </div>

          {/* Interactive Filters Segment */}
          <div className="glass-panel p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Filter className="w-4 h-4 text-indigo-650" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-tight">
                Refine Parameters & Filters
              </h4>
            </div>

            {datasetType === 'TICKETS' ? (
              /* TICKETS ADVANCED PARAMETERS CONTROL */
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase block">Filter by Status</label>
                  <select
                    value={ticketStatusFilter}
                    onChange={(e) => setTicketStatusFilter(e.target.value)}
                    className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl px-3 py-2 text-xs cursor-pointer outline-none focus:border-indigo-500 focus:bg-white transition"
                  >
                    <option value="ALL">All Operational Statuses (OPEN, PEN, RES)</option>
                    <option value="OPEN">OPEN Only</option>
                    <option value="PENDING">PENDING Only</option>
                    <option value="RESOLVED">RESOLVED Only</option>
                    <option value="CLOSED">CLOSED Only</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase block">Incident Priority</label>
                  <select
                    value={ticketPriorityFilter}
                    onChange={(e) => setTicketPriorityFilter(e.target.value)}
                    className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl px-3 py-2 text-xs cursor-pointer outline-none focus:border-indigo-500 focus:bg-white transition"
                  >
                    <option value="ALL">All Priorities</option>
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase block">SRE Integration Group Mapping</label>
                  <select
                    value={ticketGroupFilter}
                    onChange={(e) => setTicketGroupFilter(e.target.value)}
                    className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl px-3 py-2 text-xs cursor-pointer outline-none focus:border-indigo-500 focus:bg-white transition"
                  >
                    <option value="ALL">All Team Units</option>
                    {uniqueGroupNames.map(g => (
                      <option key={g} value={g}>{g.toUpperCase()}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 border-t border-slate-100 pt-3">
                  <label className="text-[10px] font-bold text-slate-450 uppercase block mb-1">SLA Compliance Gate</label>
                  <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs text-center font-sans font-bold">
                    <button
                      type="button"
                      onClick={() => setTicketSlaFilter('ALL')}
                      className={`flex-1 py-1 rounded-lg ${ticketSlaFilter === 'ALL' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                      ALL
                    </button>
                    <button
                      type="button"
                      onClick={() => setTicketSlaFilter('BREACHED')}
                      className={`flex-1 py-1 rounded-lg ${ticketSlaFilter === 'BREACHED' ? 'bg-[#f43f5e] text-white shadow-xs' : 'text-slate-500 hover:text-rose-600'}`}
                    >
                      BREACHED
                    </button>
                    <button
                      type="button"
                      onClick={() => setTicketSlaFilter('COMPLIANT')}
                      className={`flex-1 py-1 rounded-lg ${ticketSlaFilter === 'COMPLIANT' ? 'bg-[#10b981] text-white shadow-xs' : 'text-slate-500 hover:text-emerald-600'}`}
                    >
                      COMPLIANT
                    </button>
                  </div>
                </div>

                <div className="space-y-1 pt-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase block">Subject / Assignee Search</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={ticketSearch}
                      onChange={(e) => setTicketSearch(e.target.value)}
                      placeholder="Search text strings..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-800 placeholder-slate-450 outline-none focus:border-indigo-500 focus:bg-white transition"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  </div>
                </div>
              </div>
            ) : (
              /* AGENTS ADVANCED CONTROL SEGMENT */
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-sans font-bold text-slate-450 uppercase mb-1">
                    <span>MIN OPERATIONAL PRODUCTIVITY:</span>
                    <strong className="text-indigo-600">{minProductivity} UNITS</strong>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={minProductivity}
                    onChange={(e) => setMinProductivity(Number(e.target.value))}
                    className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-450 uppercase block mb-1">Burnout Exhaustion Risk Filter</label>
                  <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs text-center font-bold">
                    <button
                      type="button"
                      onClick={() => setBurnoutRiskFilter('ALL')}
                      className={`flex-1 py-1.5 rounded-lg ${burnoutRiskFilter === 'ALL' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-850'}`}
                    >
                      ALL
                    </button>
                    <button
                      type="button"
                      onClick={() => setBurnoutRiskFilter('SAFE')}
                      className={`flex-1 py-1.5 rounded-lg ${burnoutRiskFilter === 'SAFE' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-500 hover:text-indigo-700'}`}
                    >
                      SAFE (&lt;50%)
                    </button>
                    <button
                      type="button"
                      onClick={() => setBurnoutRiskFilter('STRESSED')}
                      className={`flex-1 py-1.5 rounded-lg ${burnoutRiskFilter === 'STRESSED' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-500 hover:text-indigo-750'}`}
                    >
                      RISK (&gt;=75%)
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-455 uppercase block">Search Agent Name Match</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={agentSearch}
                      onChange={(e) => setAgentSearch(e.target.value)}
                      placeholder="Enter operator query..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-800 placeholder-slate-450 outline-none focus:border-indigo-500 focus:bg-white transition"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Group Pivot & Sort Configurations */}
          <div className="glass-panel p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Columns className="w-4 h-4 text-indigo-650" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-tight">
                Structure & Sequence Sorting
              </h4>
            </div>

            {datasetType === 'TICKETS' && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase block">Data Grouping Pivot (Aggregation)</label>
                <select
                  value={groupBy}
                  onChange={(e: any) => setGroupBy(e.target.value)}
                  className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white transition cursor-pointer"
                >
                  <option value="NONE">Default (Plain Individual Ticket Row list)</option>
                  <option value="STATUS">Aggregate Group Count by Status (Pivot)</option>
                  <option value="PRIORITY">Aggregate Group Count by Ticket Priority</option>
                  <option value="GROUP_NAME">Aggregate Group Count by Operating SRE Units</option>
                </select>
                <p className="text-[9px] text-slate-450 leading-relaxed font-sans mt-1.5">
                  * Grouping compresses rows into an aggregated compliance pivot metric scorecard.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase block">Sort Key</label>
                <select
                  value={datasetType === 'TICKETS' ? ticketSortBy : agentSortBy}
                  onChange={(e) => datasetType === 'TICKETS' ? setTicketSortBy(e.target.value) : setAgentSortBy(e.target.value)}
                  className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-xl px-2.5 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white transition cursor-pointer"
                >
                  {datasetType === 'TICKETS' ? (
                    <>
                      <option value="freshdeskId">Ticket ID</option>
                      <option value="subject">Subject Name</option>
                      <option value="status">Status Priority</option>
                      <option value="priority">Priority Tier</option>
                      <option value="createdTime">Time Created</option>
                      <option value="customGroup">Custom Group Field</option>
                    </>
                  ) : (
                    <>
                      <option value="productivityScore">Productivity score</option>
                      <option value="ticketsHandled">Tickets solved</option>
                      <option value="avgHandlingMinutes">Avg Speed</option>
                      <option value="slaAdherencePercent">SLA compliance</option>
                      <option value="burnoutRiskScore">Stress Level Index</option>
                    </>
                  )}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase block">Direction</label>
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs text-center font-bold">
                  <button
                    type="button"
                    onClick={() => setSortDirection('ASC')}
                    className={`flex-1 py-1 rounded-lg cursor-pointer ${sortDirection === 'ASC' ? 'bg-indigo-650 text-white shadow-xs animate-scaleIn' : 'text-slate-500'}`}
                  >
                    ASC
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortDirection('DESC')}
                    className={`flex-1 py-1 rounded-lg cursor-pointer ${sortDirection === 'DESC' ? 'bg-indigo-650 text-white shadow-xs animate-scaleIn' : 'text-slate-500'}`}
                  >
                    DESC
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN PANEL: Live Fields Configuration, Interactive Column Toggles, and Visual Grid Layout */}
        <div className="lg:col-span-8 space-y-6 flex flex-col">
          
          {/* Dynamic Column Builder Panel */}
          <div className="glass-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Columns className="w-4 h-4 text-indigo-600" />
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-tight">
                  Interactive Report Column Builder (Fields Customization)
                </h4>
              </div>
              <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full uppercase">
                {datasetType === 'TICKETS' ? 'Ticket Dataset Map' : 'Support Metric Map'}
              </span>
            </div>

            <p className="text-xs text-slate-500 font-sans max-w-2xl leading-relaxed">
              Check or uncheck the toggle blocks below to dynamically append or prune data parameters from both the real-time live preview ledger and the compiled CSV spreadsheet downloads.
            </p>

            {groupBy === 'NONE' ? (
              <div className="flex flex-wrap gap-2 pt-2">
                {datasetType === 'TICKETS' ? (
                  ticketEntries.map(([key, col]) => (
                    <button
                      type="button"
                      key={key}
                      onClick={() => handleToggleTicketColumn(key)}
                      className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold font-sans transition-all duration-150 flex items-center gap-1.5 cursor-pointer ${
                        col.active
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-100/50'
                      }`}
                    >
                      <div className={`w-1.5 h-1.5 rounded-full transition-colors ${col.active ? 'bg-indigo-600' : 'bg-slate-300'}`} />
                      <span>{col.label}</span>
                    </button>
                  ))
                ) : (
                  agentEntries.map(([key, col]) => (
                    <button
                      type="button"
                      key={key}
                      onClick={() => handleToggleAgentColumn(key)}
                      className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold font-sans transition-all duration-150 flex items-center gap-1.5 cursor-pointer ${
                        col.active
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                          : 'bg-slate-50 border-slate-205 text-slate-400 hover:text-slate-600 hover:bg-slate-100/50'
                      }`}
                    >
                      <div className={`w-1.5 h-1.5 rounded-full transition-colors ${col.active ? 'bg-indigo-650' : 'bg-slate-300'}`} />
                      <span>{col.label}</span>
                    </button>
                  ))
                )}
              </div>
            ) : (
              <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 text-xs font-sans text-indigo-805 leading-relaxed text-center font-bold">
                📊 Note: Performance Ratios & Aggregators are active! Individual column toggles are bypassed in consolidate pivot table mode.
              </div>
            )}
          </div>

          {/* Dynamic Visual Report Feed Preview */}
          <div className="glass-panel p-5 space-y-4 flex-1 flex flex-col justify-between">
            
            <div className="space-y-4">
              {/* Document Header Panel with Export actions */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-3 border-b border-slate-150">
                <div>
                  <h3 className="text-sm font-bold font-sans uppercase tracking-tight text-slate-900 mb-0.5">
                    {reportTitle || 'ZED’S OPERATIONS EXPORT'}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-lg font-medium">
                    {reportDescription || 'Interactive workspace report generated under custom security clearance parameters.'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={triggerPrintAction}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-601 hover:text-slate-900 hover:bg-slate-100 transition active:scale-95 cursor-pointer"
                    title="Print Document or Save as PDF"
                  >
                    <Printer className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={triggerCsvDownload}
                    id="btn-trigger-custom-csv"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase px-4 py-2.5 rounded-xl border border-indigo-500 active:scale-[0.98] cursor-pointer transition shadow-md flex items-center gap-1.5 tracking-wide"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download CSV</span>
                  </button>
                </div>
              </div>

              {/* Analytical Summary Stats Header Segment */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-sans">
                <div>
                  <span className="text-slate-455 uppercase block text-[9px] font-bold mb-0.5">TOTAL ROW COUNT:</span>
                  <strong className="text-slate-900 text-xs font-bold">{reportData.rows.length} ROWS</strong>
                </div>
                <div>
                  <span className="text-slate-455 uppercase block text-[9px] font-bold mb-0.5">ESTIMATED RUN TIME:</span>
                  <strong className="text-indigo-605 text-xs font-bold">STABLE &lt;10MS</strong>
                </div>
                <div>
                  <span className="text-slate-455 uppercase block text-[9px] font-bold mb-0.5">DATA ACCESS SECURITY:</span>
                  <strong className="text-emerald-650 text-xs font-bold">SECURED</strong>
                </div>
                <div>
                  <span className="text-slate-455 uppercase block text-[9px] font-bold mb-0.5">ACTIVE EXPORT VIEW:</span>
                  <strong className="text-indigo-600 text-xs font-bold font-mono">{datasetType} VIEW</strong>
                </div>
              </div>

              {/* Report Datagrid Table */}
              {reportData.rows.length > 0 ? (
                <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[460px] overflow-y-auto bg-white">
                  <table className="w-full text-left border-collapse text-[11px] text-slate-700">
                    
                    <thead className="bg-slate-50 sticky top-0 border-b border-slate-205 text-slate-500 text-[10px] font-mono uppercase tracking-wider font-bold">
                      <tr>
                        {reportData.type === 'TICKETS' ? (
                          ticketEntries
                             .filter(([_, value]) => value.active)
                            .map(([key, col]) => (
                              <th key={key} className="py-3 px-3 font-bold">{col.label}</th>
                            ))
                        ) : reportData.type === 'GROUPED_TICKETS' ? (
                          <>
                            <th className="py-3 px-3 font-bold text-indigo-650">CONSOLIDATED GROUP VALUE</th>
                            <th className="py-3 px-3 font-bold">TICKET COUNT</th>
                            <th className="py-3 px-3 font-bold">SLA BREACHES</th>
                            <th className="py-3 px-3 font-bold">PENDING ITEMS</th>
                            <th className="py-3 px-3 font-bold">RESOLVED COUNT</th>
                            <th className="py-3 px-3 font-bold text-right text-emerald-600">SLA ADHERENCE %</th>
                          </>
                        ) : (
                          agentEntries
                            .filter(([_, value]) => value.active)
                            .map(([key, col]) => (
                              <th key={key} className="py-3 px-3 font-bold">{col.label}</th>
                            ))
                        )}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 font-sans text-slate-700">
                      {reportData.rows.map((row: any, idx) => {
                        return (
                          <tr key={idx} className="hover:bg-slate-50 transition duration-100">
                            
                            {/* TICKETS PLAIN ROWS */}
                            {reportData.type === 'TICKETS' && (
                              ticketEntries
                                .filter(([_, col]) => col.active)
                                .map(([key]) => {
                                  let cellVal = row[key];

                                  if (key === 'customGroup') {
                                    cellVal = row.customFields?.group || row.customFields?.cf_group || 'none';
                                  }

                                  if (key === 'createdTime') {
                                    return (
                                      <td key={key} className="py-2.5 px-3 font-mono text-[10px] text-slate-500 leading-none">
                                        {new Date(row.createdTime).toLocaleDateString()}
                                      </td>
                                    );
                                  }

                                  if (key === 'isSlaBreached') {
                                    return (
                                      <td key={key} className="py-2.5 px-3 text-center leading-none">
                                        {row.isSlaBreached ? (
                                          <span className="inline-block px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-black border border-rose-100 uppercase text-[9px] tracking-wider">
                                            BREACHED
                                          </span>
                                        ) : (
                                          <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-black border border-emerald-100 uppercase text-[9px] tracking-wider">
                                            COMPLIANT
                                          </span>
                                        )}
                                      </td>
                                    );
                                  }

                                  if (key === 'priority') {
                                    const priColors: any = {
                                      LOW: 'bg-slate-100 text-slate-600 border-slate-200',
                                      MEDIUM: 'bg-indigo-50 text-indigo-700 border-indigo-100',
                                      HIGH: 'bg-amber-50 text-amber-700 border-amber-150',
                                      URGENT: 'bg-rose-50 text-rose-700 border-rose-150 font-black'
                                    };
                                    return (
                                      <td key={key} className="py-2.5 px-3">
                                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold border uppercase tracking-wider ${priColors[row.priority] || ''}`}>
                                          {row.priority}
                                        </span>
                                      </td>
                                    );
                                  }

                                  if (key === 'status') {
                                    const statColors: any = {
                                      OPEN: 'bg-blue-50 text-blue-700 border-blue-105',
                                      PENDING: 'bg-amber-50 text-amber-700 border-amber-105',
                                      RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-105',
                                      CLOSED: 'bg-slate-50 text-slate-600 border-slate-200'
                                    };
                                    return (
                                      <td key={key} className="py-2.5 px-3">
                                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold border tracking-widest uppercase ${statColors[row.status] || ''}`}>
                                          {row.customStatusLabel || row.status}
                                        </span>
                                      </td>
                                    );
                                  }

                                  if (key === 'freshdeskId') {
                                    return (
                                      <td key={key} className="py-2.5 px-3 font-mono font-bold text-indigo-600">
                                        #{cellVal}
                                      </td>
                                    );
                                  }

                                  return (
                                    <td key={key} className={`py-2.5 px-3 truncate max-w-[150px] ${key === 'subject' ? 'font-black text-slate-800' : 'font-medium'}`}>
                                      {cellVal !== undefined && cellVal !== null ? String(cellVal) : '--'}
                                    </td>
                                  );
                                })
                            )}

                            {/* TICKETS AGGREGATE PIVOT DATA ROWS */}
                            {reportData.type === 'GROUPED_TICKETS' && (
                              <>
                                <td className="py-2.5 px-3 font-mono font-bold text-indigo-700 uppercase tracking-wider">{row.groupKey}</td>
                                <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{row.totalTickets}</td>
                                <td className="py-2.5 px-3 text-red-600 font-bold font-mono">{row.slaBreaches}</td>
                                <td className="py-2.5 px-3 text-slate-500 font-mono">{row.pendingTickets}</td>
                                <td className="py-2.5 px-3 text-slate-500 font-mono">{row.resolvedTickets}</td>
                                <td className="py-2.5 px-3 text-right text-emerald-650 font-black font-mono">{row.slaComplianceRate}</td>
                              </>
                            )}

                            {/* STAFF OPERATORS PLAIN ROWS */}
                            {reportData.type === 'AGENTS' && (
                              agentEntries
                                .filter(([_, col]) => col.active)
                                .map(([key]) => {
                                  const cellVal = row[key];

                                  if (key === 'slaAdherencePercent' || key === 'resolutionRate') {
                                    return (
                                      <td key={key} className="py-2.5 px-3 font-mono font-bold text-indigo-650 text-center">
                                        {cellVal}%
                                      </td>
                                    );
                                  }

                                  if (key === 'burnoutRiskScore') {
                                    const isStressed = cellVal >= 75;
                                    return (
                                      <td key={key} className="py-2.5 px-3 text-center">
                                        <span className={`inline-block px-2.5 py-0.5 rounded-full font-mono font-extrabold text-[9px] border ${
                                          isStressed 
                                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                                            : cellVal >= 50
                                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                                              : 'bg-emerald-50 text-emerald-700 border-emerald-250'
                                        }`}>
                                          {cellVal}% RISK
                                        </span>
                                      </td>
                                    );
                                  }

                                  if (key === 'productivityScore') {
                                    return (
                                      <td key={key} className="py-2.5 px-3 text-right">
                                        <span className="font-extrabold font-mono text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded">
                                          {cellVal} SCORE
                                        </span>
                                      </td>
                                    );
                                  }

                                  return (
                                    <td key={key} className={`py-2.5 px-3 ${key === 'userName' ? 'font-bold text-slate-800' : 'font-mono text-slate-500'}`}>
                                      {cellVal !== undefined && cellVal !== null ? String(cellVal) : '--'}
                                    </td>
                                  );
                                })
                            )}

                          </tr>
                        );
                      })}
                    </tbody>

                  </table>
                </div>
              ) : (
                <div className="py-16 text-center space-y-3 max-w-md mx-auto border border-dashed border-slate-200 rounded-xl bg-slate-50">
                  <FileSpreadsheet className="w-12 h-12 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-800">No matching records found</p>
                  <p className="text-[11px] text-slate-405 font-sans leading-relaxed">
                    The requested filter criteria is too narrow. Loosen your sliders or search terms in the side setup panel to preview results and build reports.
                  </p>
                </div>
              )}

            </div>

            {/* Compliance security note footer */}
            <div className="pt-4 border-t border-slate-100 text-[10px] text-slate-450 font-sans flex items-center justify-between">
              <div className="flex items-center gap-1.5 uppercase font-bold tracking-wider">
                <CheckCircle className="w-3.5 text-indigo-650" />
                <span>Synchronized operations ledger schema active</span>
              </div>
              <span className="font-medium">Authorized personnel: {new Date().toLocaleDateString()}</span>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
