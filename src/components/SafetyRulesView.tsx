import { useState } from 'react';
import type { AutonomousRule } from '../data/rewindData';

interface SafetyRulesViewProps {
  rules: AutonomousRule[];
  onToggleRule: (ruleId: AutonomousRule['id']) => void;
}

export function SafetyRulesView({ rules, onToggleRule }: SafetyRulesViewProps) {
  const [savedRuleId, setSavedRuleId] = useState<AutonomousRule['id'] | null>(null);

  const handleToggle = (ruleId: AutonomousRule['id']) => {
    onToggleRule(ruleId);
    setSavedRuleId(ruleId);
    window.setTimeout(() => {
      setSavedRuleId((curr) => (curr === ruleId ? null : curr));
    }, 1800);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#09090B]">
      <div className="max-w-2xl mx-auto py-10 px-6 space-y-6">
        <div>
          <h1 className="text-[20px] font-semibold text-[#FAFAFA] tracking-[-0.015em]">
            Safety Rules
          </h1>
          <p className="mt-1.5 text-[14px] text-[#8E8E98] leading-relaxed">
            Configure autonomous guardrails. When a rule triggers, Rewind catches and reverts
            the bad action automatically without interrupting your flow.
          </p>
        </div>

        <div className="space-y-4">
          {rules.map((rule) => {
            const justSaved = savedRuleId === rule.id;
            return (
              <div
                key={rule.id}
                className="p-5 rounded-lg border border-[#222227] bg-[#111114] transition-colors"
              >
                <div className="flex items-start justify-between gap-6">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h2 className="text-[16px] font-semibold text-[#FAFAFA]">
                        {rule.title}
                      </h2>
                      <span
                        className={`font-mono text-[12px] font-semibold ${
                          rule.enabled ? 'text-[#F59E0B]' : 'text-[#71717A]'
                        }`}
                      >
                        {rule.enabled ? 'ON' : 'OFF'}
                      </span>
                      {justSaved && (
                        <span className="text-[13px] font-medium text-[#D4D4D8]">
                          Saved
                        </span>
                      )}
                    </div>

                    <p className="text-[14px] text-[#8E8E98] leading-relaxed">
                      {rule.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    aria-label={rule.title}
                    onClick={() => handleToggle(rule.id)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-150 cursor-pointer shrink-0 flex items-center mt-0.5 ${
                      rule.enabled ? 'bg-[#F59E0B]' : 'bg-[#2A2A32]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-5 h-5 rounded-full transition-transform duration-150 ${
                        rule.enabled
                          ? 'translate-x-5 bg-[#09090B]'
                          : 'translate-x-0 bg-[#FAFAFA]'
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-4 pt-3 border-t border-[#1D1D23] flex items-center gap-2 text-[13px]">
                  <span
                    aria-hidden="true"
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      rule.enabled ? 'bg-[#F59E0B]' : 'bg-[#52525B]'
                    }`}
                  />
                  <span className={rule.enabled ? 'text-[#D4D4D8]' : 'text-[#8E8E98]'}>
                    {rule.enabled ? rule.activeText : rule.pausedText}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
