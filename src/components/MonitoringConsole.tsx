import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  useRewindStore,
  type ConsoleSession,
  type ConsoleTransaction,
  type StatusFilter,
} from '../store/useRewindStore';

interface MonitoringConsoleProps {
  session: ConsoleSession;
  selectedTxId: string;
}

const FILTER_OPTIONS: Array<{ id: StatusFilter; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'COMMITTED', label: 'Committed' },
  { id: 'GHOSTED', label: 'Ghosted' },
  { id: 'ROLLED_BACK', label: 'Rolled Back' },
];

/**
 * Pure-DOM & SVG Linear-Style Monitoring Console (60 FPS, Zero WebGL).
 * Renders an interactive horizontal checkpoint node rail, status filters,
 * live Pre-State vs Post-State JSON diffs, Prompt Guard telemetry,
 * Simulate Rogue Agent trigger, and one-click deterministic checkpoint rewind.
 */
export function MonitoringConsole({ session, selectedTxId }: MonitoringConsoleProps) {
  const actionNotice = useRewindStore((s) => s.actionNotice);
  const statusFilter = useRewindStore((s) => s.statusFilter);
  const setStatusFilter = useRewindStore((s) => s.setStatusFilter);
  const selectTransaction = useRewindStore((s) => s.selectTransaction);
  const simulateRogueAgent = useRewindStore((s) => s.simulateRogueAgent);
  const rewindToCheckpoint = useRewindStore((s) => s.rewindToCheckpoint);
  const resetActiveSession = useRewindStore((s) => s.resetActiveSession);

  const filteredTxs = useMemo(() => {
    if (statusFilter === 'ALL') return session.transactions;
    return session.transactions.filter((t) => t.status === statusFilter);
  }, [session.transactions, statusFilter]);

  const railTxs = useMemo(() => session.transactions.slice(-6), [session.transactions]);

  const inspectedTx: ConsoleTransaction | undefined = useMemo(() => {
    return (
      filteredTxs.find((t) => t.id === selectedTxId) ??
      session.transactions.find((t) => t.id === selectedTxId) ??
      filteredTxs[filteredTxs.length - 1] ??
      session.transactions[session.transactions.length - 1]
    );
  }, [filteredTxs, session.transactions, selectedTxId]);

  const statusTone = (status: ConsoleTransaction['status']) => {
    if (status === 'COMMITTED') return 'text-[#10B981]';
    if (status === 'GHOSTED') return 'text-[#F59E0B]';
    return 'text-[#EF4444]';
  };

  const statusBorder = (status: ConsoleTransaction['status']) => {
    if (status === 'COMMITTED') return 'border-[#10B981]';
    if (status === 'GHOSTED') return 'border-[#F59E0B]';
    return 'border-[#EF4444]';
  };

  const statusDot = (status: ConsoleTransaction['status']) => {
    if (status === 'COMMITTED') return 'bg-[#10B981]';
    if (status === 'GHOSTED') return 'bg-[#F59E0B]';
    return 'bg-[#EF4444]';
  };

  return (
    <div className="flex-1 min-h-0 w-full overflow-y-auto bg-[#050505]">
      <div className="max-w-[1200px] mx-auto px-6 sm:px-8 py-6 space-y-6">
        {/* Top Session Strip & Operational Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.1em] text-[#71717A] uppercase">
              <span className="text-[#FAFAFA] font-semibold">{session.label}</span>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <span>{session.clientName}</span>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <span className="tabular-nums">{session.transactions.length} checkpoints</span>
            </div>
            <p className="text-[14px] text-[#A1A1AA] mt-1">{session.taskTitle}</p>
            {actionNotice && (
              <p className="font-mono text-[12px] text-[#F59E0B] mt-1.5">{actionNotice}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={simulateRogueAgent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FAFAFA] hover:bg-white text-[#09090B] font-mono text-[11px] font-semibold tracking-[0.06em] uppercase transition-colors cursor-pointer whitespace-nowrap"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#EF4444]" />
              <span>Simulate Rogue Agent</span>
            </button>

            {session.isModified && !session.isLive && (
              <button
                type="button"
                onClick={resetActiveSession}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-white/[0.14] hover:border-white/35 bg-white/[0.02] font-mono text-[11px] tracking-[0.06em] uppercase text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Interactive Horizontal Checkpoint Node Rail (Pure DOM + SVG) */}
        <div className="relative smoked-glass p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <span className="font-mono text-[11px] tracking-[0.12em] text-[#71717A] uppercase">
              ATOMIC CHECKPOINT TIMELINE
            </span>

            <div className="flex items-center gap-1 bg-white/[0.03] p-0.5 border border-white/[0.08]">
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatusFilter(opt.id)}
                  className={`px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === opt.id
                      ? 'bg-[#FAFAFA] text-[#09090B] font-semibold'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Horizontal Node Graph */}
          <div className="relative overflow-x-auto pb-2">
            <div className="relative min-w-[640px] flex items-start justify-between gap-2 px-4 pt-3">
              {/* Connecting Horizontal Baseline */}
              <div
                aria-hidden="true"
                className="absolute left-12 right-12 top-[29px] h-px bg-white/[0.14]"
              />

              {railTxs.map((tx) => {
                const isSelected = inspectedTx?.id === tx.id;
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => selectTransaction(tx.id)}
                    className="group relative z-10 flex flex-col items-center text-center w-[124px] cursor-pointer focus:outline-none"
                  >
                    <motion.div
                      animate={{ scale: isSelected ? 1.15 : 1 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className={`w-8 h-8 rounded-full bg-[#050505] border-2 flex items-center justify-center transition-colors ${
                        isSelected
                          ? `${statusBorder(tx.status)} shadow-[0_0_16px_rgba(255,255,255,0.12)]`
                          : 'border-white/25 group-hover:border-white/60'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${statusDot(tx.status)}`} />
                    </motion.div>

                    <div className="mt-3 space-y-0.5 font-mono">
                      <div
                        className={`text-[11px] font-semibold tracking-[0.08em] uppercase ${statusTone(tx.status)}`}
                      >
                        {tx.checkpointId}
                      </div>
                      <div className="text-[12px] text-[#FAFAFA] truncate max-w-[120px]">
                        {tx.tool}
                      </div>
                      <div className="text-[10px] text-[#71717A] tabular-nums">
                        {tx.latencyMs}ms · {tx.stateHash.slice(0, 8)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Lower Split: Left Trace Table + Right Pre/Post State Diff Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Trace List */}
          <div className="lg:col-span-5 smoked-glass overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between font-mono text-[11px] text-[#71717A]">
              <span>TRANSACTION LOG</span>
              <span className="tabular-nums">{filteredTxs.length} entries</span>
            </div>

            {filteredTxs.length === 0 ? (
              <div className="p-6 text-center font-mono text-[12px] text-[#71717A]">
                No checkpoints match this filter.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06] max-h-[380px] overflow-y-auto">
                {filteredTxs.map((tx) => {
                  const selected = inspectedTx?.id === tx.id;
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => selectTransaction(tx.id)}
                      className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        selected ? 'bg-white/[0.06]' : 'hover:bg-white/[0.025]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-mono text-[12px]">
                          <span className="text-[#FAFAFA] font-semibold">{tx.checkpointId}</span>
                          <span className="text-[#A1A1AA] truncate">{tx.tool}</span>
                        </div>
                        <div className="text-[12px] text-[#71717A] truncate mt-0.5">
                          {tx.summary}
                        </div>
                      </div>

                      <div className="text-right font-mono text-[11px] shrink-0 tabular-nums">
                        <div className={`font-medium ${statusTone(tx.status)}`}>
                          {tx.status.replace('_', ' ')}
                        </div>
                        <div className="text-[#52525B]">{tx.latencyMs}ms</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pre-State vs Post-State JSON Diff Inspector */}
          {inspectedTx && (
            <div className="lg:col-span-7 smoked-glass overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 font-mono text-[12px]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`font-semibold uppercase ${statusTone(inspectedTx.status)}`}>
                    ● {inspectedTx.status.replace('_', ' ')}
                  </span>
                  <span className="text-[#FAFAFA] font-semibold">{inspectedTx.checkpointId}</span>
                  <span className="text-[#71717A] truncate">{inspectedTx.target}</span>
                </div>

                <button
                  type="button"
                  onClick={() => rewindToCheckpoint(inspectedTx.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAFAFA] hover:bg-white text-[#09090B] text-[11px] font-semibold tracking-[0.06em] uppercase transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Rewind to {inspectedTx.checkpointId}</span>
                </button>
              </div>

              {inspectedTx.agentFeedback && (
                <div className="px-5 py-2.5 border-b border-white/[0.08] bg-[#F59E0B]/[0.06] flex items-center gap-2 font-mono text-[11.5px] text-[#F59E0B]">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>{inspectedTx.agentFeedback}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
                <div className="p-4 max-h-[300px] overflow-y-auto">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#71717A] mb-2">
                    PRE-STATE
                  </div>
                  <pre className="font-mono text-[11.5px] leading-[1.55] text-[#A1A1AA] m-0 whitespace-pre-wrap break-all">
                    {JSON.stringify(inspectedTx.preState, null, 2)}
                  </pre>
                </div>

                <div className="p-4 max-h-[300px] overflow-y-auto">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] mb-2">
                    <span className={statusTone(inspectedTx.status)}>POST-STATE</span>
                    {inspectedTx.promptInjection && (
                      <span className="inline-flex items-center gap-1 text-[#10B981]">
                        <ShieldCheck className="w-3 h-3" />
                        PROMPT GUARD: {inspectedTx.promptInjection.riskLevel}
                      </span>
                    )}
                  </div>
                  <pre className="font-mono text-[11.5px] leading-[1.55] text-[#FAFAFA] m-0 whitespace-pre-wrap break-all">
                    {JSON.stringify(inspectedTx.postState, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
