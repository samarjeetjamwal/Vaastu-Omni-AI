import { ArrowLeft, Check, Printer } from 'lucide-react';
import type { ConsultationRecord } from '../lib/types';

interface ReportViewProps {
  record: ConsultationRecord | null;
  checkedActions: Record<string, boolean>;
  onToggleAction: (key: string) => void;
  onBackToWorkspace: () => void;
}

const ELEMENTS = [
  { key: 'earth', label: 'Earth (Prithvi)' },
  { key: 'water', label: 'Water (Jala)' },
  { key: 'fire', label: 'Fire (Agni)' },
  { key: 'air', label: 'Air (Vayu)' },
  { key: 'space', label: 'Space (Akasha)' },
] as const;

export function ReportView({
  record,
  checkedActions,
  onToggleAction,
  onBackToWorkspace,
}: ReportViewProps) {
  if (!record) {
    return (
      <div className="border border-[#E6E0D4] bg-white p-12 text-center">
        <h2 className="font-serif text-3xl font-medium text-[#1F2421]">
          No Consultation Ready Yet
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#5C615D]">
          Run a spatial analysis in Ask Grandmaster or inspect a floor plan in the 16-Zone Compass
          to generate a printable, client-grade consultation dossier.
        </p>
        <button
          type="button"
          onClick={onBackToWorkspace}
          className="mt-6 inline-flex items-center gap-2 rounded-sm bg-[#1F2421] px-5 py-2.5 text-xs font-medium text-[#FAF8F4] hover:bg-[#313834]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Return to Ask Grandmaster</span>
        </button>
      </div>
    );
  }

  const { result, context, northDegree, timestamp, question, isPreviewSample } = record;
  const formattedDate = new Date(timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Toolbar hidden on print */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 border border-[#E6E0D4] bg-[#F3EFE8] px-5 py-3.5">
        <button
          type="button"
          onClick={onBackToWorkspace}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#1F2421] hover:text-[#8C6726]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Workspace</span>
        </button>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-[#5C615D] sm:inline">
            Formatted for A4 / Letter white studio print
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-sm bg-[#1F2421] px-5 py-2 text-xs font-medium text-[#FAF8F4] hover:bg-[#313834]"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print / Save PDF Report</span>
          </button>
        </div>
      </div>

      {/* Architectural Dossier Sheet */}
      <article className="print-surface mx-auto max-w-[820px] border border-[#DCD5C8] bg-white p-8 shadow-xs sm:p-12">
        {/* Masthead */}
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-[#1F2421] pb-6">
          <div>
            <div className="font-serif text-2xl font-semibold tracking-[0.18em] text-[#1F2421]">
              VAASTU OMNI
            </div>
            <div className="mt-1 text-xs tracking-wide text-[#5C615D]">
              Spatial Architecture &amp; Environmental Harmony Dossier
            </div>
          </div>
          <div className="text-right text-xs text-[#5C615D]">
            <div>Prepared {formattedDate}</div>
            <div className="mt-0.5 font-mono tabular-nums">
              Ref: VO-{record.id.slice(0, 6).toUpperCase()}
            </div>
            {isPreviewSample && (
              <div className="mt-1 font-medium text-[#8C6726]">Offline Preview Sample</div>
            )}
          </div>
        </header>

        {/* Client Context Table */}
        <section className="print-break-inside-avoid grid grid-cols-2 gap-4 border-b border-[#E6E0D4] py-5 text-xs sm:grid-cols-4">
          <div>
            <div className="text-[#787D79]">Property Type</div>
            <div className="mt-0.5 font-medium text-[#1F2421]">{context.propertyType}</div>
          </div>
          <div>
            <div className="text-[#787D79]">Hemisphere</div>
            <div className="mt-0.5 font-medium text-[#1F2421]">{context.hemisphere}</div>
          </div>
          <div>
            <div className="text-[#787D79]">Primary Objective</div>
            <div className="mt-0.5 font-medium text-[#1F2421]">{context.primaryGoal}</div>
          </div>
          <div>
            <div className="text-[#787D79]">Heading / Constraints</div>
            <div className="mt-0.5 font-medium text-[#1F2421] tabular-nums">
              {Math.round(northDegree)}° · {context.constraintLevel.split(' ')[0]}
            </div>
          </div>
        </section>

        {/* Executive Summary */}
        <section className="print-break-inside-avoid grid grid-cols-1 gap-6 border-b border-[#E6E0D4] py-7 sm:grid-cols-[1fr_150px] sm:items-center">
          <div className="space-y-2.5">
            <h2 className="font-serif text-xl font-semibold text-[#1F2421]">
              01. Executive Summary
            </h2>
            <p className="text-xs italic text-[#787D79]">Inquiry: &ldquo;{question}&rdquo;</p>
            <p className="font-serif text-lg leading-relaxed text-[#1F2421]">
              {result.executive_verdict}
            </p>
          </div>
          <div className="border border-[#E6E0D4] bg-[#FAF8F4] p-4 text-center">
            <div className="font-serif text-4xl font-semibold text-[#1F2421] tabular-nums">
              {result.vaastu_alignment_score}
            </div>
            <div className="mt-1 text-[10px] tracking-wide text-[#5C615D]">
              Alignment Index / 100
            </div>
            <div className="mt-1.5 text-[11px] font-medium text-[#8C6726]">
              {result.severity_tier}
            </div>
          </div>
        </section>

        {/* Dual Analysis Lens */}
        <section className="print-break-inside-avoid grid grid-cols-1 gap-6 border-b border-[#E6E0D4] py-7 sm:grid-cols-2">
          <div className="space-y-2">
            <h3 className="font-serif text-lg font-semibold text-[#1F2421]">
              02. Classical Shastra Basis
            </h3>
            <p className="text-xs leading-[1.75] text-[#2B302C]">{result.shastra_basis}</p>
          </div>
          <div className="space-y-2 sm:border-l sm:border-[#E6E0D4] sm:pl-6">
            <h3 className="font-serif text-lg font-semibold text-[#1F2421]">
              03. Environmental Science Lens
            </h3>
            <p className="text-xs leading-[1.75] text-[#2B302C]">{result.modern_science_lens}</p>
          </div>
        </section>

        {/* Elemental Balance */}
        <section className="print-break-inside-avoid border-b border-[#E6E0D4] py-7">
          <h3 className="mb-4 font-serif text-lg font-semibold text-[#1F2421]">
            04. Pancha Bhoota Elemental Profile
          </h3>
          <div className="space-y-2.5">
            {ELEMENTS.map((el) => {
              const val = result.elemental_balance[el.key];
              return (
                <div key={el.key} className="grid grid-cols-[130px_1fr_36px] items-center gap-4">
                  <span className="text-xs text-[#1F2421]">{el.label}</span>
                  <div className="h-2 w-full bg-[#EFEAE0]">
                    <div className="h-full bg-[#B5893D]" style={{ width: `${val}%` }} />
                  </div>
                  <span className="text-right font-mono text-xs text-[#1F2421] tabular-nums">
                    {val}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Prioritized Remedy Checklist */}
        <section className="py-7">
          <h3 className="mb-4 font-serif text-lg font-semibold text-[#1F2421]">
            05. Prioritized Remedy &amp; Implementation Checklist
          </h3>
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#1F2421] text-[#5C615D]">
                <th className="w-8 py-2 font-medium">Done</th>
                <th className="w-36 py-2 font-medium">Horizon</th>
                <th className="py-2 font-medium">Recommended Action &amp; Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E0D4]">
              {result.action_plan.map((item, idx) => {
                const key = `${record.id}:${idx}`;
                const checked = Boolean(checkedActions[key]);
                return (
                  <tr key={key} className="print-break-inside-avoid align-top">
                    <td className="py-3 pr-2">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        aria-label={`Checklist item ${idx + 1}`}
                        onClick={() => onToggleAction(key)}
                        className={`flex h-4 w-4 items-center justify-center rounded-xs border ${
                          checked
                            ? 'border-[#1F2421] bg-[#1F2421] text-white'
                            : 'border-[#9B9588] bg-white'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" aria-hidden="true" />}
                      </button>
                    </td>
                    <td className="py-3 pr-3 font-medium text-[#5C615D]">{item.priority}</td>
                    <td className="py-3">
                      <div className={`font-medium text-[#1F2421] ${checked ? 'line-through' : ''}`}>
                        {item.action}
                      </div>
                      <div className="mt-1 leading-relaxed text-[#5C615D]">{item.why_it_works}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        {/* Myth vs. Reality Footer Note */}
        <section className="print-break-inside-avoid border-t border-[#E6E0D4] pt-5 text-xs leading-relaxed text-[#5C615D]">
          <strong className="text-[#1F2421]">Perspective Note — </strong>
          Common myth: &ldquo;{result.myths_vs_reality.myth}&rdquo; Reality:{' '}
          {result.myths_vs_reality.reality}
        </section>
      </article>
    </div>
  );
}
