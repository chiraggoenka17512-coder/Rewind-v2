import { useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy, Globe, Link2, Play } from 'lucide-react';
import { SETUP_CLIENTS, type SetupClientKey } from '../data/rewindData';

interface ConnectAgentViewProps {
  selectedClient: SetupClientKey;
  onSelectClient: (client: SetupClientKey) => void;
  onOpenDeviceLinkFlow: (clientKey: string, deviceCode: string) => void;
  onSimulateSelfHealingRun: () => void;
}

function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ConnectAgentView({
  selectedClient,
  onSelectClient,
  onOpenDeviceLinkFlow,
  onSimulateSelfHealingRun,
}: ConnectAgentViewProps) {
  const [showManual, setShowManual] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'cmd' | 'manual' | null>(null);
  const [olostepStatus, setOlostepStatus] = useState<{
    configured: boolean;
    mcpUrl: string;
    tools: string[];
    liveCalls: number;
    cacheHits: number;
    snapshotCount: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/olostep/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setOlostepStatus(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeSpec =
    SETUP_CLIENTS.find((c) => c.id === selectedClient) ?? SETUP_CLIENTS[0];

  const handleCopy = async (key: 'cmd' | 'manual', value: string) => {
    await copyText(value);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1800);
  };

  const clientParam =
    selectedClient === 'claude'
      ? 'claude-code'
      : selectedClient === 'antigravity'
        ? 'antigravity'
        : selectedClient === 'cursor'
          ? 'cursor'
          : 'claude-code';

  return (
    <div className="flex-1 overflow-y-auto bg-[#09090B]">
      <div className="max-w-2xl mx-auto py-10 px-6 space-y-8">
        <div>
          <h1 className="text-[20px] font-semibold text-[#FAFAFA] tracking-[-0.015em]">
            Connect Agent
          </h1>
          <p className="mt-1.5 text-[14px] text-[#8E8E98] leading-relaxed">
            Running this command automatically opens your browser to link your Rewind account,
            just like <code className="font-mono text-[#D4D4D8]">gh auth login</code>.
          </p>
        </div>

        {/* Client Tabs */}
        <div
          role="tablist"
          aria-label="Choose AI client"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        >
          {SETUP_CLIENTS.map((client) => {
            const isActive = client.id === activeSpec.id;
            return (
              <button
                key={client.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectClient(client.id)}
                className={`px-4 py-2.5 rounded-lg text-[14px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#16161A] border-[#F59E0B] text-[#FAFAFA]'
                    : 'bg-[#111114] border-[#222227] text-[#8E8E98] hover:text-[#FAFAFA] hover:border-[#2E2E36]'
                }`}
              >
                {client.label}
              </button>
            );
          })}
        </div>

        {/* 1-Line Install Command Box */}
        <div className="space-y-3">
          <div className="bg-[#111114] border border-[#222227] rounded-lg p-4 flex items-center justify-between gap-4">
            <code className="font-mono text-[15px] text-[#FAFAFA] select-all truncate">
              {activeSpec.command}
            </code>
            <button
              type="button"
              onClick={() => handleCopy('cmd', activeSpec.command)}
              className="inline-flex items-center gap-2 bg-[#1C1C21] hover:bg-[#26262E] border border-[#2E2E34] text-[#FAFAFA] text-[13px] font-medium px-3.5 py-2 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedKey === 'cmd' ? (
                <>
                  <Check className="w-4 h-4 text-[#F59E0B]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#8E8E98]" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          {/* Collapsible Manual Config */}
          <div>
            <button
              type="button"
              aria-expanded={showManual}
              onClick={() => setShowManual((p) => !p)}
              className="inline-flex items-center gap-1.5 text-[14px] text-[#8E8E98] hover:text-[#FAFAFA] transition-colors cursor-pointer"
            >
              {showManual ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
              <span>
                Show manual {activeSpec.isCodeSnippet ? 'SDK wrapper' : 'JSON config'} (
                {activeSpec.configPath})
              </span>
            </button>

            {showManual && (
              <div className="mt-3 bg-[#111114] border border-[#222227] rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#222227] flex items-center justify-between gap-3">
                  <span className="font-mono text-[13px] text-[#8E8E98]">
                    {activeSpec.configPath}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('manual', activeSpec.manualSnippet)}
                    className="text-[13px] font-medium text-[#D4D4D8] hover:text-[#FAFAFA] cursor-pointer"
                  >
                    {copiedKey === 'manual' ? 'Copied' : 'Copy snippet'}
                  </button>
                </div>
                <pre className="p-4 font-mono text-[13px] leading-[1.6] text-[#D4D4D8] overflow-x-auto m-0">
                  {activeSpec.manualSnippet}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* MCP Browser Handshake Preview Card */}
        <div className="p-5 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/[0.06] space-y-4">
          <div className="space-y-1">
            <div className="font-mono text-[12px] font-semibold uppercase tracking-wider text-[#F59E0B]">
              AUTOMATIC MCP BROWSER HANDSHAKE
            </div>
            <h2 className="text-[16px] font-semibold text-[#FAFAFA]">
              Test the exact IDE device-pairing experience
            </h2>
            <p className="text-[14px] text-[#D4D4D8] leading-relaxed">
              When you run <code className="font-mono text-[#FAFAFA]">npx @rewind-dev/init</code>,
              the local MCP server opens{' '}
              <code className="font-mono text-[#F59E0B]">
                /link?client={clientParam}&amp;device_code=RW-8492
              </code>{' '}
              to authorize your workstation cleanly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenDeviceLinkFlow(clientParam, 'RW-8492')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#F59E0B] hover:bg-[#FBBF24] text-[#09090B] text-[14px] font-semibold transition-colors cursor-pointer"
            >
              <Link2 className="w-4 h-4" />
              <span>Simulate MCP Install &amp; Browser Sign-In Flow</span>
            </button>

            <button
              type="button"
              onClick={onSimulateSelfHealingRun}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#1C1C21] hover:bg-[#26262E] border border-[#2E2E34] text-[#FAFAFA] text-[14px] font-medium transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 text-[#F59E0B]" />
              <span>Run Live Self-Healing Trace</span>
            </button>
          </div>
        </div>

        {/* Olostep Upstream MCP Provider Status */}
        <div className="p-5 rounded-lg border border-[#222227] bg-[#111114] space-y-4">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-mono text-[12px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                <Globe className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>UPSTREAM MCP PROVIDER · OLOSTEP</span>
              </div>
              <h2 className="text-[16px] font-semibold text-[#FAFAFA]">
                Deterministic Web Scraping, Search &amp; Crawl Snapshots
              </h2>
            </div>
            <span
              className={`font-mono text-[12px] px-2.5 py-1 rounded-md border whitespace-nowrap ${
                olostepStatus?.configured
                  ? 'bg-[#F59E0B]/15 border-[#F59E0B]/40 text-[#F59E0B]'
                  : 'bg-[#16161A] border-[#2A2A32] text-[#A1A1AA]'
              }`}
            >
              {olostepStatus?.configured ? 'API Key Active' : 'Set OLOSTEP_API_KEY'}
            </span>
          </div>

          <dl className="divide-y divide-[#222227] border-y border-[#222227] text-[13px]">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[#8E8E98]">Upstream MCP Endpoint</dt>
              <dd className="font-mono text-[#FAFAFA] truncate">
                {olostepStatus?.mcpUrl ?? 'https://mcp.olostep.com/mcp'}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[#8E8E98]">Proxied Tools</dt>
              <dd className="font-mono text-[#D4D4D8] truncate">
                {(olostepStatus?.tools ?? ['olostep__scrape', 'olostep__search', 'olostep__crawl', 'olostep__answer']).join(', ')}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[#8E8E98]">Snapshot Cache Telemetry</dt>
              <dd className="font-mono text-[#D4D4D8] tabular-nums">
                {olostepStatus?.snapshotCount ?? 0} snapshots · {olostepStatus?.cacheHits ?? 0} replay hits
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
