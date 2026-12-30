import { useRef, useState } from 'react';
import {
  AlertCircle,
  Compass,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import type { PropertyContext } from '../lib/types';
import { VAASTU_16_ZONES } from '../lib/vaastuZones';
import {
  cardinalToHeading,
  getHemisphereSolarSummary,
  getZoneByHeading,
  normalizeHeading,
} from '../lib/vaastuMath';
import {
  BUY_CREDITS_LABEL,
  RAZORPAY_PAYMENT_URL,
  isCreditOrAuthErrorStatus,
} from '../lib/credits';

const SAMPLE_PLAN_URL = '/src/assets/images/sample_floorplan_villa_1798349852947.jpg';

interface CompassInspectorProps {
  context: PropertyContext;
  northDegree: number;
  onNorthDegreeChange: (deg: number) => void;
  uploadedImageDataUrl: string | null;
  uploadedImageMime: string;
  onImageSelected: (dataUrl: string | null, mimeType: string) => void;
  isLoading: boolean;
  error: string | null;
  errorStatus: number | null;
  onInspectSubmit: (question: string) => void;
}

const ELEMENT_FILL: Record<string, string> = {
  Water: '#E7EFEA',
  Air: '#EEF2EC',
  Fire: '#F8EFE3',
  Earth: '#F1EBE1',
  Space: '#ECEEF0',
};

export function CompassInspector({
  context,
  northDegree,
  onNorthDegreeChange,
  uploadedImageDataUrl,
  uploadedImageMime,
  onImageSelected,
  isLoading,
  error,
  errorStatus,
  onInspectSubmit,
}: CompassInspectorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedZoneCode, setSelectedZoneCode] = useState<string>('NE');
  const [overlayOpacity, setOverlayOpacity] = useState<number>(68);
  const [overlayScale, setOverlayScale] = useState<number>(88);
  const [showOverlay, setShowOverlay] = useState<boolean>(true);
  const [inspectorQuestion, setInspectorQuestion] = useState<string>(
    'Inspect this floor plan against the North heading, evaluate the Brahmasthan openness, and prioritize zero-demolition remedies for harmony and focus.'
  );
  const [uploadError, setUploadError] = useState<string | null>(null);

  const selectedZone =
    VAASTU_16_ZONES.find((z) => z.code === selectedZoneCode) || getZoneByHeading(northDegree);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadError('Please upload a JPG, PNG, or WebP floor-plan image or room photo.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setUploadError('Image exceeds the 6 MB upload limit. Please use a compressed screenshot.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImageSelected(reader.result, file.type);
      }
    };
    reader.onerror = () => setUploadError('Unable to read the selected file.');
    reader.readAsDataURL(file);
  };

  const handleLoadSamplePlan = async () => {
    setUploadError(null);
    try {
      const resp = await fetch(SAMPLE_PLAN_URL);
      const blob = await resp.blob();
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onImageSelected(reader.result, blob.type || 'image/jpeg');
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      setUploadError('Unable to load the sample villa floor plan.');
    }
  };

  const renderMandalaWheel = (interactive: boolean, isOverlay = false) => {
    const cx = 200;
    const cy = 200;
    const rOuter = 178;
    const rInner = 46;
    const rLabel = 148;

    return (
      <svg
        viewBox="0 0 400 400"
        className="h-full w-full select-none"
        style={{
          transform: `rotate(${-normalizeHeading(northDegree)}deg)`,
          transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        role={interactive ? 'group' : undefined}
        aria-label={interactive ? 'Interactive 16-zone MahaVaastu Compass' : undefined}
      >
        <circle
          cx={cx}
          cy={cy}
          r={rOuter + 6}
          fill={isOverlay ? 'rgba(250, 248, 244, 0.14)' : '#FAF8F4'}
          stroke="#B5893D"
          strokeWidth="1.2"
        />

        {VAASTU_16_ZONES.map((zone, idx) => {
          const startAngle = ((idx * 22.5 - 11.25 - 90) * Math.PI) / 180;
          const endAngle = ((idx * 22.5 + 11.25 - 90) * Math.PI) / 180;
          const midAngle = ((idx * 22.5 - 90) * Math.PI) / 180;

          const x1 = cx + rInner * Math.cos(startAngle);
          const y1 = cy + rInner * Math.sin(startAngle);
          const x2 = cx + rOuter * Math.cos(startAngle);
          const y2 = cy + rOuter * Math.sin(startAngle);
          const x3 = cx + rOuter * Math.cos(endAngle);
          const y3 = cy + rOuter * Math.sin(endAngle);
          const x4 = cx + rInner * Math.cos(endAngle);
          const y4 = cy + rInner * Math.sin(endAngle);

          const pathD = [
            `M ${x1} ${y1}`,
            `L ${x2} ${y2}`,
            `A ${rOuter} ${rOuter} 0 0 1 ${x3} ${y3}`,
            `L ${x4} ${y4}`,
            `A ${rInner} ${rInner} 0 0 0 ${x1} ${y1}`,
            'Z',
          ].join(' ');

          const lx = cx + rLabel * Math.cos(midAngle);
          const ly = cy + rLabel * Math.sin(midAngle);
          const isSelected = selectedZone.code === zone.code;
          const isCardinal = idx % 4 === 0;

          return (
            <g
              key={zone.code}
              onClick={interactive ? () => setSelectedZoneCode(zone.code) : undefined}
              className={interactive ? 'cursor-pointer' : ''}
              role={interactive ? 'button' : undefined}
              tabIndex={interactive ? 0 : undefined}
              aria-label={interactive ? `Inspect ${zone.fullName} (${zone.sanskritName})` : undefined}
              onKeyDown={
                interactive
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedZoneCode(zone.code);
                      }
                    }
                  : undefined
              }
            >
              <path
                d={pathD}
                fill={
                  isSelected
                    ? isOverlay
                      ? 'rgba(181, 137, 61, 0.36)'
                      : '#F2E5C7'
                    : isOverlay
                      ? 'rgba(250, 248, 244, 0.16)'
                      : ELEMENT_FILL[zone.element]
                }
                stroke={isSelected ? '#8C6726' : isOverlay ? '#B5893D' : '#D8D1C4'}
                strokeWidth={isSelected ? 1.8 : isOverlay ? 0.9 : 0.8}
                className="transition-colors duration-150 hover:fill-[#EFE2C1]"
              />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${normalizeHeading(northDegree)} ${lx} ${ly})`}
                className={`pointer-events-none font-sans ${
                  isCardinal ? 'text-[12px] font-bold' : 'text-[10px] font-medium'
                }`}
                fill={isSelected ? '#1F2421' : zone.code === 'N' ? '#8C6726' : '#3C423E'}
              >
                {zone.code}
              </text>
            </g>
          );
        })}

        {/* Central Brahmasthan core */}
        <circle
          cx={cx}
          cy={cy}
          r={rInner}
          fill={isOverlay ? 'rgba(250, 248, 244, 0.45)' : '#FFFFFF'}
          stroke="#B5893D"
          strokeWidth="1.2"
        />
        <rect
          x={cx - 16}
          y={cy - 16}
          width="32"
          height="32"
          fill="none"
          stroke="#B5893D"
          strokeWidth="0.9"
        />
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          transform={`rotate(${normalizeHeading(northDegree)} ${cx} ${cy})`}
          className="pointer-events-none font-serif text-[9px] font-semibold tracking-wider"
          fill="#1F2421"
        >
          CENTER
        </text>

        {/* True North marker triangle */}
        <polygon points="200,8 193,20 207,20" fill="#9A4A3A" />
      </svg>
    );
  };

  return (
    <div className="space-y-10">
      <div className="border-b border-[#E6E0D4] pb-6">
        <h1 className="font-serif text-3xl font-medium text-[#1F2421] sm:text-4xl">
          Interactive 16-Zone Compass &amp; Floor-Plan Inspector
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5C615D]">
          Rotate true North to match your site or apartment compass, click any MahaVaastu sector to
          inspect its classical and {context.hemisphere} Hemisphere science profile, or upload a
          floor plan for overlaid visual inspection.
        </p>
      </div>

      {/* Main Two-Column Stage */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Left Stage: Floor Plan Overlay OR Interactive 16-Zone Wheel */}
        <div className="space-y-5 border border-[#E6E0D4] bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#1F2421]">
              <Compass className="h-4 w-4 text-[#B5893D]" aria-hidden="true" />
              <span className="font-mono tabular-nums">
                North Offset: {Math.round(normalizeHeading(northDegree))}°
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLoadSamplePlan}
                className="rounded-sm border border-[#DCD5C8] bg-[#FAF8F4] px-3 py-1.5 text-xs font-medium text-[#1F2421] transition-colors hover:border-[#B5893D]"
              >
                Load Sample Villa Plan
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-sm bg-[#1F2421] px-3 py-1.5 text-xs font-medium text-[#FAF8F4] transition-colors hover:bg-[#313834]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload Floor Plan</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={handleFileChange}
              />
            </div>
          </div>

          {uploadError && (
            <div
              role="alert"
              className="flex items-center gap-2 border border-[#E2C4BD] bg-[#F8ECE9] px-4 py-2.5 text-xs text-[#6B2F23]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* Stage Canvas */}
          <div className="relative mx-auto aspect-square w-full max-w-[520px] overflow-hidden border border-[#E6E0D4] bg-[#FAF8F4]">
            {uploadedImageDataUrl ? (
              <>
                <img
                  src={uploadedImageDataUrl}
                  alt="Uploaded architectural floor plan"
                  className="h-full w-full object-contain"
                />
                {showOverlay && (
                  <div
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    style={{ opacity: overlayOpacity / 100 }}
                  >
                    <div
                      style={{
                        width: `${overlayScale}%`,
                        height: `${overlayScale}%`,
                      }}
                    >
                      {renderMandalaWheel(false, true)}
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onImageSelected(null, 'image/jpeg')}
                  aria-label="Remove uploaded floor plan"
                  className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-sm border border-[#DCD5C8] bg-[#FAF8F4]/95 px-2.5 py-1.5 text-[11px] font-medium text-[#1F2421] shadow-xs hover:bg-white"
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#9A4A3A]" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center p-4 sm:p-6">
                {renderMandalaWheel(true, false)}
              </div>
            )}
          </div>

          {/* Rotation & Overlay Controls */}
          <div className="space-y-4 border-t border-[#EFEAE0] pt-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="north-degree-slider" className="font-medium text-[#1F2421]">
                  Align True North Bearing
                </label>
                <span className="font-mono text-[#5C615D] tabular-nums">
                  {Math.round(normalizeHeading(northDegree))}°
                </span>
              </div>
              <input
                id="north-degree-slider"
                type="range"
                min={0}
                max={359}
                value={Math.round(normalizeHeading(northDegree))}
                onChange={(e) => onNorthDegreeChange(Number(e.target.value))}
                className="vaastu-slider"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      onNorthDegreeChange(cardinalToHeading(code));
                      setSelectedZoneCode(code);
                    }}
                    className={`rounded-sm border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      selectedZone.code === code
                        ? 'border-[#B5893D] bg-[#F7F1E3] text-[#1F2421]'
                        : 'border-[#E6E0D4] bg-[#FAF8F4] text-[#5C615D] hover:text-[#1F2421]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            {uploadedImageDataUrl && (
              <div className="grid grid-cols-1 gap-4 border-t border-[#EFEAE0] pt-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-[#5C615D]">
                    <label htmlFor="overlay-opacity">Mandala Opacity</label>
                    <span className="font-mono tabular-nums">{overlayOpacity}%</span>
                  </div>
                  <input
                    id="overlay-opacity"
                    type="range"
                    min={15}
                    max={95}
                    value={overlayOpacity}
                    onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                    className="vaastu-slider"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-[#5C615D]">
                    <label htmlFor="overlay-scale">Mandala Scale</label>
                    <span className="font-mono tabular-nums">{overlayScale}%</span>
                  </div>
                  <input
                    id="overlay-scale"
                    type="range"
                    min={50}
                    max={110}
                    value={overlayScale}
                    onChange={(e) => setOverlayScale(Number(e.target.value))}
                    className="vaastu-slider"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowOverlay((v) => !v)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-sm border border-[#DCD5C8] bg-[#FAF8F4] px-3 py-1.5 text-xs font-medium text-[#1F2421] hover:border-[#B5893D]"
                >
                  {showOverlay ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hide Grid</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Show Grid</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Selected Zone Details + Multimodal Floor-Plan Submission */}
        <div className="space-y-6">
          <div className="space-y-5 border border-[#E6E0D4] bg-white p-6">
            <div className="border-b border-[#EFEAE0] pb-4">
              <div className="text-xs font-medium text-[#8C6726]">
                {selectedZone.element} Element · {selectedZone.deity}
              </div>
              <h2 className="mt-1 font-serif text-3xl font-medium text-[#1F2421]">
                {selectedZone.code} — {selectedZone.fullName}
              </h2>
              <div className="mt-0.5 text-xs text-[#787D79]">
                {selectedZone.sanskritName} · Center {selectedZone.centerDegree}°
              </div>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <div className="text-xs font-medium text-[#5C615D]">Primary Attribute</div>
                <p className="mt-1 leading-relaxed text-[#1F2421]">{selectedZone.attributes}</p>
              </div>

              <div>
                <div className="text-xs font-medium text-[#8C6726]">Classical Shastra Basis</div>
                <p className="mt-1 text-xs leading-relaxed text-[#5C615D]">
                  {selectedZone.shastraNote}
                </p>
              </div>

              <div>
                <div className="text-xs font-medium text-[#4A6B5D]">
                  Environmental Science ({context.hemisphere} Hemisphere)
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#5C615D]">
                  {getHemisphereSolarSummary(context.hemisphere, selectedZone.centerDegree)}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-[#EFEAE0] pt-4 sm:grid-cols-2">
                <div>
                  <div className="text-xs font-medium text-[#4A6B5D]">Ideal Functions</div>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#5C615D]">
                    {selectedZone.idealUses.map((u) => (
                      <li key={u}>— {u}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-xs font-medium text-[#9A4A3A]">Minimize / Avoid</div>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#5C615D]">
                    {selectedZone.avoidUses.map((u) => (
                      <li key={u}>— {u}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="border-t border-[#EFEAE0] pt-4 text-xs text-[#5C615D]">
                <span className="font-medium text-[#1F2421]">Recommended Materials: </span>
                {selectedZone.remedyMaterials.join(' · ')}
              </div>
              <div className="text-xs text-[#5C615D]">
                <span className="font-medium text-[#1F2421]">Harmonious Palette: </span>
                {selectedZone.colorPalette.join(' · ')}
              </div>
            </div>
          </div>

          {/* Submit Floor Plan Inspection */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onInspectSubmit(inspectorQuestion);
            }}
            className="space-y-4 border border-[#E6E0D4] bg-white p-6"
          >
            <div>
              <h3 className="font-serif text-xl font-medium text-[#1F2421]">
                Run Multimodal Spatial Audit
              </h3>
              <p className="mt-1 text-xs text-[#5C615D]">
                {uploadedImageDataUrl
                  ? `Image attached (${uploadedImageMime}) · True North aligned at ${Math.round(normalizeHeading(northDegree))}°.`
                  : 'Upload a floor plan above or load the sample villa plan for visual Brahmasthan and zone mapping.'}
              </p>
            </div>

            <label htmlFor="inspector-question" className="sr-only">
              Inspection question
            </label>
            <textarea
              id="inspector-question"
              rows={3}
              value={inspectorQuestion}
              onChange={(e) => setInspectorQuestion(e.target.value)}
              className="w-full rounded-sm border border-[#DCD5C8] bg-[#FAF8F4] p-3 text-xs leading-relaxed text-[#1F2421] focus:border-[#B5893D] focus:bg-white focus:outline-none"
            />

            {error && (
              <div
                role="alert"
                className="flex flex-col gap-2.5 border border-[#E2C4BD] bg-[#F8ECE9] px-3.5 py-3 text-xs text-[#6B2F23]"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
                {isCreditOrAuthErrorStatus(errorStatus) && (
                  <a
                    href={RAZORPAY_PAYMENT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-fit items-center gap-1.5 rounded-sm border border-[#B5893D] bg-[#F7F1E3] px-3 py-1.5 font-medium text-[#1F2421] transition-colors hover:bg-[#EFE2C1]"
                  >
                    <span>{BUY_CREDITS_LABEL}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#8C6726]" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}

            <a
              href={RAZORPAY_PAYMENT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-sm border border-[#B5893D] bg-[#F7F1E3] px-4 py-2 text-xs font-medium text-[#1F2421] transition-colors hover:bg-[#EFE2C1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5893D]"
            >
              <span>{BUY_CREDITS_LABEL}</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#8C6726]" aria-hidden="true" />
            </a>

            <button
              type="submit"
              disabled={isLoading || inspectorQuestion.trim().length < 4}
              className="inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[#1F2421] px-5 py-2.5 text-xs font-medium tracking-wide text-[#FAF8F4] transition-colors hover:bg-[#313834] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Inspecting Plan...</span>
                </>
              ) : (
                <span>
                  {uploadedImageDataUrl ? 'Inspect Floor Plan & Zones' : 'Analyze Compass Direction'}
                </span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
