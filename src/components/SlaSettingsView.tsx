import React, { useState } from 'react';
import { 
  Save, 
  AlertTriangle, 
  Settings2, 
  ShieldCheck, 
  ToggleLeft, 
  ToggleRight 
} from 'lucide-react';
import { SlaPolicy, TicketPriority } from '../types';

interface SlaSettingsViewProps {
  policies: SlaPolicy[];
  onSavePolicy: (policy: { priority: TicketPriority; firstResponseTargetMinutes: number; resolutionTargetMinutes: number; isActive: boolean }) => Promise<void>;
}

export default function SlaSettingsView({ policies, onSavePolicy }: SlaSettingsViewProps) {
  const [selectedPriority, setSelectedPriority] = useState<TicketPriority>('MEDIUM');
  
  // Pick selected policy
  const policy = policies.find(p => p.priority === selectedPriority) || {
    priority: selectedPriority,
    firstResponseTargetMinutes: 120,
    resolutionTargetMinutes: 480,
    isActive: true
  };

  // Inline forms
  const [firstResponseMins, setFirstResponseMins] = useState(policy.firstResponseTargetMinutes);
  const [resolutionMins, setResolutionMins] = useState(policy.resolutionTargetMinutes);
  const [isActive, setIsActive] = useState(policy.isActive);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Sync state if priority select changes
  React.useEffect(() => {
    const updated = policies.find(p => p.priority === selectedPriority);
    if (updated) {
      setFirstResponseMins(updated.firstResponseTargetMinutes);
      setResolutionMins(updated.resolutionTargetMinutes);
      setIsActive(updated.isActive);
    }
  }, [selectedPriority, policies]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);

    try {
      await onSavePolicy({
        priority: selectedPriority,
        firstResponseTargetMinutes: Number(firstResponseMins),
        resolutionTargetMinutes: Number(resolutionMins),
        isActive
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div id="opspulse-sla-configure" className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn text-slate-800">
      
      {/* SLA policy details Form panel */}
      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4 text-slate-800">
        <div className="flex justify-between items-center pb-4 border-b border-slate-100">
          <div>
            <h4 className="text-sm font-bold text-slate-900 font-sans uppercase tracking-tight">SLA Severity Matrix Engine</h4>
            <p className="text-xs text-slate-500 font-medium">Configure response and resolution thresholds based on priority</p>
          </div>
          <Settings2 className="w-5 h-5 text-indigo-650" />
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          
          {/* Priority selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-indigo-600 uppercase tracking-wide">Severity Level</label>
              <select
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value as TicketPriority)}
                className="w-full bg-slate-50 border border-slate-200 text-xs rounded-xl p-2.5 text-slate-850 font-bold outline-none cursor-pointer focus:border-indigo-505 focus:bg-white transition"
              >
                <option value="LOW" className="bg-white text-slate-800 font-semibold">Low priority</option>
                <option value="MEDIUM" className="bg-white text-slate-800 font-semibold">Medium priority</option>
                <option value="HIGH" className="bg-white text-slate-800 font-semibold">High priority</option>
                <option value="URGENT" className="bg-white text-slate-800 font-semibold">Urgent priority</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-indigo-600 uppercase tracking-wide">Status State</label>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsActive(!isActive)}
                  className="text-slate-400 hover:text-indigo-600 transition outline-none cursor-pointer"
                >
                  {isActive ? (
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-650">
                      <ToggleRight className="w-10 h-6.5 text-indigo-600" />
                      <span>SLA Enforcement Active</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                      <ToggleLeft className="w-10 h-6.5 text-slate-400" />
                      <span>Policy Suspended (Bypassed)</span>
                    </div>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            
            {/* First response target minutes */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600">First Response Target</label>
              <div className="flex rounded-xl shadow-xs overflow-hidden border border-slate-205 bg-slate-50">
                <input
                  type="number"
                  min="5"
                  max="1440"
                  value={firstResponseMins}
                  onChange={(e) => setFirstResponseMins(Number(e.target.value))}
                  className="w-full bg-transparent px-3 py-2.5 text-xs text-slate-800 font-bold outline-none focus:bg-white"
                />
                <span className="inline-flex items-center px-4 border-l border-slate-200 bg-slate-100 text-slate-500 text-xs font-mono select-none font-bold">
                  mins
                </span>
              </div>
              <p className="text-[10px] text-slate-450 font-sans mt-1">
                Equivalent to: <strong className="text-indigo-600">{(firstResponseMins / 60).toFixed(1)} hours</strong> response delta
              </p>
            </div>

            {/* Resolution target minutes */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600">Full Resolution Target</label>
              <div className="flex rounded-xl shadow-xs overflow-hidden border border-slate-205 bg-slate-50">
                <input
                  type="number"
                  min="15"
                  max="10000"
                  value={resolutionMins}
                  onChange={(e) => setResolutionMins(Number(e.target.value))}
                  className="w-full bg-transparent px-3 py-2.5 text-xs text-slate-800 font-bold outline-none focus:bg-white"
                />
                <span className="inline-flex items-center px-4 border-l border-slate-200 bg-slate-100 text-slate-500 text-xs font-mono select-none font-bold">
                  mins
                </span>
              </div>
              <p className="text-[10px] text-slate-450 font-sans mt-1">
                Equivalent to: <strong className="text-indigo-600">{(resolutionMins / 60).toFixed(1)} hours</strong> resolution delta
              </p>
            </div>

          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4 flex-wrap">
            <div className="text-[10px] text-slate-500 font-sans font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span>SLA policies enforce on-demand calculations globally</span>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase px-5 py-2.5 rounded-xl active:scale-[0.98] transition disabled:opacity-40 cursor-pointer shadow-md"
            >
              <Save className="w-3.5 h-3.5 text-white" />
              <span>{saving ? "Saving..." : "Apply SLA Policy"}</span>
            </button>
          </div>

          {saveSuccess && (
            <div className="p-3.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs rounded-xl font-bold text-center animate-fadeIn">
              SLA thresholds successfully configured! A system audit entry has been registered.
            </div>
          )}

        </form>
      </div>

      {/* SLA Policy Reference Cards sidebar */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4 text-slate-850 text-left">
        <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest font-mono">Active SLA Thresholds</h4>
        
        <div className="space-y-3">
          {policies.map((p) => {
            const labelCol = {
              LOW: "text-slate-600 bg-slate-100 border border-slate-200",
              MEDIUM: "text-indigo-700 bg-indigo-50 border border-indigo-100",
              HIGH: "text-amber-700 bg-amber-50 border border-amber-100",
              URGENT: "text-rose-700 bg-rose-50 border border-rose-150 font-black animate-pulse"
            }[p.priority];

            return (
              <div key={p.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="flex justify-between items-center">
                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-mono font-black uppercase ${labelCol}`}>
                    {p.priority} Queue
                  </span>
                  <span className={`text-[10px] font-sans font-bold ${p.isActive ? 'text-emerald-650' : 'text-slate-400'}`}>
                    {p.isActive ? "Active" : "Bypassed"}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 font-sans flex justify-between">
                  <span>First response:</span>
                  <span className="font-bold text-slate-800">{(p.firstResponseTargetMinutes / 60).toFixed(1)} hrs</span>
                </div>
                <div className="text-[11px] text-slate-600 font-sans flex justify-between">
                  <span>Full resolution:</span>
                  <span className="font-bold text-slate-800 font-mono">{(p.resolutionTargetMinutes / 60).toFixed(1)} hrs</span>
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Metric Tip */}
        <div className="p-3.5 bg-indigo-50 border border-indigo-100 rounded-xl text-[11px] leading-relaxed text-indigo-750 flex items-start gap-2.5">
          <AlertTriangle className="w-4 shrink-0 text-indigo-500 mt-0.5" />
          <p className="font-medium">
            <strong>Breach Hazard:</strong> Strict metrics targets will mark existing pending Freshdesk queue items as breached during sync handshakes.
          </p>
        </div>
      </div>

    </div>
  );
}
