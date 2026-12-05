import { useState } from 'react';
import { HardDrive, Laptop, LogOut, Plus, Trash2 } from 'lucide-react';
import type { AccountUser, LinkedDevice } from '../../server/accountStore';

interface SettingsViewProps {
  user: AccountUser | null;
  devices: LinkedDevice[];
  onSignOut: () => Promise<void>;
  onOpenLogin: () => void;
  onRevokeDevice: (deviceId: string) => Promise<void>;
  onLinkNewDevice: () => void;
  onClearLocalSnapshots: () => Promise<void>;
}

export function SettingsView({
  user,
  devices,
  onSignOut,
  onOpenLogin,
  onRevokeDevice,
  onLinkNewDevice,
  onClearLocalSnapshots,
}: SettingsViewProps) {
  const [clearing, setClearing] = useState(false);
  const [clearedMessage, setClearedMessage] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const handleClear = async () => {
    setClearing(true);
    setClearedMessage(null);
    try {
      await onClearLocalSnapshots();
      setClearedMessage('Local workspace snapshots cleared cleanly.');
      window.setTimeout(() => setClearedMessage(null), 3000);
    } finally {
      setClearing(false);
    }
  };

  const handleRevoke = async (id: string) => {
    setRevokingId(id);
    try {
      await onRevokeDevice(id);
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#09090B]">
      <div className="max-w-2xl mx-auto py-10 px-6 space-y-8">
        <div>
          <h1 className="text-[20px] font-semibold text-[#FAFAFA] tracking-[-0.015em]">
            Settings
          </h1>
          <p className="mt-1.5 text-[14px] text-[#8E8E98]">
            Manage your Rewind developer account, linked MCP agent clients, and local snapshot
            storage.
          </p>
        </div>

        {/* Section 1: Account Profile */}
        <section className="rounded-lg border border-[#222227] bg-[#111114] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#222227] flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold text-[#FAFAFA]">Account Profile</h2>
            {user && (
              <span className="px-2.5 py-0.5 rounded-md bg-[#1C1C21] border border-[#2E2E34] text-[12px] font-medium text-[#D4D4D8]">
                {user.plan}
              </span>
            )}
          </div>

          <div className="p-5">
            {user ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-[15px] font-semibold text-[#FAFAFA]">{user.name}</div>
                  <div className="text-[14px] text-[#8E8E98]">{user.email}</div>
                </div>

                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#1C1C21] hover:bg-[#26262E] border border-[#2E2E34] text-[13px] font-medium text-[#FAFAFA] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5 text-[#8E8E98]" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-[15px] font-semibold text-[#FAFAFA]">
                    Signed out (Guest Mode)
                  </div>
                  <p className="text-[14px] text-[#8E8E98]">
                    Sign in to authorize new MCP clients and sync safety policies.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="px-4 py-2 rounded-md bg-[#F59E0B] hover:bg-[#FBBF24] text-[#09090B] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Sign In
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Section 2: Linked MCP Devices */}
        <section className="rounded-lg border border-[#222227] bg-[#111114] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#222227] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
                Linked MCP Devices
              </h2>
            </div>

            <button
              type="button"
              onClick={onLinkNewDevice}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#F59E0B] hover:bg-[#FBBF24] text-[#09090B] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Link New Device</span>
            </button>
          </div>

          {devices.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <p className="text-[14px] text-[#8E8E98]">
                No MCP agent clients are currently linked to this account.
              </p>
              <button
                type="button"
                onClick={onLinkNewDevice}
                className="text-[14px] font-medium text-[#F59E0B] hover:underline cursor-pointer"
              >
                + Link your first device
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#222227]">
              {devices.map((device) => (
                <div
                  key={device.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-md bg-[#16161A] border border-[#2A2A32] flex items-center justify-center shrink-0 mt-0.5">
                      <Laptop className="w-4 h-4 text-[#D4D4D8]" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-[14px] font-semibold text-[#FAFAFA]">
                          {device.clientLabel}
                        </span>
                        <span className="font-mono text-[12px] text-[#8E8E98]">
                          {device.deviceCode}
                        </span>
                      </div>
                      <div className="text-[13px] text-[#8E8E98]">
                        {device.machineName} · {device.linkedLabel}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={revokingId === device.id}
                    onClick={() => void handleRevoke(device.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1C1C21] hover:bg-[#26262E] border border-[#2E2E34] text-[13px] font-medium text-[#D4D4D8] hover:text-[#F59E0B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{revokingId === device.id ? 'Revoking...' : 'Revoke / Unlink'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 3: Local Daemon & Backup Storage */}
        <section className="rounded-lg border border-[#222227] bg-[#111114] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#222227] flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#8E8E98]" />
            <h2 className="text-[15px] font-semibold text-[#FAFAFA]">
              Local Daemon &amp; Backup Storage
            </h2>
          </div>

          <div className="divide-y divide-[#222227] text-[14px]">
            <div className="px-5 py-3.5 flex items-center justify-between gap-4">
              <span className="text-[#8E8E98]">MCP Gateway Port</span>
              <code className="font-mono text-[13px] text-[#FAFAFA]">localhost:4040</code>
            </div>

            <div className="px-5 py-3.5 flex items-center justify-between gap-4">
              <span className="text-[#8E8E98]">Backup Retention</span>
              <span className="text-[#FAFAFA] font-medium">Last 50 checkpoints</span>
            </div>

            <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-[14px] font-medium text-[#FAFAFA]">
                  Clear Local Snapshots
                </div>
                <p className="text-[13px] text-[#8E8E98]">
                  Purge cached copy-on-write checkpoints from your local workspace store.
                </p>
                {clearedMessage && (
                  <p className="mt-1.5 text-[13px] font-medium text-[#F59E0B]">
                    {clearedMessage}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={clearing}
                onClick={() => void handleClear()}
                className="px-4 py-2 rounded-md bg-[#1C1C21] hover:bg-[#26262E] border border-[#2E2E34] text-[13px] font-medium text-[#FAFAFA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {clearing ? 'Clearing...' : 'Clear Local Snapshots'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
