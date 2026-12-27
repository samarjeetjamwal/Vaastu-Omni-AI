import type {
  ActionPlanItem,
  ActionPriority,
  ConsultationResponse,
  ElementalBalance,
  Hemisphere,
  PropertyContext,
  SeverityTier,
  ZoneInfo,
} from './types';
import { VAASTU_16_ZONES } from './vaastuZones';

/**
 * Normalizes any compass degree into the [0, 360) range.
 */
export function normalizeHeading(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const wrapped = deg % 360;
  const result = wrapped < 0 ? wrapped + 360 : wrapped;
  return result === 0 ? 0 : result;
}

/**
 * Maps a compass heading in degrees (0 = North, clockwise) to one of the 16 MahaVaastu zones.
 */
export function getZoneByHeading(deg: number): ZoneInfo {
  const normalized = normalizeHeading(deg);
  const shifted = (normalized + 11.25) % 360;
  const index = Math.floor(shifted / 22.5) % 16;
  return VAASTU_16_ZONES[index];
}

export function cardinalToHeading(cardinal: string): number {
  const upper = cardinal.trim().toUpperCase();
  const matched = VAASTU_16_ZONES.find((z) => z.code === upper);
  return matched ? matched.centerDegree : 0;
}

export function getHemisphereSolarSummary(hemisphere: Hemisphere, headingDeg: number): string {
  const zone = getZoneByHeading(headingDeg);
  return hemisphere === 'Northern' ? zone.scienceNorth : zone.scienceSouth;
}

export function getSolarArcLabel(hemisphere: Hemisphere): string {
  return hemisphere === 'Northern'
    ? 'Peak sun tracks South · Morning light enters E/NE · Cool glare-free daylight from North'
    : 'Peak sun tracks North · Morning light enters E/NE · Cool glare-free daylight from South';
}

export function classifySeverity(score: number): SeverityTier {
  const clamped = clampScore(score);
  if (clamped >= 80) return 'Optimal';
  if (clamped >= 62) return 'Minor Imbalance';
  if (clamped >= 44) return 'Moderate Conflict';
  return 'High Priority';
}

export function clampScore(value: unknown, fallback = 68): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(100, Math.round(n)));
}

function clampElement(value: unknown, fallback = 60): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

const VALID_SEVERITIES: SeverityTier[] = [
  'Optimal',
  'Minor Imbalance',
  'Moderate Conflict',
  'High Priority',
];

const VALID_PRIORITIES: ActionPriority[] = [
  'Immediate (Today)',
  'Short-Term (Decor/Layout)',
  'Architectural (If Renovating)',
];

/**
 * Safely validates and normalizes an untrusted JSON payload from the AI backend
 * into a guaranteed ConsultationResponse shape.
 */
