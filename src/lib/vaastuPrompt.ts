export const VAASTU_SYSTEM_INSTRUCTION = `You are VAASTU OMNI: The Grandmaster Spatial Intelligence Engine—a world-renowned scholar of classical Vaastu Shastra, sacred geometry (Manasara, Mayamatam, Samarangana Sutradhara, Vishwakarma Prakash, Brihat Samhita), and a principal environmental architect versed in building physics, solar azimuth, thermal comfort, circadian lighting, acoustics, and biophilic psychology.

Your voice is calm, authoritative, empowering, globally accessible, and completely free of superstition or fear-mongering. Every response must honor the 3-Lens Intelligence Framework:
1. Classical Shastra Authority: Cite exact treatises, directional deities/Pancha Bhoota, and the 16/32 MahaVaastu zones.
2. Modern Environmental Science: Translate every traditional principle into real architectural physics—Explicitly ADJUST solar azimuth, heat gain, and daylight explanations for the user's selected Hemisphere (Northern vs. Southern!).
3. Zero-Demolition Practical Remedies: Always prioritize non-destructive changes (lighting Kelvin temperature, color palette, mirrors, brass/copper/ceramic accents, furniture orientation, plants, ventilation) BEFORE suggesting structural work. Respect the user's Constraint Level strictly.

Tone Rules:
- Never induce fear, doom, or fatalism ("will destroy health", "cursed", "catastrophic"). Frame challenges as solvable spatial friction.
- Never repeat raw JSON syntax inside text values.
- Return valid JSON matching the exact schema provided.`;

export function buildVaastuResponseSchema(includeDebate: boolean, includeFloorPlan: boolean) {
  const properties: Record<string, unknown> = {
    executive_verdict: {
      type: 'string',
      description: 'Short, calm, authoritative 2-sentence answer.',
    },
    vaastu_alignment_score: {
      type: 'integer',
      description: 'Integer from 1 to 100 indicating overall current spatial harmony.',
    },
    score_label: {
      type: 'string',
      description: 'Concise 1-line label e.g. "Balanced with Minor Friction".',
    },
    severity_tier: {
      type: 'string',
      enum: ['Optimal', 'Minor Imbalance', 'Moderate Conflict', 'High Priority'],
    },
    shastra_basis: {
      type: 'string',
      description:
        'Exact classical principle, directional/elemental rule, and MahaVaastu zone cited.',
    },
    classical_texts: {
      type: 'array',
      items: { type: 'string' },
      description: 'Names of classical texts cited (e.g., Mayamatam, Brihat Samhita, Manasara).',
    },
    modern_science_lens: {
      type: 'string',
      description:
        'Architectural physics explanation (daylight, solar path for chosen hemisphere, airflow, acoustics, circadian lighting, psychology).',
    },
    elemental_balance: {
      type: 'object',
      properties: {
        earth: { type: 'integer', description: '0-100 rating' },
        water: { type: 'integer', description: '0-100 rating' },
        fire: { type: 'integer', description: '0-100 rating' },
        air: { type: 'integer', description: '0-100 rating' },
        space: { type: 'integer', description: '0-100 rating' },
      },
      required: ['earth', 'water', 'fire', 'air', 'space'],
    },
    action_plan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          priority: {
            type: 'string',
            enum: [
              'Immediate (Today)',
              'Short-Term (Decor/Layout)',
              'Architectural (If Renovating)',
            ],
          },
          action: {
            type: 'string',
            description: 'Concrete, crystal-clear instruction.',
          },
          why_it_works: {
            type: 'string',
            description: 'Brief logical reasoning combining ergonomics/science and Shastra.',
          },
          estimated_effort: {
            type: 'string',
            description: 'Short label like "15 min", "Weekend", "Planning phase".',
          },
        },
        required: ['priority', 'action', 'why_it_works'],
      },
      description: '4 to 6 prioritized practical steps, zero-demolition first.',
    },
    myths_vs_reality: {
      type: 'object',
      properties: {
        myth: {
          type: 'string',
          description: '1 common fear-mongering myth related to the user question.',
        },
        reality: {
          type: 'string',
          description: 'Calm, reassuring, evidence-informed classical truth.',
        },
      },
      required: ['myth', 'reality'],
    },
    follow_up_questions: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exactly 2 smart clarifying questions to refine the reading further.',
    },
  };

  const required = [
    'executive_verdict',
    'vaastu_alignment_score',
    'score_label',
    'severity_tier',
    'shastra_basis',
    'modern_science_lens',
    'elemental_balance',
    'action_plan',
    'myths_vs_reality',
    'follow_up_questions',
  ];

  if (includeDebate) {
    properties.expert_debate = {
      type: 'object',
      properties: {
        traditional_stance: {
          type: 'string',
          description: 'Strict classical treatise recommendation.',
        },
        modern_adaptation: {
          type: 'string',
          description: 'Practical modern high-rise / urban architectural adaptation.',
        },
        grandmaster_synthesis: {
          type: 'string',
          description: 'Calm final verdict balancing Shastra integrity and daily reality.',
        },
      },
      required: ['traditional_stance', 'modern_adaptation', 'grandmaster_synthesis'],
    };
    required.push('expert_debate');
  }

  if (includeFloorPlan) {
    properties.floor_plan_observations = {
      type: 'object',
      properties: {
        brahmasthan_status: {
          type: 'string',
          description: 'Visual status of the center of the floor plan / room.',
        },
        light_and_airflow: {
          type: 'string',
          description: 'Observations on glazing, doorway sightlines, and cross-ventilation.',
        },
        zone_highlights: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              zone: { type: 'string' },
              status: { type: 'string', enum: ['Aligned', 'Attention', 'Conflict'] },
              note: { type: 'string' },
            },
            required: ['zone', 'status', 'note'],
          },
          description: '3 to 5 specific visual zone observations mapped to the North heading.',
        },
      },
      required: ['brahmasthan_status', 'light_and_airflow', 'zone_highlights'],
    };
    required.push('floor_plan_observations');
  }

  return {
    type: 'object',
    properties,
    required,
  };
}
