import {
  ArrowRight,
  BookOpen,
  Check,
  Printer,
  Scale,
  Sun,
  Wrench,
} from 'lucide-react';
import type { ActionPriority, ConsultationRecord, SeverityTier } from '../lib/types';

interface ConsultationDossierProps {
  record: ConsultationRecord;
  checkedActions: Record<string, boolean>;
  onToggleAction: (actionKey: string) => void;
  onFollowUpClick: (question: string) => void;
  onOpenReport: () => void;
}

const SEVERITY_STYLES: Record<SeverityTier, { text: string; bar: string }> = {
  Optimal: { text: 'text-[#4A6B5D]', bar: 'bg-[#4A6B5D]' },
  'Minor Imbalance': { text: 'text-[#8C6726]', bar: 'bg-[#B5893D]' },
  'Moderate Conflict': { text: 'text-[#A66E38]', bar: 'bg-[#A66E38]' },
  'High Priority': { text: 'text-[#9A4A3A]', bar: 'bg-[#9A4A3A]' },
};

const PRIORITY_GROUPS: ActionPriority[] = [
  'Immediate (Today)',
  'Short-Term (Decor/Layout)',
  'Architectural (If Renovating)',
];

const ELEMENT_META = [
  { key: 'earth', label: 'Earth', sanskrit: 'Prithvi', barColor: 'bg-[#9B8566]' },
  { key: 'water', label: 'Water', sanskrit: 'Jala', barColor: 'bg-[#4A6B5D]' },
  { key: 'fire', label: 'Fire', sanskrit: 'Agni', barColor: 'bg-[#B5893D]' },
  { key: 'air', label: 'Air', sanskrit: 'Vayu', barColor: 'bg-[#6F8578]' },
  { key: 'space', label: 'Space', sanskrit: 'Akasha', barColor: 'bg-[#6E7278]' },
] as const;