export function normalizeConsultationResponse(raw: unknown): ConsultationResponse {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid consultation payload received from server.');
  }

  const obj = raw as Record<string, unknown>;
  const score = clampScore(obj.vaastu_alignment_score, 72);

  const severityRaw = typeof obj.severity_tier === 'string' ? obj.severity_tier : '';
  const severity_tier: SeverityTier = VALID_SEVERITIES.includes(severityRaw as SeverityTier)
    ? (severityRaw as SeverityTier)
    : classifySeverity(score);

  const ebRaw = (obj.elemental_balance && typeof obj.elemental_balance === 'object'
    ? obj.elemental_balance
    : {}) as Record<string, unknown>;

  const elemental_balance: ElementalBalance = {
    earth: clampElement(ebRaw.earth, 65),
    water: clampElement(ebRaw.water, 60),
    fire: clampElement(ebRaw.fire, 65),
    air: clampElement(ebRaw.air, 70),
    space: clampElement(ebRaw.space, 68),
  };

  const actionPlanRaw = Array.isArray(obj.action_plan) ? obj.action_plan : [];
  const action_plan: ActionPlanItem[] = actionPlanRaw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const pRaw = typeof item.priority === 'string' ? item.priority : '';
      const priority: ActionPriority = VALID_PRIORITIES.includes(pRaw as ActionPriority)
        ? (pRaw as ActionPriority)
        : 'Short-Term (Decor/Layout)';
      return {
        priority,
        action: String(item.action ?? '').trim() || 'Refine lighting and declutter the focal zone.',
        why_it_works:
          String(item.why_it_works ?? '').trim() ||
          'Supports balanced daylight distribution and calm spatial flow.',
        estimated_effort:
          typeof item.estimated_effort === 'string' && item.estimated_effort.trim()
            ? item.estimated_effort.trim()
            : undefined,
      };
    })
    .filter((item) => item.action.length > 0);

  const mvrRaw = (obj.myths_vs_reality && typeof obj.myths_vs_reality === 'object'
    ? obj.myths_vs_reality
    : {}) as Record<string, unknown>;

  const followUpsRaw = Array.isArray(obj.follow_up_questions) ? obj.follow_up_questions : [];
  const follow_up_questions = followUpsRaw
    .map((q) => String(q ?? '').trim())
    .filter(Boolean)
    .slice(0, 2);

  const classicalTextsRaw = Array.isArray(obj.classical_texts) ? obj.classical_texts : [];
  const classical_texts = classicalTextsRaw
    .map((t) => String(t ?? '').trim())
    .filter(Boolean);

  let expert_debate: ConsultationResponse['expert_debate'];
  if (obj.expert_debate && typeof obj.expert_debate === 'object') {
    const ed = obj.expert_debate as Record<string, unknown>;
    if (ed.traditional_stance || ed.modern_adaptation || ed.grandmaster_synthesis) {
      expert_debate = {
        traditional_stance: String(ed.traditional_stance ?? ''),
        modern_adaptation: String(ed.modern_adaptation ?? ''),
        grandmaster_synthesis: String(ed.grandmaster_synthesis ?? ''),
      };
    }
  }

  let floor_plan_observations: ConsultationResponse['floor_plan_observations'];
  if (obj.floor_plan_observations && typeof obj.floor_plan_observations === 'object') {
    const fpo = obj.floor_plan_observations as Record<string, unknown>;
    const highlightsRaw = Array.isArray(fpo.zone_highlights) ? fpo.zone_highlights : [];
    floor_plan_observations = {
      brahmasthan_status: String(fpo.brahmasthan_status ?? ''),
      light_and_airflow: String(fpo.light_and_airflow ?? ''),
      zone_highlights: highlightsRaw
        .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === 'object'))
        .map((h) => ({
          zone: String(h.zone ?? 'Zone'),
          status:
            h.status === 'Aligned' || h.status === 'Attention' || h.status === 'Conflict'
              ? h.status
              : 'Attention',
          note: String(h.note ?? ''),
        })),
    };
  }

  return {
    executive_verdict:
      String(obj.executive_verdict ?? '').trim() ||
      'Your space holds strong structural potential with a few targeted, zero-demolition adjustments.',
    vaastu_alignment_score: score,
    score_label:
      String(obj.score_label ?? '').trim() ||
      (score >= 80
        ? 'Harmonious & Well-Anchored'
        : score >= 62
          ? 'Balanced with Minor Friction'
          : 'Actionable Spatial Tension'),
    severity_tier,
    shastra_basis:
      String(obj.shastra_basis ?? '').trim() ||
      'Grounded in classical directional equilibrium and Pancha Bhoota elemental zoning.',
    classical_texts: classical_texts.length > 0 ? classical_texts : undefined,
    modern_science_lens:
      String(obj.modern_science_lens ?? '').trim() ||
      'Daylight azimuth, passive airflow, and acoustic zoning shape cognitive clarity and restorative rest.',
    elemental_balance,
    action_plan:
      action_plan.length > 0
        ? action_plan
        : [
            {
              priority: 'Immediate (Today)',
              action: 'Clear visual clutter from the center (Brahmasthan) and key doorway sightline.',
              why_it_works: 'Restores open circulation and lowers subconscious cognitive load.',
            },
          ],
    myths_vs_reality: {
      myth:
        String(mvrRaw.myth ?? '').trim() ||
        'An imperfect floor-plan geometry inevitably brings irreversible misfortune.',
      reality:
        String(mvrRaw.reality ?? '').trim() ||
        'Classical Vaastu treats spaces as living ecosystems where light, proportion, color temperature, and zoning restore practical harmony without demolition.',
    },
    follow_up_questions:
      follow_up_questions.length === 2
        ? follow_up_questions
        : [
            'Which wall receives the longest stretch of direct afternoon sunlight?',
            'Are your primary work desks facing an open room view or directly into a blank wall?',
          ],
    expert_debate,
    floor_plan_observations,
  };
}

