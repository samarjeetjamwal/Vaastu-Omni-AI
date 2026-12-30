import {
  AlertCircle,
  ArrowRight,
  ExternalLink,
  History,
  Loader2,
  RotateCcw,
  Scale,
} from 'lucide-react';
import type { ConsultationRecord, PropertyContext, ScenarioChip } from '../lib/types';
import { SCENARIO_CHIPS } from '../lib/vaastuZones';
import { getZoneByHeading, normalizeHeading } from '../lib/vaastuMath';
import {
  BUY_CREDITS_LABEL,
  RAZORPAY_PAYMENT_URL,
  isCreditOrAuthErrorStatus,
} from '../lib/credits';
import { ConsultationDossier } from './ConsultationDossier';

const HERO_IMAGE = '/src/assets/images/hero_courtyard_sanctuary_1798349852110.jpg';

interface AskWorkspaceProps {
  question: string;
  onQuestionChange: (val: string) => void;
  context: PropertyContext;
  northDegree: number;
  onNorthDegreeChange: (deg: number) => void;
  expertDebateMode: boolean;
  onToggleDebateMode: () => void;
  isLoading: boolean;
  error: string | null;
  errorStatus: number | null;
  apiConfigured: boolean | null;
  userEmail: string;
  onUserEmailChange: (val: string) => void;
  accessCode: string;
  onAccessCodeChange: (val: string) => void;
  creditsRemaining: number | null;
  adminBypassActive: boolean;
  activeRecord: ConsultationRecord | null;
  history: ConsultationRecord[];
  checkedActions: Record<string, boolean>;
  onToggleAction: (key: string) => void;
  onSubmit: (overrideQuestion?: string) => void;
  onPreviewSample: () => void;
  onSelectScenario: (chip: ScenarioChip) => void;
  onSelectHistory: (record: ConsultationRecord) => void;
  onOpenReport: () => void;
}

