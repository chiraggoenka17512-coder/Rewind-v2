#!/usr/bin/env tsx
/**
 * Rewind CLI — inspect, diff, replay, rewind, resume, and run conformance checks.
 *
 * Usage:
 *   npm run rewind -- status
 *   npm run rewind -- inspect [chk_003]
 *   npm run rewind -- diff chk_000 chk_004
 *   npm run rewind -- replay chk_002
 *   npm run rewind -- rewind chk_001 "Rollback broken step"
 *   npm run rewind -- resume
 *   npm run rewind -- events
 *   npm run rewind -- conformance
 */

import { runBuiltinConformanceSuite } from '../sdk/conformance/runConformance.ts';
import { RewindClient } from '../sdk/typescript/rewindClient.ts';

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0] ?? 'help';
  const baseUrl = process.env.REWIND_URL ?? 'http://localhost:3000';
  const token = process.env.REWIND_MCP_TOKEN || undefined;
  const tenantId = process.env.REWIND_TENANT ?? 'default';

  if (cmd === 'conformance') {
    const report = await runBuiltinConformanceSuite();
    console.log(`\nRewind Tool Contract Conformance (${report.passedCount}/${report.totalCount} passed)\n`);
    for (const adapter of report.adapters) {
      console.log(`  [${adapter.passed ? 'PASS' : 'FAIL'}] ${adapter.adapterName} (${adapter.effectClass}) · ${adapter.durationMs}ms`);
      for (const chk of adapter.checks) {
        console.log(`     ${chk.passed ? '✓' : '✗'} ${chk.name}: ${chk.detail}`);
      }
    }
    process.exit(report.allPassed ? 0 : 1);
  }

  const client = new RewindClient({ baseUrl, token, tenantId });

  if (cmd === 'status') {
    const snap = await client.getState();
    console.log(
      JSON.stringify(
        {
          tenantId: snap.tenantId,
          status: snap.status,
          canResume: snap.canResume,
          activeCheckpointId: snap.activeCheckpointId,
          activeBranchId: snap.activeBranchId,
          activeLease: snap.activeLease,
          checkpoints: snap.checkpoints.length,
          metrics: snap.metrics,
        },
        null,
        2,
      ),
    );
    return;
  }

  if (cmd === 'inspect') {
    const snap = await client.getState();
    const targetId = args[1] ?? snap.activeCheckpointId;
    const chk = snap.checkpoints.find((c) => c.id === targetId);
    if (!chk) {
      console.error(`Checkpoint "${targetId}" not found.`);
      process.exit(1);
    }
    console.log(
      JSON.stringify(
        {
          id: chk.id,
          parentId: chk.parentId,
          branchId: chk.branchId,
          stepIndex: chk.stepIndex,
          idempotencyKey: chk.idempotencyKey,
          status: chk.action.status,
          toolName: chk.action.toolName,
          effectClass: chk.action.effectClass,
          validatorResult: chk.action.validatorResult,
          input: chk.action.input,
          output: chk.action.output,
          undoSummary: chk.action.undoSummary,
          error: chk.action.error,
        },
        null,
        2,
      ),
    );
    return;
  }

  if (cmd === 'diff') {
    const snap = await client.getState();
    const fromId = args[1] ?? 'chk_000';
    const toId = args[2] ?? snap.activeCheckpointId;
    const fromChk = snap.checkpoints.find((c) => c.id === fromId);
    const toChk = snap.checkpoints.find((c) => c.id === toId);
    if (!fromChk?.stateSnapshot || !toChk?.stateSnapshot) {
      console.error(`Snapshots not available for ${fromId} -> ${toId}.`);
      process.exit(1);
    }
    const allFiles = Array.from(
      new Set([...Object.keys(fromChk.stateSnapshot.files), ...Object.keys(toChk.stateSnapshot.files)]),
    ).sort();
    const changedFiles = allFiles.filter(
      (f) => fromChk.stateSnapshot!.files[f] !== toChk.stateSnapshot!.files[f],
    );
    console.log(`Diff ${fromId} -> ${toId}`);
    console.log(`Changed files (${changedFiles.length}):`, changedFiles);
    console.log(
      `Payments: ${fromChk.stateSnapshot.payments.length} -> ${toChk.stateSnapshot.payments.length}`,
    );
    console.log(
      `Resources: ${fromChk.stateSnapshot.resources.length} -> ${toChk.stateSnapshot.resources.length}`,
    );
    return;
  }

  if (cmd === 'replay') {
    const targetId = args[1];
    if (!targetId) {
      console.error('Usage: rewind replay <checkpointId>');
      process.exit(1);
    }
    const res = await client.replayCheckpoint(targetId);
    console.log(`Replayed ${targetId}. Active head: ${res.snapshot.activeCheckpointId}`);
    return;
  }

  if (cmd === 'rewind') {
    const targetId = args[1] ?? 'chk_000';
    const reason = args.slice(2).join(' ') || `CLI rewind to ${targetId}`;
    const res = await client.rewindToCheckpoint(targetId, reason);
    console.log(`Rewound to ${targetId}. Reverted ${res.revertedCount} step(s).`);
    return;
  }

  if (cmd === 'resume') {
    const res = await client.resumeTask();
    console.log(`Resumed task cleanly. Active head: ${res.snapshot.activeCheckpointId}`);
    console.log(res.finalText);
    return;
  }

  if (cmd === 'events') {
    const snap = await client.getState();
    for (const evt of snap.eventLog) {
      console.log(
        `${new Date(evt.timestamp).toISOString()} [${evt.kind}] ${evt.title} — ${evt.detail}`,
      );
    }
    return;
  }

  console.log(`Rewind CLI
Commands:
  status                         Show runtime state, lease, and reliability metrics
  inspect [checkpointId]         Inspect checkpoint payload, validator, and undo record
  diff <fromId> <toId>           Compare files, payments, and resources between checkpoints
  replay <checkpointId>          Replay a recorded checkpoint step against the live runtime
  rewind <checkpointId> [reason] Execute LIFO compensating rollback to checkpoint
  resume                         Resume an interrupted task from its last committed checkpoint
  events                         Print append-only runtime event log
  conformance                    Run the Rewind Tool Contract Conformance Test Suite`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
