import React from 'react';
import { motion } from 'motion/react';
import { Ticket } from '../types';

interface KPICardsProps {
  tickets: Ticket[];
  performanceMetrics: any[];
}

export default function KPICards({ tickets, performanceMetrics }: KPICardsProps) {
  // Compute metrics
  const total = tickets.length;
  const open = tickets.filter(t => t.status === 'OPEN' || t.status === 'PENDING').length;
  const resolved = tickets.filter(t => t.status === 'RESOLVED' || t.status === 'CLOSED').length;
  
  // Total breaches
  const breachedCount = tickets.filter(t => t.isSlaBreached).length;
  
  // Compute average rating SLA compliance %
  const resolvedTickets = tickets.filter(t => t.status === 'RESOLVED');
  const nonBreachedResolvedCount = resolvedTickets.filter(t => !t.isFirstResponseBreached && !t.isResolutionBreached).length;
  const slaCompliance = resolvedTickets.length > 0
    ? Math.round((nonBreachedResolvedCount / resolvedTickets.length) * 100)
    : 88; // demo default if empty resolved

  // average handle time across team performance
  const avgPerformanceSla = performanceMetrics.length > 0
    ? Math.round(performanceMetrics.reduce((acc, current) => acc + current.slaAdherencePercent, 0) / performanceMetrics.length)
    : 85;

  const avgMinutes = resolvedTickets.length > 0
    ? Math.round(resolvedTickets.reduce((acc, t) => {
        if (t.resolutionTime && t.createdTime) {
          const diffMs = new Date(t.resolutionTime).getTime() - new Date(t.createdTime).getTime();
          return acc + (diffMs / 60000);
        }
        return acc + 120;
      }, 0) / resolvedTickets.length)
    : 105;

  const hoursDisplay = (avgMinutes / 60).toFixed(1);

  return (
    <div id="opspulse-kpi-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
      
      {/* SLA COMPLIANCE */}
      <motion.div 
        id="kpi-sla" 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut", delay: 0.05 }}
        className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-5 shadow-xs hover:border-indigo-500/50 hover:shadow-[0_8px_30px_rgba(99,102,241,0.06)] transition duration-300 group text-slate-800 font-sans"
      >
        <div className="flex justify-between items-start">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">SLA Compliance</p>
            <h3 className="text-2xl font-black font-sans tracking-tight text-emerald-600 group-hover:scale-105 transition-transform duration-200 origin-left">{slaCompliance}%</h3>
          </div>
          <div className="text-[9px] text-emerald-650 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100 font-bold self-start font-mono">
            Target: 90.0%
          </div>
        </div>
        <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden p-[1px] border border-slate-200/50">
          <div className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full transition-all duration-500" style={{ width: `${slaCompliance}%` }}></div>
        </div>
        <div className="mt-3 text-[10px] text-slate-500 font-mono flex justify-between">
          <span>Weighted metrics engine</span>
          <span className="font-bold text-slate-650">{avgPerformanceSla}% overall</span>
        </div>
      </motion.div>

      {/* OPEN BACKLOG */}
      <motion.div 
        id="kpi-backlog" 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut", delay: 0.1 }}
        className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-5 shadow-xs hover:border-indigo-500/50 hover:shadow-[0_8px_30px_rgba(99,102,241,0.06)] transition duration-300 group text-slate-800 font-sans"
      >
        <div className="flex justify-between items-start">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Open Tickets</p>
            <h3 className="text-2xl font-black font-sans tracking-tight text-indigo-600 group-hover:scale-105 transition-transform duration-200 origin-left">
              {open} <span className="text-xs font-normal text-slate-400">/ {total}</span>
            </h3>
          </div>
          <div className="text-[9px] text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100 font-bold self-start font-mono">
            Active Queue
          </div>
        </div>
        <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden p-[1px] border border-slate-200/50">
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 h-full rounded-full transition-all duration-500" style={{ width: `${total > 0 ? (open / total) * 100 : 0}%` }}></div>
        </div>
        <div className="mt-3 text-[10px] text-slate-500 font-mono flex justify-between">
          <span>Resolved cases: {resolved}</span>
          <span className="font-bold text-indigo-600">Live active synced</span>
        </div>
      </motion.div>

      {/* SLA BREACHES */}
      <motion.div 
        id="kpi-breaches" 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut", delay: 0.15 }}
        className={`bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-5 shadow-xs hover:border-indigo-500/50 hover:shadow-[0_8px_30px_rgba(99,102,241,0.06)] transition duration-300 group text-slate-800 font-sans ${breachedCount > 0 ? 'border-l-4 border-l-rose-500' : ''}`}
      >
        <div className="flex justify-between items-start">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">SLA Breaches</p>
            <h3 className={`text-2xl font-black font-sans tracking-tight group-hover:scale-105 transition-transform duration-200 origin-left ${breachedCount > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
              {breachedCount}
            </h3>
          </div>
          <div className={`text-[9px] px-2.5 py-0.5 rounded-full border font-bold self-start font-mono ${breachedCount > 0 ? 'text-rose-605 bg-rose-50 border-rose-100' : 'text-slate-550 bg-slate-50 border-slate-200'}`}>
            {breachedCount > 0 ? 'Critical Breach' : 'Nominal'}
          </div>
        </div>
        <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden p-[1px] border border-slate-200/50">
          <div className="bg-gradient-to-r from-rose-500 to-pink-500 h-full rounded-full transition-all duration-500" style={{ width: `${total > 0 ? (breachedCount / total) * 100 : 0}%` }}></div>
        </div>
        <div className="mt-3 text-[10px] text-slate-500 font-mono flex justify-between">
          <span>Active incident risks</span>
          <span className={`font-bold ${breachedCount > 0 ? 'text-rose-600 animate-pulse' : 'text-slate-400'}`}>
            {breachedCount > 0 ? 'Immediate action' : 'All systems clear'}
          </span>
        </div>
      </motion.div>

      {/* AVERAGE RESP Time */}
      <motion.div 
        id="kpi-resolution-speed" 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut", delay: 0.2 }}
        className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-5 shadow-xs hover:border-indigo-500/50 hover:shadow-[0_8px_30px_rgba(99,102,241,0.06)] transition duration-300 group text-slate-800 font-sans"
      >
        <div className="flex justify-between items-start">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">Avg Response Time</p>
            <h3 className="text-2xl font-black font-sans tracking-tight text-amber-600 group-hover:scale-105 transition-transform duration-200 origin-left">
              {hoursDisplay} <span className="text-xs font-normal text-slate-455 font-sans">hrs</span>
            </h3>
          </div>
          <div className="text-[9px] text-amber-655 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-100 font-bold self-start font-mono">
            Goal: &lt; 4.0h
          </div>
        </div>
        <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden p-[1px] border border-slate-200/50">
          <div className="bg-gradient-to-r from-amber-500 to-orange-400 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, (avgMinutes / 240) * 100)}%` }}></div>
        </div>
        <div className="mt-3 text-[10px] text-slate-500 font-mono flex justify-between">
          <span>Speed: {avgMinutes} mins</span>
          <span className="font-bold text-slate-650 font-mono">Per synced case</span>
        </div>
      </motion.div>

    </div>
  );
}