export function AskWorkspace({
  question,
  onQuestionChange,
  northDegree,
  onNorthDegreeChange,
  expertDebateMode,
  onToggleDebateMode,
  isLoading,
  error,
  errorStatus,
  apiConfigured,
  userEmail,
  onUserEmailChange,
  accessCode,
  onAccessCodeChange,
  creditsRemaining,
  adminBypassActive,
  activeRecord,
  history,
  checkedActions,
  onToggleAction,
  onSubmit,
  onPreviewSample,
  onSelectScenario,
  onSelectHistory,
  onOpenReport,
}: AskWorkspaceProps) {
  const activeZone = getZoneByHeading(northDegree);

  return (
    <div className="space-y-8">
      {/* Editorial Split Hero */}
      <section className="grid grid-cols-1 items-stretch gap-8 border-b border-[#E6E0D4] pb-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="flex flex-col justify-center space-y-4">
          <div className="text-xs font-medium tracking-wide text-[#8C6726]">
            Classical Shastra · Environmental Science · Zero-Demolition Remedies
          </div>
          <h1
            className="font-serif text-4xl font-medium leading-[1.1] tracking-tight text-[#1F2421] sm:text-5xl lg:text-[50px]"
            style={{ textWrap: 'balance' }}
          >
            Spatial Intelligence for Calm, Enduring Architecture
          </h1>
          <p className="max-w-xl text-sm leading-[1.68] text-[#5C615D] sm:text-[15px]">
            Resolve complex apartment layouts, directional conflicts, commercial entrances, and
            hemisphere solar alignment through authentic Vaastu treatises translated into practical
            building science.
          </p>
          <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-[#5C615D]">
            <span>16 MahaVaastu Zones</span>
            <span aria-hidden="true">·</span>
            <span>Hemisphere-Aware Solar Physics</span>
            <span aria-hidden="true">·</span>
            <span>Client-Grade PDF Dossier</span>
          </div>
        </div>

        <div className="relative overflow-hidden bg-[#ECE7DC]">
          <img
            src={HERO_IMAGE}
            alt="Minimalist limestone courtyard sanctuary with morning light and antique brass doorway"
            referrerPolicy="no-referrer"
            className="h-56 w-full object-cover sm:h-64 lg:h-full lg:max-h-[290px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#1F2421]/60 to-transparent"
          />
          <div className="absolute bottom-3 left-4 text-[11px] font-medium tracking-wide text-[#FAF8F4]/95">
            Brahmasthan courtyard proportion · Morning eastern azimuth
          </div>
        </div>
      </section>

      {/* Offline / Demo Preview Banner when backend key is unavailable */}
      {apiConfigured === false && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-4 border border-[#DFC99B] bg-[#F7F1E3] px-5 py-3.5 text-xs text-[#4C3914]"
        >
          <span>
            <strong className="font-semibold">Demo / Offline Preview Mode:</strong>{' '}
            Live <code>/api/vaastu</code> credentials are not configured in this environment. You
            can still explore structured sample dossiers, the 16-zone compass overlay, and PDF
            report export.
          </span>
          <button
            type="button"
            onClick={onPreviewSample}
            className="whitespace-nowrap shrink-0 rounded-sm border border-[#B5893D] bg-white px-3.5 py-1.5 font-medium text-[#1F2421] transition-colors hover:bg-[#FAF8F4]"
          >
            Load Sample Consultation
          </button>
        </div>
      )}

      {/* Ask the Grandmaster Composer */}
      <section aria-label="Ask the Grandmaster" className="space-y-6">
        <div className="border border-[#E6E0D4] bg-white p-6 sm:p-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#1F2421] sm:text-3xl">
                Ask the Grandmaster
              </h2>
              <p className="mt-1 text-xs text-[#5C615D]">
                Describe your floor geometry, facing direction, room conflicts, and occupants.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={expertDebateMode}
              onClick={onToggleDebateMode}
              className={`inline-flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5893D] ${
                expertDebateMode
                  ? 'border-[#B5893D] bg-[#F7F1E3] text-[#1F2421]'
                  : 'border-[#DCD5C8] bg-[#FAF8F4] text-[#5C615D] hover:text-[#1F2421]'
              }`}
            >
              <Scale className="h-3.5 w-3.5 text-[#8C6726]" aria-hidden="true" />
              <span>Expert Debate Mode: {expertDebateMode ? 'On' : 'Off'}</span>
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
            className="space-y-5"
          >
            <div>
              <label htmlFor="vaastu-question" className="sr-only">
                Describe your spatial or Vaastu dilemma
              </label>
              <textarea
                id="vaastu-question"
                rows={4}
                value={question}
                onChange={(e) => onQuestionChange(e.target.value)}
                placeholder="Example: L-shaped apartment facing South-West with a North-East toilet and two people working from home—how do I prioritize fixes without demolition?"
                className="w-full resize-y rounded-sm border border-[#DCD5C8] bg-[#FAF8F4] p-4 text-sm leading-relaxed text-[#1F2421] placeholder:text-[#8E938F] transition-colors focus:border-[#B5893D] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Access Credentials & Credit Purchase Row above Analyze Space */}
            <div className="flex flex-col gap-4 border-t border-[#EFEAE0] pt-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-[#5C615D]">
                    Email (optional locally · required for credit passes)
                  </span>
                  <input
                    type="email"
                    autoComplete="email"
                    value={userEmail}
                    onChange={(e) => onUserEmailChange(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-sm border border-[#DCD5C8] bg-[#FAF8F4] px-3 py-1.5 text-xs text-[#1F2421] placeholder:text-[#8E938F] focus:border-[#B5893D] focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-[#5C615D]">
                    Access Code
                  </span>
                  <input
                    type="password"
                    autoComplete="off"
                    value={accessCode}
                    onChange={(e) => onAccessCodeChange(e.target.value)}
                    placeholder="Enter purchased pass code"
                    className="w-full rounded-sm border border-[#DCD5C8] bg-[#FAF8F4] px-3 py-1.5 text-xs text-[#1F2421] placeholder:text-[#8E938F] focus:border-[#B5893D] focus:bg-white focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#5C615D]">
                  <a
                    href={RAZORPAY_PAYMENT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[#B5893D] bg-[#F7F1E3] px-3.5 py-2 text-xs font-medium text-[#1F2421] whitespace-nowrap shrink-0 transition-colors hover:bg-[#EFE2C1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5893D]"
                  >
                    <span>{BUY_CREDITS_LABEL}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#8C6726]" aria-hidden="true" />
                  </a>
                  {adminBypassActive && (
                    <span className="font-medium text-[#4A6B5D]">Admin bypass active</span>
                  )}
                  {!adminBypassActive && creditsRemaining !== null && (
                    <span className="font-mono text-[#5C615D] tabular-nums">
                      {creditsRemaining} {creditsRemaining === 1 ? 'credit' : 'credits'} remaining
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[#5C615D]">
                  <label htmlFor="quick-heading" className="font-medium text-[#1F2421]">
                    Entrance / Facing Heading:
                  </label>
                  <input
                    id="quick-heading"
                    type="number"
                    min={0}
                    max={359}
                    value={Math.round(normalizeHeading(northDegree))}
                    onChange={(e) => onNorthDegreeChange(Number(e.target.value) || 0)}
                    className="w-20 rounded-sm border border-[#DCD5C8] bg-[#FAF8F4] px-2.5 py-1.5 font-mono text-xs text-[#1F2421] tabular-nums focus:border-[#B5893D] focus:outline-none"
                  />
                  <span className="text-[#5C615D]">
                    ° · <span className="font-medium text-[#1F2421]">{activeZone.code}</span> (
                    {activeZone.sanskritName})
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                {question.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => onQuestionChange('')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-[#5C615D] transition-colors hover:text-[#1F2421]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isLoading || question.trim().length < 4}
                  className="inline-flex items-center gap-2 rounded-sm bg-[#1F2421] px-6 py-2.5 text-xs font-medium tracking-wide text-[#FAF8F4] whitespace-nowrap shrink-0 transition-colors hover:bg-[#313834] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5893D]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Analyzing Space...</span>
                    </>
                  ) : (
                    <>
                      <span>Analyze Space</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

          {/* Quick-start Scenario Buttons */}
          <div className="mt-6 border-t border-[#EFEAE0] pt-5">
            <div className="mb-2.5 text-[11px] font-medium tracking-wide text-[#787D79]">
              Quick-start scenarios
            </div>
            <div className="flex flex-wrap gap-2">
              {SCENARIO_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => onSelectScenario(chip)}
                  className="rounded-sm border border-[#E6E0D4] bg-[#FAF8F4] px-3 py-1.5 text-left text-xs text-[#1F2421] transition-colors hover:border-[#B5893D] hover:bg-[#F7F1E3]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5893D]"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Error state (401/403 displays Buy Credits ₹399 for 4 Queries Razorpay link) */}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 border border-[#E2C4BD] bg-[#F8ECE9] px-5 py-4 text-xs text-[#6B2F23]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isCreditOrAuthErrorStatus(errorStatus) && (
                <a
                  href={RAZORPAY_PAYMENT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-sm border border-[#B5893D] bg-[#F7F1E3] px-3.5 py-1.5 font-medium text-[#1F2421] transition-colors hover:bg-[#EFE2C1]"
                >
                  <span>{BUY_CREDITS_LABEL}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#8C6726]" aria-hidden="true" />
                </a>
              )}
              {!isCreditOrAuthErrorStatus(errorStatus) && (
                <button
                  type="button"
                  onClick={onPreviewSample}
                  className="whitespace-nowrap shrink-0 rounded-sm border border-[#9A4A3A]/50 bg-white px-3.5 py-1.5 font-medium text-[#1F2421] hover:bg-[#FAF8F4]"
                >
                  View Offline Preview Sample
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Active Consultation Dossier */}
      {activeRecord && (
        <ConsultationDossier
          record={activeRecord}
          checkedActions={checkedActions}
          onToggleAction={onToggleAction}
          onFollowUpClick={(fq) => {
            onQuestionChange(fq);
            onSubmit(fq);
          }}
          onOpenReport={onOpenReport}
        />
      )}

      {/* Recent Consultations History */}
      {history.length > 0 && (
        <section aria-label="Recent Consultations" className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#5C615D]">
            <History className="h-3.5 w-3.5 text-[#B5893D]" aria-hidden="true" />
            <span>Saved Consultation Archive ({history.length})</span>
          </div>
          <div className="divide-y divide-[#E6E0D4] border-t border-b border-[#E6E0D4] bg-white">
            {history.slice(0, 6).map((item) => {
              const isSelected = activeRecord?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectHistory(item)}
                  className={`flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#FAF8F4] ${
                    isSelected ? 'bg-[#F7F1E3]/60' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-[#1F2421]">
                      {item.question}
                    </div>
                    <div className="mt-0.5 text-xs text-[#787D79]">
                      {item.context.propertyType} · {item.context.hemisphere} Hemisphere ·{' '}
                      {item.result.severity_tier}
                      {item.isPreviewSample ? ' · Preview Sample' : ''}
                    </div>
                  </div>
                  <div className="font-mono text-sm font-medium text-[#1F2421] tabular-nums">
                    {item.result.vaastu_alignment_score}/100
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