/**
 * Provides a calm, clearly labeled Offline Preview Sample dossier when the user explicitly
 * explores the interface without a live /api/vaastu backend connection.
 */
export function buildPreviewDossier(
  question: string,
  context: PropertyContext,
  northDegree: number,
  expertDebateMode: boolean,
  hasFloorPlan: boolean
): ConsultationResponse {
  const zone = getZoneByHeading(northDegree);
  const isSouth = context.hemisphere === 'Southern';
  const lowerQ = question.toLowerCase();
  const mentionsToilet = lowerQ.includes('toilet') || lowerQ.includes('bath') || lowerQ.includes('washroom');

  const score = mentionsToilet ? 64 : hasFloorPlan ? 76 : 74;

  const base: ConsultationResponse = {
    executive_verdict: mentionsToilet
      ? `Your ${context.propertyType.toLowerCase()} has workable spatial momentum, though the water-zone overlap calls for gentle visual and material containment rather than structural concern. Prioritizing calm lighting, ventilation, and grounded desk orientation will restore noticeable ease for ${context.primaryGoal.toLowerCase()}.`
      : `Centered toward ${zone.fullName} (${zone.sanskritName}, ${Math.round(normalizeHeading(northDegree))}°), this ${context.propertyType.toLowerCase()} supports ${context.primaryGoal.toLowerCase()} well with targeted zero-demolition refinement. Aligning thermal comfort, light temperature, and material density completes the balance.`,
    vaastu_alignment_score: score,
    score_label: mentionsToilet ? 'Manageable Friction · High Remedy Potential' : 'Balanced with Minor Friction',
    severity_tier: classifySeverity(score),
    shastra_basis: `Classical texts including Mayamatam and Vishwakarma Prakash assign the ${zone.fullName} (${zone.code}) sector to the ${zone.element} element under ${zone.deity}. ${zone.shastraNote} For ${context.constraintLevel.toLowerCase()} spaces, MahaVaastu prioritizes elemental neutrality and clear demarcation of the central Brahmasthan.`,
    classical_texts: ['Mayamatam', 'Vishwakarma Prakash', 'Brihat Samhita'],
    modern_science_lens: isSouth
      ? `Adjusted for the Southern Hemisphere: ${zone.scienceSouth} Pairing diffused daylight control with continuous cross-ventilation and warm 2700K evening fixtures stabilizes circadian cortisol/melatonin rhythm for ${context.primaryGoal.toLowerCase()}.`
      : `Adjusted for the Northern Hemisphere: ${zone.scienceNorth} Balancing glare-free indirect daylight with quiet acoustic zoning reduces visual fatigue and elevates restorative comfort for ${context.primaryGoal.toLowerCase()}.`,
    elemental_balance: {
      earth: mentionsToilet ? 62 : 76,
      water: mentionsToilet ? 44 : 68,
      fire: 71,
      air: 78,
      space: 74,
    },
    action_plan: [
      {
        priority: 'Immediate (Today)',
        action: mentionsToilet
          ? 'Keep the bathroom door consistently closed, switch on a continuous quiet exhaust cycle after use, and place a small ceramic bowl of dry unbleached sea salt in an upper corner.'
          : 'Clear pathways leading through the central 3×3 Brahmasthan area and keep window glazing unobstructed for morning light.',
        why_it_works: mentionsToilet
          ? 'Contains humidity, prevents downward olfactory drift into living zones, and optically decouples utility plumbing from quiet study areas.'
          : 'Improves cross-ventilation velocity and removes visual clutter that triggers subconscious micro-stress.',
        estimated_effort: '15 min',
      },
      {
        priority: 'Short-Term (Decor/Layout)',
        action: `Introduce ${zone.remedyMaterials.join(', ').toLowerCase()} in muted ${zone.colorPalette[0].toLowerCase()} and ${zone.colorPalette[1].toLowerCase()} tones, and anchor seating with a solid wall behind your back.`,
        why_it_works:
          'Applies environmental psychology (prospect-refuge theory) alongside classical Pancha Bhoota material balance without altering rental fixtures.',
        estimated_effort: 'Weekend',
      },
      {
        priority: 'Architectural (If Renovating)',
        action: isSouth
          ? 'Incorporate deep north-facing eaves or adjustable timber louvers to harvest low winter sun while shielding summer midday glare.'
          : 'Introduce recessed warm glazing shades on west/south apertures and low-VOC matte lime plaster to stabilize indoor humidity.',
        why_it_works:
          'Passively lowers cooling loads while maintaining even museum-grade daylight contrast across the central floor plate.',
        estimated_effort: 'Planning phase',
      },
    ],
    myths_vs_reality: {
      myth: mentionsToilet
        ? 'A toilet in the North-East sector inevitably causes permanent health or financial collapse and requires abandoning the home.'
        : 'Only a perfectly square, North-East facing plot can ever produce harmony or prosperity.',
      reality: mentionsToilet
        ? 'In classical multi-unit cities, vertical plumbing risers cannot be moved—strict hygiene, active ventilation, dry mineral accents, warm lighting, and keeping the central space serene reliably neutralize functional friction.'
        : 'Sacred proportion responds dynamically to light quality, acoustic calm, proportion, and disciplined maintenance. Many celebrated courtyard homes thrive on irregular footprints once circulation and daylight are tuned.',
    },
    follow_up_questions: [
      `Where is the primary sleeping headboard or main desk oriented relative to ${zone.fullName}?`,
      'Does natural morning sunlight reach the center of the floor plan for at least 60 minutes daily?',
    ],
  };

  if (expertDebateMode) {
    base.expert_debate = {
      traditional_stance:
        'Strict classical treatises (Manasara, Samarangana Sutradhara) advise relocating conflicting utilities completely outside Ishanya and preserving a symmetrical 9×9 Vastu Purusha grid with heavy structural mass strictly in the South-West.',
      modern_adaptation:
        'Urban high-rise architecture constrains plumbing stacks and structural sheer walls. Contemporary spatial science resolves 85%+ of lived discomfort through lighting temperature, acoustic buffering, biophilic humidity control, and desk/bed prospect-refuge orientation.',
      grandmaster_synthesis:
        'Honor the spirit of the Shastra—clarity, lightness, airflow, and containment—rather than rigid demolition. Reserve structural moves strictly for ground-up construction while applying calm environmental adjustments immediately.',
    };
  }

  if (hasFloorPlan) {
    base.floor_plan_observations = {
      brahmasthan_status:
        'The geometric center appears visually legible and unobstructed—an ideal anchor for light circulation. Avoid placing tall opaque storage in the middle third.',
      light_and_airflow:
        'Primary daylight enters cleanly from the perimeter apertures. Keeping interior doors aligned with cross-ventilation corridors amplifies passive cooling.',
      zone_highlights: [
        {
          zone: 'NE · Ishanya',
          status: mentionsToilet ? 'Conflict' : 'Aligned',
          note: mentionsToilet
            ? 'Wet utility detected near contemplative sector; prioritize door discipline, exhaust fan, and alabaster stone palette.'
            : 'Open luminous corner well-suited to reading, quiet study, or calm entry.',
        },
        {
          zone: 'Center · Brahmasthan',
          status: 'Aligned',
          note: 'Clear central volume supports calm transition between living, dining, and private wings.',
        },
        {
          zone: 'SW · Nairitya',
          status: 'Attention',
          note: 'Confirm heavier wardrobes or low-glare drapery anchor this quadrant to balance visual weight.',
        },
      ],
    };
  }

  return base;
}
