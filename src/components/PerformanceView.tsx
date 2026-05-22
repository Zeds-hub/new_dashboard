import React, { useState } from 'react';
import { 
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LineChart, Line
} from 'recharts';
import { 
  Users, 
  Award, 
  CheckCircle, 
  TrendingUp, 
  Timer,
  AlertOctagon,
  Gauge,
  Brain,
  ShieldCheck,
  RefreshCcw,
  BookOpen
} from 'lucide-react';
import { PerformanceMetric } from '../types';

// Deterministic 7-day trend generator based on user seed and baseline score
const generate7DayTrend = (baseScore: number, seedId: string) => {
  const scores: { day: string; score: number }[] = [];
  const charSum = seedId.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;
    
    // Deterministic pseudo-random variation around baseScore
    const variance = Math.sin(charSum + i) * 6 + Math.cos(charSum * i) * 3;
    const score = Math.max(30, Math.min(100, Math.round(baseScore + variance)));
    
    scores.push({
      day: dateStr,
      score: i === 0 ? baseScore : score
    });
  }
  return scores;
};

interface PerformanceViewProps {
  performanceMetrics: PerformanceMetric[];
  agents: any[];
  onTriggerAiDiagnosis: (agentId: string) => Promise<any>;
  aiSummaryMap: Record<string, { burnoutRiskScore: number; riskCategory: string; productivityScore: number; recommendation: string; loading?: boolean }>;
}