export function ConsultationDossier({
  record,
  checkedActions,
  onToggleAction,
  onFollowUpClick,
  onOpenReport,
}: ConsultationDossierProps) {
  const { result, context, northDegree, isPreviewSample, timestamp, question } = record;
  const severityStyle = SEVERITY_STYLES[result.severity_tier] || SEVERITY_STYLES['Minor Imbalance'];

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - result.vaastu_alignment_score / 100);

  const groupedActions = PRIORITY_GROUPS.map((priority) => ({
    priority,
    items: result.action_plan
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => item.priority === priority),
  })).filter((g) => g.items.length > 0);

  const completedCount = result.action_plan.filter(
    (_, idx) => checkedActions[`${record.id}:${idx}`]
  ).length;

  return (
    <article
      aria-label="Consultation Dossier"
      className="space-y-8 border border-[#E6E0D4] bg-white p-6 sm:p-10"
    >
      {/* Dossier header metadata (zero-pill clean inline typography) */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6E0D4] pb-6">
        <div className="max-w-2xl space-y-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C615D]">
            <span>{context.propertyType}</span>
            <span aria-hidden="true">·</span>
            <span>{context.hemisphere} Hemisphere</span>
            <span aria-hidden="true">·</span>
            <span>{context.primaryGoal}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{Math.round(northDegree)}° Heading</span>
            {isPreviewSample && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#8C6726]">Offline Preview Sample</span>
              </>
            )}
          </div>
          <h2 className="font-serif text-2xl font-medium leading-snug text-[#1F2421] sm:text-3xl">
            Spatial Alignment Assessment
          </h2>
          <p className="text-xs leading-relaxed text-[#787D79]">
            Inquiry recorded {new Date(timestamp).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })}{' '}
            — &ldquo;{question}&rdquo;
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenReport}
          className="no-print inline-flex items-center gap-2 rounded-sm border border-[#DCD5C8] bg-[#FAF8F4] px-4 py-2 text-xs font-medium text-[#1F2421] transition-colors hover:border-[#B5893D] hover:bg-[#F7F1E3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5893D]"
        >
          <Printer className="h-3.5 w-3.5 text-[#8C6726]" aria-hidden="true" />
          <span>Print / Save PDF Report</span>
        </button>
      </div>

      {/* Executive Verdict + Score Ring */}
      <div className="grid grid-cols-1 items-center gap-8 border-b border-[#E6E0D4] pb-8 md:grid-cols-[1fr_220px]">
        <div className="space-y-3">
          <div className="text-xs font-medium tracking-wide text-[#5C615D]">
            Executive Verdict
          </div>
          <p className="font-serif text-xl leading-relaxed text-[#1F2421] sm:text-[23px]">
            {result.executive_verdict}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className={`font-semibold ${severityStyle.text}`}>
              {result.severity_tier}
            </span>
            <span aria-hidden="true" className="text-[#B8B1A4]">
              ·
            </span>
            <span className="text-[#5C615D]">{result.score_label}</span>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center md:border-l md:border-[#E6E0D4] md:pl-8">
          <div className="relative h-28 w-28">
            <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="#EFEAE0"
                strokeWidth="7"
              />
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke={
                  result.severity_tier === 'Optimal'
                    ? '#4A6B5D'
                    : result.severity_tier === 'Minor Imbalance'
                      ? '#B5893D'
                      : result.severity_tier === 'Moderate Conflict'
                        ? '#A66E38'
                        : '#9A4A3A'
                }
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-serif text-4xl font-semibold leading-none text-[#1F2421] tabular-nums">
                {result.vaastu_alignment_score}
              </span>
              <span className="mt-1 text-[10px] tracking-wide text-[#787D79]">
                out of 100
              </span>
            </div>
          </div>
          <span className="mt-2 text-[11px] text-[#5C615D]">Alignment Index</span>
        </div>
      </div>

      {/* Floor Plan Observations (when image analysis ran) */}
      {result.floor_plan_observations && (
        <section className="space-y-4 border-b border-[#E6E0D4] pb-8">
          <h3 className="font-serif text-2xl font-medium text-[#1F2421]">
            Floor-Plan &amp; Visual Zone Inspection
          </h3>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="bg-[#FAF8F4] p-5">
              <div className="text-xs font-medium text-[#5C615D]">
                Brahmasthan (Central Core)
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#1F2421]">
                {result.floor_plan_observations.brahmasthan_status}
              </p>
            </div>
            <div className="bg-[#FAF8F4] p-5">
              <div className="text-xs font-medium text-[#5C615D]">
                Daylight &amp; Cross-Ventilation
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#1F2421]">
                {result.floor_plan_observations.light_and_airflow}
              </p>
            </div>
          </div>
          {result.floor_plan_observations.zone_highlights.length > 0 && (
            <div className="divide-y divide-[#E6E0D4] border-t border-b border-[#E6E0D4]">
              {result.floor_plan_observations.zone_highlights.map((hl, i) => (
                <div
                  key={`${hl.zone}-${i}`}
                  className="grid grid-cols-1 gap-2 py-3.5 sm:grid-cols-[160px_100px_1fr] sm:items-baseline"
                >
                  <span className="text-sm font-medium text-[#1F2421]">{hl.zone}</span>
                  <span
                    className={`text-xs font-medium ${
                      hl.status === 'Aligned'
                        ? 'text-[#4A6B5D]'
                        : hl.status === 'Conflict'
                          ? 'text-[#9A4A3A]'
                          : 'text-[#8C6726]'
                    }`}
                  >
                    {hl.status}
                  </span>
                  <span className="text-sm leading-relaxed text-[#5C615D]">{hl.note}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3-Lens Framework: Lens 1 (Shastra) & Lens 2 (Modern Science) */}
      <section className="grid grid-cols-1 gap-8 border-b border-[#E6E0D4] pb-8 md:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#8C6726]">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>01. Classical Shastra Authority</span>
          </div>
          <p className="text-sm leading-[1.75] text-[#1F2421]">{result.shastra_basis}</p>
          {result.classical_texts && result.classical_texts.length > 0 && (
            <div className="pt-1 text-xs text-[#787D79]">
              References: {result.classical_texts.join(' · ')}
            </div>
          )}
        </div>

        <div className="space-y-3 md:border-l md:border-[#E6E0D4] md:pl-8">
          <div className="flex items-center gap-2 text-xs font-medium text-[#4A6B5D]">
            <Sun className="h-4 w-4" aria-hidden="true" />
            <span>02. Modern Environmental Science ({context.hemisphere})</span>
          </div>
          <p className="text-sm leading-[1.75] text-[#1F2421]">{result.modern_science_lens}</p>
        </div>
      </section>

      {/* Expert Debate Comparison (when enabled) */}
      {result.expert_debate && (
        <section className="space-y-4 border-b border-[#E6E0D4] pb-8">
          <div className="flex items-center gap-2 text-xs font-medium text-[#5C615D]">
            <Scale className="h-4 w-4 text-[#B5893D]" aria-hidden="true" />
            <span>Expert Debate: Classical Purism vs. Modern Adaptation</span>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="bg-[#FAF8F4] p-5">
              <div className="font-serif text-lg font-medium text-[#1F2421]">
                Strict Traditional Shastra
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#5C615D]">
                {result.expert_debate.traditional_stance}
              </p>
            </div>
            <div className="bg-[#ECF2EE]/60 p-5">
              <div className="font-serif text-lg font-medium text-[#1F2421]">
                Modern Urban Adaptation
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#5C615D]">
                {result.expert_debate.modern_adaptation}
              </p>
            </div>
          </div>
          <div className="border-t border-[#E6E0D4] pt-4 text-sm leading-relaxed text-[#1F2421]">
            <span className="font-medium text-[#8C6726]">Grandmaster Synthesis: </span>
            {result.expert_debate.grandmaster_synthesis}
          </div>
        </section>
      )}

      {/* Pancha Bhoota Elemental Balance */}
      <section className="space-y-4 border-b border-[#E6E0D4] pb-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-serif text-2xl font-medium text-[#1F2421]">
            Pancha Bhoota Elemental Balance
          </h3>
          <span className="text-xs text-[#787D79]">Relative equilibrium index (0–100)</span>
        </div>
        <div className="space-y-3.5">
          {ELEMENT_META.map((el) => {
            const val = result.elemental_balance[el.key];
            return (
              <div
                key={el.key}
                className="grid grid-cols-[120px_1fr_44px] items-center gap-4"
              >
                <div className="text-xs">
                  <span className="font-medium text-[#1F2421]">{el.label}</span>
                  <span className="ml-1.5 text-[#787D79]">{el.sanskrit}</span>
                </div>
                <div className="h-2 w-full overflow-hidden bg-[#EFEAE0]">
                  <div
                    className={`h-full ${el.barColor} transition-all duration-700 ease-out`}
                    style={{ width: `${val}%` }}
                  />
                </div>
                <span className="text-right font-mono text-xs text-[#1F2421] tabular-nums">
                  {val}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Lens 3: Zero-Demolition Practical Action Plan */}
      <section className="space-y-5 border-b border-[#E6E0D4] pb-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#8C6726]">
              <Wrench className="h-4 w-4" aria-hidden="true" />
              <span>03. Zero-Demolition Remedy Matrix</span>
            </div>
            <h3 className="font-serif text-2xl font-medium text-[#1F2421]">
              Prioritized Action Plan
            </h3>
          </div>
          <span className="font-mono text-xs text-[#5C615D] tabular-nums">
            {completedCount}/{result.action_plan.length} completed
          </span>
        </div>

        <div className="space-y-6">
          {groupedActions.map((group) => (
            <div key={group.priority} className="space-y-3">
              <div className="text-xs font-semibold tracking-wide text-[#5C615D]">
                {group.priority}
              </div>
              <div className="divide-y divide-[#ECE7DC] border-t border-b border-[#ECE7DC]">
                {group.items.map(({ item, idx }) => {
                  const key = `${record.id}:${idx}`;
                  const checked = Boolean(checkedActions[key]);
                  return (
                    <div
                      key={key}
                      className="flex items-start gap-3.5 py-4 transition-colors"
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        aria-label={`Mark remedy complete: ${item.action}`}
                        onClick={() => onToggleAction(key)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-xs border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5893D] ${
                          checked
                            ? 'border-[#4A6B5D] bg-[#4A6B5D] text-white'
                            : 'border-[#C8C0B2] bg-[#FAF8F4] hover:border-[#B5893D]'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </button>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p
                          className={`text-sm font-medium leading-relaxed ${
                            checked ? 'text-[#787D79] line-through' : 'text-[#1F2421]'
                          }`}
                        >
                          {item.action}
                        </p>
                        <p className="text-xs leading-relaxed text-[#5C615D]">
                          {item.why_it_works}
                          {item.estimated_effort ? ` · Effort: ${item.estimated_effort}` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Myth vs. Reality */}
      <section className="grid grid-cols-1 gap-6 bg-[#FAF8F4] p-6 md:grid-cols-2">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-[#9A4A3A]">Common Fear-Based Myth</div>
          <p className="font-serif text-lg italic leading-relaxed text-[#1F2421]">
            &ldquo;{result.myths_vs_reality.myth}&rdquo;
          </p>
        </div>
        <div className="space-y-1.5 md:border-l md:border-[#E6E0D4] md:pl-6">
          <div className="text-xs font-medium text-[#4A6B5D]">Grounded Reality</div>
          <p className="text-sm leading-relaxed text-[#1F2421]">
            {result.myths_vs_reality.reality}
          </p>
        </div>
      </section>

      {/* Follow-up Clarifying Questions */}
      <section className="no-print space-y-3 pt-1">
        <div className="text-xs font-medium text-[#5C615D]">
          Refine this consultation further
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {result.follow_up_questions.map((fq, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onFollowUpClick(fq)}
              className="group flex items-start justify-between gap-3 border border-[#E6E0D4] bg-[#FAF8F4] p-4 text-left text-xs leading-relaxed text-[#1F2421] transition-colors hover:border-[#B5893D] hover:bg-[#F7F1E3]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5893D]"
            >
              <span>{fq}</span>
              <ArrowRight
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8C6726] transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </section>
    </article>
  );
}
