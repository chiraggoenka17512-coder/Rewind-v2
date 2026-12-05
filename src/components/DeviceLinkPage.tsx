import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Laptop, ShieldCheck, Terminal } from 'lucide-react';
import type { AccountUser } from '../../server/accountStore';
import { AuthPage } from './AuthPage';

interface DeviceLinkPageProps {
  user: AccountUser | null;
  clientKey: string;
  deviceCode: string;
  onEmailLogin: (email: string, password: string) => Promise<void>;
  onEmailSignup: (name: string, email: string, password: string) => Promise<void>;
  onProviderLogin: (provider: 'github' | 'google') => Promise<void>;
  onAuthorizeDevice: (params: {
    clientKey: string;
    clientLabel: string;
    machineName: string;
    deviceCode: string;
  }) => Promise<void>;
  onOpenConsole: () => void;
  onOpenSettings: () => void;
  onGoHome: () => void;
}

function formatClientLabel(key: string): string {
  const normalized = key.toLowerCase();
  if (normalized.includes('claude')) return 'Claude Code';
  if (normalized.includes('antigravity')) return 'Antigravity IDE';
  if (normalized.includes('cursor')) return 'Cursor';
  return 'MCP Client';
}

export function DeviceLinkPage({
  user,
  clientKey,
  deviceCode,
  onEmailLogin,
  onEmailSignup,
  onProviderLogin,
  onAuthorizeDevice,
  onOpenConsole,
  onOpenSettings,
  onGoHome,
}: DeviceLinkPageProps) {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authorizing, setAuthorizing] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clientLabel = formatClientLabel(clientKey);
  const cliDisplayName = clientLabel === 'Claude Code' ? 'Claude Code CLI' : clientLabel;
  const machineName = 'Windows-Laptop';

  // If NOT signed in, show AuthPage with top MCP linking banner
  if (!user) {
    return (
      <AuthPage
        initialMode={authMode}
        linkBanner={{ clientLabel, deviceCode }}
        onEmailLogin={onEmailLogin}
        onEmailSignup={onEmailSignup}
        onProviderLogin={onProviderLogin}
        onSwitchMode={setAuthMode}
        onGoHome={onGoHome}
      />
    );
  }

  const handleAuthorize = async () => {
    setError(null);
    setAuthorizing(true);
    try {
      await onAuthorizeDevice({
        clientKey,
        clientLabel,
        machineName,
        deviceCode,
      });
      setAuthorized(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authorize device.');
    } finally {
      setAuthorizing(false);
    }
  };

  return (
    <div className="min-h-screen w-screen overflow-y-auto bg-[#09090B] text-[#FAFAFA] flex flex-col">
      <div className="h-[56px] px-6 border-b border-[#222227] flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onOpenConsole}
          className="inline-flex items-center gap-2 text-[14px] text-[#8E8E98] hover:text-[#FAFAFA] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Console</span>
        </button>

        <span className="font-mono text-[12px] text-[#8E8E98]">
          Signed in as {user.email}
        </span>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-[#111114] border border-[#222227] rounded-lg p-7 space-y-6">
          {authorized ? (
            <>
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-md bg-[#F59E0B]/15 border border-[#F59E0B]/50 flex items-center justify-center text-[#F59E0B]">
                  <Check className="w-6 h-6" />
                </div>

                <h1 className="text-[20px] font-semibold text-[#FAFAFA]">
                  ✓ {clientLabel} Linked!
                </h1>

                <p className="text-[14px] text-[#A1A1AA] leading-relaxed">
                  Device code <code className="font-mono text-[#F59E0B]">{deviceCode}</code> is
                  now paired with <span className="text-[#FAFAFA]">{user.email}</span>. You can
                  return to your terminal or open the Console.
                </p>
              </div>

              <div className="p-4 rounded-md bg-[#0E0E11] border border-[#222227] font-mono text-[13px] text-[#D4D4D8] space-y-1">
                <div className="text-[#8E8E98]">$ rewind status</div>
                <div>client: {cliDisplayName}</div>
                <div className="text-[#F59E0B]">protection: autonomous ghost-sandbox active</div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={onOpenConsole}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-[#F59E0B] hover:bg-[#FBBF24] text-[#09090B] text-[14px] font-semibold transition-colors cursor-pointer"
                >
                  <span>Open Console</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="py-2.5 px-4 rounded-md bg-[#16161A] hover:bg-[#1E1E24] border border-[#2A2A32] text-[#FAFAFA] text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  Connected Devices
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 font-mono text-[12px] text-[#F59E0B]">
                  <Terminal className="w-3.5 h-3.5" />
                  <span>MCP DEVICE AUTHORIZATION</span>
                </div>
                <h1 className="text-[20px] font-semibold text-[#FAFAFA]">
                  Authorize {clientLabel}
                </h1>
                <p className="text-[14px] text-[#8E8E98] leading-relaxed">
                  Confirm the code below matches your terminal to link this local MCP server
                  with your Rewind account.
                </p>
              </div>

              {/* Device Details */}
              <div className="divide-y divide-[#222227] border-y border-[#222227] text-[14px]">
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#8E8E98]">Client</span>
                  <span className="font-medium text-[#FAFAFA]">{cliDisplayName}</span>
                </div>

                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#8E8E98]">Machine</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#FAFAFA]">
                    <Laptop className="w-3.5 h-3.5 text-[#8E8E98]" />
                    <span>{machineName}</span>
                  </span>
                </div>

                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#8E8E98]">Device Code</span>
                  <code className="font-mono text-[15px] font-semibold text-[#F59E0B] tracking-wider">
                    {deviceCode}
                  </code>
                </div>
              </div>

              {/* Permissions */}
              <div className="p-4 rounded-md bg-[#0E0E11] border border-[#222227] space-y-2">
                <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#FAFAFA]">
                  <ShieldCheck className="w-4 h-4 text-[#F59E0B]" />
                  <span>Requested Permissions</span>
                </div>
                <p className="text-[13px] text-[#8E8E98] leading-relaxed">
                  Read tool calls, create local backups, run Ghost Sandbox checks, and
                  automatically revert broken mutations.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-md border border-[#F59E0B]/50 bg-[#F59E0B]/[0.08] text-[13px] text-[#F59E0B]">
                  {error}
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={authorizing}
                  onClick={handleAuthorize}
                  className="w-full py-2.5 px-4 rounded-md bg-[#F59E0B] hover:bg-[#FBBF24] text-[#09090B] text-[14px] font-semibold transition-colors cursor-pointer"
                >
                  {authorizing ? 'Linking device...' : `Authorize & Link ${clientLabel}`}
                </button>
                <button
                  type="button"
                  onClick={onOpenConsole}
                  className="w-full py-2 px-4 rounded-md bg-[#16161A] hover:bg-[#1E1E24] border border-[#242429] text-[13px] font-medium text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
