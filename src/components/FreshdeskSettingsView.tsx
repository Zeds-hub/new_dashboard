import React, { useState } from 'react';
import { 
  KeyRound, 
  Globe, 
  RefreshCcw, 
  HelpCircle, 
  ShieldCheck, 
  CheckCircle, 
  XOctagon, 
  Unplug
} from 'lucide-react';
import { FreshdeskConnection } from '../types';

interface FreshdeskSettingsViewProps {
  connection: FreshdeskConnection;
  onConnectFreshdesk: (domain: string, apiKey: string) => Promise<{ success: boolean; message: string; syncResult?: any }>;
}

export default function FreshdeskSettingsView({ connection, onConnectFreshdesk }: FreshdeskSettingsViewProps) {
  const [domain, setDomain] = useState(connection.domain || '');
  const [apiKey, setApiKey] = useState('demo'); // Default to demo key to make testing seamless
  
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domain.trim()) return;

    setTesting(true);
    setTestResult(null);

    try {
      const res = await onConnectFreshdesk(domain, apiKey);
      setTestResult({
        success: res.success,
        message: res.message
      });
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Heartbeat timeout. Verify domain address schema.'
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div id="opspulse-freshdesk-panel" className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn text-slate-800">
      
      {/* Settings Form Column */}
      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5 text-slate-800">
        
        <div className="flex justify-between items-center pb-4 border-b border-slate-100">
          <div>
            <h4 className="text-sm font-bold text-slate-900 font-sans uppercase tracking-tight">Freshdesk Node Integration Setup</h4>
            <p className="text-xs text-slate-500 font-medium">Map helpdesk agent roster profiles & live queues</p>
          </div>
          <KeyRound className="w-5 h-5 text-indigo-600" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Domain Address input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-indigo-600 uppercase tracking-wide">Freshdesk Domain URL</label>
            <div className="relative">
              <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                required
                placeholder="e.g. enterprise-helpdesk.freshdesk.com"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 text-xs rounded-xl text-slate-800 font-medium outline-none transition focus:bg-white"
              />
            </div>
            <p className="text-[10px] text-slate-450 font-sans">
              Do not include http:// or trailing slashes (e.g. acme.freshdesk.com)
            </p>
          </div>

          {/* Secret / Key entry */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-indigo-600 uppercase tracking-wide">Agent API Authorization Key</label>
            <input
              type="password"
              required
              placeholder="••••••••••••••••••••••••••••••••"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 text-xs rounded-xl text-slate-800 font-mono outline-none transition focus:bg-white"
            />
            <p className="text-[10px] text-slate-500 font-sans">
              Use <code className="text-indigo-700 font-mono font-bold bg-indigo-50 border border-indigo-100 px-1 py-0.5 rounded">demo</code> to bypass external checking and use simulated tickers data safely!
            </p>
          </div>

          {/* Test connection & save buttons */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="w-4 text-indigo-505" />
              <span className="text-[10px] font-sans font-medium">Keys are securely loaded in local context config sandbox</span>
            </div>

            <button
              type="submit"
              disabled={testing}
              className="flex items-center gap-2 bg-indigo-605 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl active:scale-[0.98] transition disabled:opacity-40 cursor-pointer shadow-md"
            >
              <RefreshCcw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
              <span>{testing ? 'Testing connection...' : 'Test & Save Configuration'}</span>
            </button>
          </div>

          {/* Test feedbacks */}
          {testResult && (
            <div className={`p-4 border rounded-xl flex items-start gap-3 animate-fadeIn ${
              testResult.success 
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                : 'bg-rose-50 text-rose-705 border-rose-205'
            }`}>
              {testResult.success ? (
                <>
                  <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1 font-sans">
                    <p className="font-bold">Heartbeat handshake successful!</p>
                    <p>{testResult.message}</p>
                  </div>
                </>
              ) : (
                <>
                  <XOctagon className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1 font-sans">
                    <p className="font-bold">Handshake validation failed</p>
                    <p>{testResult.message}</p>
                  </div>
                </>
              )}
            </div>
          )}

        </form>

      </div>

      {/* Integration details Panel */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-5 text-slate-800 shadow-xs text-left">
        <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest font-mono">Node Connection Details</h4>
        
        <div className="space-y-4">
          
          <div className="space-y-1">
            <span className="text-[10px] text-slate-450 font-sans uppercase block font-bold">Active Broker Status</span>
            <div className="flex items-center gap-2">
              {connection.status === 'CONNECTED' ? (
                <>
                  <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></span>
                  <span className="text-xs font-bold text-emerald-600 font-mono">HANDSHAKE ACTIVE</span>
                </>
              ) : (
                <>
                  <Unplug className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-bold text-slate-500 font-mono block">OFFLINE / SANDBOX mode</span>
                </>
              )}
            </div>
          </div>

          <div className="space-y-1 border-t border-slate-100 pt-3">
            <span className="text-[10px] text-slate-450 font-sans uppercase block font-bold">Sync Horizon Target</span>
            <p className="text-xs text-slate-600 font-medium font-sans">Auto polling background thread interval: <strong className="text-indigo-600">5 minutes</strong></p>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <span className="text-[10px] text-slate-455 font-sans uppercase block font-bold">Freshdesk Rate limit tokens</span>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-sans text-slate-500 font-medium">
                <span>API Quota Used</span>
                <span className="text-slate-800 font-bold">4,984 / 5,000 hourly</span>
              </div>
              <div className="w-full bg-slate-100 border border-slate-205 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full rounded-full" style={{ width: '99.2%' }}></div>
              </div>
            </div>
          </div>

        </div>

        {/* Sync Tip Guide */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-[11px] leading-relaxed text-slate-600 space-y-2 flex items-start gap-2.5">
          <HelpCircle className="w-4 shrink-0 text-indigo-500 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-slate-800">Finding your API token:</p>
            <ol className="list-decimal pl-3.5 space-y-1 font-sans text-slate-605">
              <li>Log in to your Freshdesk Agent account.</li>
              <li>Toggle "Profile Settings" in the upper-right dropdown.</li>
              <li>Copy the "Your API Key" token blocks instantly.</li>
            </ol>
          </div>
        </div>

      </div>

    </div>
  );
}
