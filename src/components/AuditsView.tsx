import React, { useState } from 'react';
import { 
  ShieldAlert, 
  Search, 
  SlidersHorizontal,
  Info
} from 'lucide-react';
import { AuditLog } from '../types';

interface AuditsViewProps {
  logs: AuditLog[];
}

export default function AuditsView({ logs }: AuditsViewProps) {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const filteredLogs = logs.filter(l => {
    const matchesSearch = l.details.toLowerCase().includes(search.toLowerCase()) ||
                          l.userName.toLowerCase().includes(search.toLowerCase());
    
    const matchesAction = actionFilter === 'ALL' || l.action === actionFilter;

    return matchesSearch && matchesAction;
  });

  return (
    <div id="opspulse-audits" className="glass-panel p-6 shadow-xs space-y-4 animate-fadeIn text-slate-850">
      
      {/* Title */}
      <div className="flex justify-between items-center pb-4 border-b border-slate-100">
        <div>
          <h4 className="text-sm font-bold text-slate-900 font-sans uppercase tracking-tight">Audit Logs & Dispatch Telemetry</h4>
          <p className="text-xs text-slate-500 font-medium">Ledger of simulation states, connection check attempts, and configuration edits</p>
        </div>
        <ShieldAlert className="w-5 h-5 text-indigo-600 animate-pulse" />
      </div>

      {/* Filters bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search details or user name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-lg text-xs text-slate-800 outline-none transition font-medium focus:bg-white"
          />
        </div>

        <div className="flex gap-2 w-full md:w-auto items-center">
          <SlidersHorizontal className="w-4 text-slate-400" />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="py-2 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 font-bold cursor-pointer outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Actions</option>
            <option value="SYSTEM_INITIALIZATION">Initialize Node</option>
            <option value="FRESHDESK_CONNECTION_ATTEMPT">Connection Attempt</option>
            <option value="FRESHDESK_CONNECTION_SUCCESS">Connection Success</option>
            <option value="SLA_POLICY_UPDATED">Policy updates</option>
            <option value="AI_INSIGHT_INTELLIGENCE">Gemini AI</option>
            <option value="INCREMENTAL_SYNC_JOB">Freshdesk Sync</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left border-collapse text-xs text-slate-700">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 font-mono text-[10px] text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-4 font-bold w-40">Timestamp</th>
              <th className="py-3 px-4 font-bold w-44">Target Area / Action</th>
              <th className="py-3 px-4 font-bold">User / Operator</th>
              <th className="py-3 px-4 font-bold">Transaction details</th>
              <th className="py-3 px-4 font-bold text-center w-28">Origin Node</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100/80">
            {filteredLogs.map((l) => {
              const actionBadge = {
                SYSTEM_INITIALIZATION: "bg-blue-50 text-blue-700 border-blue-100",
                FRESHDESK_CONNECTION_ATTEMPT: "bg-slate-100 text-slate-600 border-slate-200",
                FRESHDESK_CONNECTION_SUCCESS: "bg-emerald-50 text-emerald-700 border-emerald-100",
                FRESHDESK_CONNECTION_FAIL: "bg-rose-50 text-rose-700 border-rose-200",
                SLA_POLICY_UPDATED: "bg-amber-50 text-amber-700 border-amber-100",
                AI_INSIGHT_INTELLIGENCE: "bg-purple-50 text-purple-700 border-purple-100 font-bold",
                INCREMENTAL_SYNC_JOB: "bg-indigo-50 text-indigo-700 border-indigo-100"
              }[l.action] || "bg-slate-50 text-slate-600 border-slate-200";

              return (
                <tr key={l.id} className="hover:bg-slate-50/80 transition-colors font-mono">
                  {/* Timestamp */}
                  <td className="py-3 px-4 text-slate-500 text-[11px] font-mono">
                    {new Date(l.createdAt).toLocaleDateString()} {new Date(l.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>

                  {/* Action Label */}
                  <td className="py-3 px-4 font-mono">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[9px] font-bold ${actionBadge}`}>
                      {l.action}
                    </span>
                  </td>

                  {/* Operator */}
                  <td className="py-3 px-4 font-sans font-bold text-slate-800">
                    {l.userName}
                  </td>

                  {/* Details */}
                  <td className="py-3 px-4 font-sans text-slate-600 leading-relaxed text-[11px]">
                    {l.details}
                  </td>

                  {/* IP Address node */}
                  <td className="py-3 px-4 text-center font-mono text-[10px] text-slate-400">
                    172.18.240.108
                  </td>
                </tr>
              );
            })}

            {filteredLogs.length === 0 && (
              <tr>
                <td colSpan={5} className="py-12 text-center text-slate-400 font-mono bg-slate-50/50">
                  No system logs match current query scope.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="p-3 bg-indigo-50 rounded-lg text-[10px] text-indigo-750 border border-indigo-100 flex items-start gap-2 max-w-xl font-sans font-medium">
        <Info className="w-4 shrink-0 text-indigo-500 mt-0.5" />
        <p>
          Audit logs are persisted in local memory during the session segment. Database models automatically log diagnostic handshake handrolls to support immediate event replication steps.
        </p>
      </div>

    </div>
  );
}
