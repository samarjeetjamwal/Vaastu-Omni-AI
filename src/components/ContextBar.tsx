import { Compass } from 'lucide-react';
import type {
  ConstraintLevel,
  Hemisphere,
  PrimaryGoal,
  PropertyContext,
  PropertyType,
} from '../lib/types';
import { getSolarArcLabel } from '../lib/vaastuMath';

interface ContextBarProps {
  context: PropertyContext;
  onChange: (next: PropertyContext) => void;
}

const PROPERTY_TYPES: PropertyType[] = [
  'Apartment',
  'Villa',
  'Commercial Office',
  'Retail',
  'Industrial',
  'Plot',
];

const HEMISPHERES: Array<{ value: Hemisphere; label: string }> = [
  { value: 'Northern', label: 'Northern Hemisphere' },
  { value: 'Southern', label: 'Southern Hemisphere' },
];

const PRIMARY_GOALS: PrimaryGoal[] = [
  'Harmony & Sleep',
  'Career & Wealth',
  'Focus & Study',
  'Health & Recovery',
  'Business Growth',
];

const CONSTRAINT_LEVELS: ConstraintLevel[] = [
  'Rental (Zero Changes)',
  'Owned (Light Decor Fixes)',
  'Under Construction (Architectural Changes)',
];

export function ContextBar({ context, onChange }: ContextBarProps) {
  return (
    <section
      aria-label="Room and Property Profile Context"
      className="no-print border-b border-[#E6E0D4] bg-[#F3EFE8]/95 backdrop-blur-md md:sticky md:top-16 md:z-30"
    >
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium tracking-wide text-[#5C615D]">
              Property Type
            </span>
            <select
              aria-label="Property Type"
              value={context.propertyType}
              onChange={(e) =>
                onChange({ ...context, propertyType: e.target.value as PropertyType })
              }
              className="w-full rounded-sm border border-[#DCD5C8] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1F2421] transition-colors hover:border-[#B5893D]/60 focus:border-[#B5893D] focus:outline-none"
            >
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-medium tracking-wide text-[#5C615D]">
              Region / Solar Hemisphere
            </span>
            <select
              aria-label="Hemisphere"
              value={context.hemisphere}
              onChange={(e) =>
                onChange({ ...context, hemisphere: e.target.value as Hemisphere })
              }
              className="w-full rounded-sm border border-[#DCD5C8] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1F2421] transition-colors hover:border-[#B5893D]/60 focus:border-[#B5893D] focus:outline-none"
            >
              {HEMISPHERES.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-medium tracking-wide text-[#5C615D]">
              Primary Goal
            </span>
            <select
              aria-label="Primary Goal"
              value={context.primaryGoal}
              onChange={(e) =>
                onChange({ ...context, primaryGoal: e.target.value as PrimaryGoal })
              }
              className="w-full rounded-sm border border-[#DCD5C8] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1F2421] transition-colors hover:border-[#B5893D]/60 focus:border-[#B5893D] focus:outline-none"
            >
              {PRIMARY_GOALS.map((goal) => (
                <option key={goal} value={goal}>
                  {goal}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-medium tracking-wide text-[#5C615D]">
              Constraint Level
            </span>
            <select
              aria-label="Constraint Level"
              value={context.constraintLevel}
              onChange={(e) =>
                onChange({ ...context, constraintLevel: e.target.value as ConstraintLevel })
              }
              className="w-full rounded-sm border border-[#DCD5C8] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1F2421] transition-colors hover:border-[#B5893D]/60 focus:border-[#B5893D] focus:outline-none"
            >
              {CONSTRAINT_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-2.5 flex items-start gap-2 text-[11px] leading-snug text-[#5C615D]">
          <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B5893D]" aria-hidden="true" />
          <span>
            Solar Calibration ({context.hemisphere}): {getSolarArcLabel(context.hemisphere)}
          </span>
        </div>
      </div>
    </section>
  );
}