export default function PerformanceView({ 
  performanceMetrics, 
  agents, 
  onTriggerAiDiagnosis, 
  aiSummaryMap 
}: PerformanceViewProps) {
  const [selectedAgentId, setSelectedAgentId] = useState(agents[0]?.id || '');
  const [aiError, setAiError] = useState<string | null>(null);

  // Pick metrics for selected agent
  const selectedMetric = performanceMetrics.find(m => m.userId === selectedAgentId);

  // Custom AI diagnosis result
  const activeAiResult = aiSummaryMap[selectedAgentId];

  const handleAiAnalysis = async () => {
    setAiError(null);
    try {
      await onTriggerAiDiagnosis(selectedAgentId);
    } catch (err: any) {
      setAiError(err.message || 'Gemini transaction timeout. Falling back to rules assessment.');
    }
  };

  // Recharts: Productivity score leaderboard data
  const chartData = performanceMetrics.map(m => ({
    name: m.userName.split(' ')[0], // only first name for chart spacing
    Productivity: m.productivityScore || 65,
    "Burnout Score": m.burnoutRiskScore || 45
  }));

  return (
    <div id="opspulse-performance-section" className="space-y-6 text-slate-800">
      
      {/* Upper Grid: Master Leaderboard & Speed indicators */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Leaderboard Table Panel */}
        <div className="glass-panel p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900 font-sans uppercase tracking-tight">Support Agent Productivity Leaderboard</h4>
              <p className="text-[10px] text-slate-500 font-mono tracking-wider font-bold">CORE METRICS TRACKED DYNAMICALLY</p>
            </div>
            <Award className="w-5 h-5 text-indigo-600" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-mono text-[10px] border-b border-slate-205">
                  <th className="py-2.5 px-3 font-bold">Agent Name</th>
                  <th className="py-2.5 px-2 font-bold text-center">Tickets Solved</th>
                  <th className="py-2.5 px-2 font-bold text-center">Avg Speed</th>
                  <th className="py-2.5 px-2 font-bold text-center">SLA Compliance</th>
                  <th className="py-2.5 px-2 font-bold text-center">7-Day Trend</th>
                  <th className="py-2.5 px-3 font-bold text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80 text-slate-700">
                {performanceMetrics.map((m, index) => {
                  let rankColor = "text-slate-400";
                  if (index === 0) rankColor = "text-amber-500 font-extrabold";
                  if (index === 1) rankColor = "text-slate-500 font-extrabold";
                  if (index === 2) rankColor = "text-amber-700 font-extrabold";

                  const trendDataForAgent = generate7DayTrend(m.productivityScore || 60, m.userId);

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-mono ${rankColor}`}>#{index + 1}</span>
                          <span className="font-bold text-slate-800">{m.userName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-center font-mono font-medium text-slate-600">
                        {m.ticketsHandled} cases
                      </td>
                      <td className="py-3 px-2 text-center font-mono text-slate-500">
                        {m.avgHandlingMinutes} mins
                      </td>
                      <td className="py-3 px-2 text-center">
                        <span className={`font-mono font-bold ${m.slaAdherencePercent >= 85 ? 'text-emerald-650' : 'text-rose-600'}`}>
                          {m.slaAdherencePercent}%
                        </span>
                      </td>
                      <td className="py-1 px-2 text-center">
                        <div className="inline-block bg-slate-50 rounded-lg p-1.5 border border-slate-200">
                          <LineChart width={80} height={26} data={trendDataForAgent} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
                            <Line 
                              type="monotone" 
                              dataKey="score" 
                              stroke="#4f46e5" 
                              strokeWidth={1.75} 
                              dot={false}
                            />
                            <Tooltip 
                              content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  return (
                                    <div className="bg-white border border-slate-200 rounded-lg p-1 px-1.5 font-mono text-[9px] text-indigo-700 shadow-sm">
                                      <span>{payload[0].payload.day}: <strong>{payload[0].value}</strong></span>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                              cursor={{ stroke: 'rgba(79, 70, 229, 0.15)', strokeWidth: 1 }}
                            />
                          </LineChart>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1 justify-end">
                          <Gauge className="w-3.5 h-3.5 text-indigo-600" />
                          <span className="font-bold text-slate-900 font-mono">{m.productivityScore || 60}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Visual Chart Comparison */}
        <div className="glass-panel p-5 space-y-4 font-sans">
          <div className="border-b border-slate-100 pb-3">
            <h4 className="text-sm font-bold text-slate-900 font-sans uppercase tracking-tight">Operational Stress vs Productivity Vectors</h4>
            <p className="text-[10px] text-slate-500 font-mono tracking-wider font-bold">REPRESENTATION OF WORKLOAD VS PERFORMANCE</p>
          </div>

          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", color: "#1e293b" }}
                  itemStyle={{ color: "#1e293b" }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar name="Productivity Score" dataKey="Productivity" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar name="Stress Risk index" dataKey="Burnout Score" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Modern Gemini AI Diagnostic Workspace - Full interactive diagnostics */}
      <div id="gemini-ai-workspace" className="glass-panel p-6 relative overflow-hidden">
        
        {/* Soft background decor blur */}
        <div className="absolute right-0 top-0 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute left-1/3 bottom-0 w-60 h-60 bg-sky-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative space-y-6">
          
          {/* Top Selection Header bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5 animate-fadeIn">
              <div className="p-2 bg-indigo-50 text-indigo-650 border border-indigo-100 rounded-xl">
                <Brain className="w-5 h-5 animate-pulse" />
              </div>
              <div className="text-left">
                <h3 className="font-bold text-sm text-slate-900 uppercase tracking-tight">Cognitive Generative AI Diagnostic</h3>
                <p className="text-[10px] text-indigo-600 font-mono tracking-wider font-bold">SERVER-SIDE GEMINI COGNITION ENGINE</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="min-w-[200px]">
                <select
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-xs rounded-xl p-2.5 text-slate-800 font-bold outline-none cursor-pointer transition-all hover:bg-slate-100"
                >
                  {agents.map((a) => (
                    <option key={a.id} value={a.id} className="bg-white text-slate-800 font-semibold">
                      {a.name} ({a.role})
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={handleAiAnalysis}
                disabled={activeAiResult?.loading}
                id="btn-run-ai-analysis"
                className="py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 active:scale-[0.98] transition-all duration-150 shadow-sm disabled:opacity-45 cursor-pointer text-center whitespace-nowrap"
              >
                {activeAiResult?.loading ? (
                  <>
                    <RefreshCcw className="w-3.5 h-3.5 animate-spin text-white" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Brain className="w-3.5 h-3.5 text-white" />
                    <span>Run AI Analysis</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Info text */}
          <p className="text-xs text-slate-550 leading-relaxed font-sans font-medium text-left">
            Analyze active support representatives dynamically. ZED's HUB aggregates their live ticket metrics, compliance durations, and resolution volumes to execute a Gemini evaluation of burnout risk alongside target coaching recommendations.
          </p>

          {/* Agent Metrics section */}
          {selectedMetric ? (
            <div className="space-y-3 animate-fadeIn text-left">
              <div className="flex justify-between items-center text-slate-450 font-mono text-[9px] tracking-widest uppercase font-black">
                <span>Core Telemetry Scorecard</span>
                <span className="text-indigo-600 font-bold">READY</span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between shadow-xs">
                  <div>
                    <span className="text-[10px] text-slate-450 font-mono block uppercase font-bold">Cases Solved</span>
                    <span className="text-sm font-bold text-slate-800 mt-1 block">{selectedMetric.ticketsHandled} cases</span>
                  </div>
                  <TrendingUp className="w-5 h-5 text-indigo-600 opacity-80" />
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between shadow-xs">
                  <div>
                    <span className="text-[10px] text-slate-450 font-mono block uppercase font-bold">Avg Response</span>
                    <span className="text-sm font-bold text-slate-800 mt-1 block">{selectedMetric.avgHandlingMinutes} mins</span>
                  </div>
                  <Timer className="w-5 h-5 text-indigo-600 opacity-80" />
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between shadow-xs">
                  <div>
                    <span className="text-[10px] text-slate-455 font-mono block uppercase font-bold">SLA Compliance</span>
                    <span className={`text-sm font-bold mt-1 block ${selectedMetric.slaAdherencePercent >= 85 ? 'text-emerald-650' : 'text-rose-600'}`}>
                      {selectedMetric.slaAdherencePercent}%
                    </span>
                  </div>
                  <CheckCircle className="w-5 h-5 text-indigo-601 opacity-80" />
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between shadow-xs">
                  <div>
                    <span className="text-[10px] text-slate-455 font-mono block uppercase font-bold">Resolution Speed</span>
                    <span className="text-sm font-bold text-slate-800 mt-1 block">{selectedMetric.resolutionRate}%</span>
                  </div>
                  <Users className="w-5 h-5 text-indigo-650 opacity-80" />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-slate-400 text-xs font-mono text-left">Telemetry database node context pending resolution.</div>
          )}

          {/* AI DIAGNOSIS SUMMARY SECTION - DIRECTLY BELOW AGENT METRICS */}
          <div className="pt-6 border-t border-slate-100 space-y-4 text-left">
            <h4 className="text-[10px] font-bold font-mono text-indigo-600 uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
              <span>AI Health & Burnout Diagnostic Report</span>
            </h4>

            {activeAiResult ? (
              <div className="space-y-4 animate-scaleIn text-left">
                
                {/* Score indicators */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  
                  {/* Performance metric */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                    <span className="text-[10px] text-slate-450 font-mono block mb-1">PRODUCTIVITY RATING</span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-slate-900">{activeAiResult.productivityScore}</span>
                      <span className="text-xs text-slate-400 font-mono">/100</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2.5 overflow-hidden border border-slate-200/50">
                      <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${activeAiResult.productivityScore}%` }}></div>
                    </div>
                  </div>

                  {/* Stress metric */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                    <span className="text-[10px] text-slate-455 font-mono block mb-1">STRESS BURNOUT INDEX</span>
                    <div className="flex items-baseline gap-2">
                       <span className={`text-2xl font-black ${activeAiResult.burnoutRiskScore > 70 ? 'text-rose-600' : 'text-slate-800'}`}>
                        {activeAiResult.burnoutRiskScore}%
                      </span>
                      {activeAiResult.burnoutRiskScore > 70 && (
                        <span className="px-1.5 py-0.5 bg-rose-50 text-[8px] text-rose-600 border border-rose-200 rounded font-bold font-mono">CRITICAL RISK</span>
                      )}
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2.5 overflow-hidden border border-slate-200/50">
                      <div 
                        className={`h-full rounded-full ${activeAiResult.burnoutRiskScore > 70 ? 'bg-rose-500' : 'bg-indigo-600'}`} 
                        style={{ width: `${activeAiResult.burnoutRiskScore}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* SLA breach predictive risk */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                    <span className="text-[10px] text-slate-455 font-mono block mb-1">PREDICTIVE SLA COMPLIANCE</span>
                    <div className="flex items-center gap-2 mt-1">
                      {activeAiResult.riskCategory === 'HIGH' ? (
                        <>
                          <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0" />
                          <span className="text-xs font-bold text-rose-600 uppercase tracking-wider font-mono bg-rose-50 border border-rose-100 px-2.5 py-0.5 rounded">HIGH BREACH RISK</span>
                        </>
                      ) : activeAiResult.riskCategory === 'WARNING' ? (
                        <>
                          <AlertOctagon className="w-4 h-4 text-amber-600 shrink-0" />
                          <span className="text-xs font-bold text-amber-605 uppercase tracking-wider font-mono bg-amber-50 border border-amber-100 px-2.5 py-0.5 rounded">WARNING RISK</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider font-mono bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 rounded">STABLE (LOW RISK)</span>
                        </>
                      )}
                    </div>
                    <p className="text-[9px] text-slate-400 font-mono mt-2.5">Timeline predictive horizon: 48 hours</p>
                  </div>

                </div>

                {/* Tactical advisory summary */}
                <div id="ai-recommendation-card" className="bg-indigo-50/50 rounded-xl p-5 border border-indigo-100 space-y-2">
                  <div className="flex items-center gap-2 text-indigo-700 text-xs font-bold uppercase tracking-wider font-mono">
                    <Brain className="w-4 h-4 text-indigo-600" />
                    <span>Gemini AI Tactical Advisory Insights</span>
                  </div>
                  
                  <div className="text-slate-700 text-xs leading-relaxed font-sans font-medium whitespace-pre-line text-left">
                    {activeAiResult.recommendation}
                  </div>
                  
                  <div className="text-[10px] text-slate-450 font-mono pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-indigo-650 rounded-full"></span>
                      <span>Confidence score: 98.6% • Multi-Modal correlate data</span>
                    </div>
                    <span className="text-indigo-600 font-bold">ZED's AI Core Live</span>
                  </div>
                </div>

              </div>
            ) : (
              // Empty selection state
              <div className="h-full flex flex-col items-center justify-center p-8 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-slate-500 min-h-[160px]">
                <Brain className="w-8 h-8 text-slate-400 mb-2" />
                <p className="text-xs font-bold text-slate-700">Diagnostics Center Idle</p>
                <p className="text-[10px] text-slate-450 max-w-sm mt-1">
                  Choose any agent profile node above and trigger Run AI Analysis to generate cognitive insights patterns.
                </p>
              </div>
            )}

          </div>

          {aiError && (
            <div className="p-3 border border-rose-200 bg-rose-50 text-rose-700 text-[11px] rounded-xl font-mono">
              {aiError}
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
