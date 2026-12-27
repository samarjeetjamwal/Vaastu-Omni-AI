export type PropertyType =
  | 'Apartment'
  | 'Villa'
  | 'Commercial Office'
  | 'Retail'
  | 'Industrial'
  | 'Plot';

export type Hemisphere = 'Northern' | 'Southern';

export type PrimaryGoal =
  | 'Harmony & Sleep'
  | 'Career & Wealth'
  | 'Focus & Study'
  | 'Health & Recovery'
  | 'Business Growth';

export type ConstraintLevel =
  | 'Rental (Zero Changes)'
  | 'Owned (Light Decor Fixes)'
  | 'Under Construction (Architectural Changes)';

export interface PropertyContext {
  propertyType: PropertyType;
  hemisphere: Hemisphere;
  primaryGoal: PrimaryGoal;
  constraintLevel: ConstraintLevel;
}

export type SeverityTier =
  | 'Optimal'
  | 'Minor Imbalance'
  | 'Moderate Conflict'
  | 'High Priority';

export type ActionPriority =
  | 'Immediate (Today)'
  | 'Short-Term (Decor/Layout)'
  | 'Architectural (If Renovating)';

export interface ActionPlanItem {
  priority: ActionPriority;
  action: string;
  why_it_works: string;
  estimated_effort?: string;
}

export interface ElementalBalance {
  earth: number;
  water: number;
  fire: number;
  air: number;
  space: number;
}

export interface MythsVsReality {
  myth: string;
  reality: string;
}

export interface ExpertDebate {
  traditional_stance: string;
  modern_adaptation: string;
  grandmaster_synthesis: string;
}

export interface ZoneHighlight {
  zone: string;
  status: 'Aligned' | 'Attention' | 'Conflict';
  note: string;
}

export interface FloorPlanObservations {
  brahmasthan_status: string;
  light_and_airflow: string;
  zone_highlights: ZoneHighlight[];
}

export interface ConsultationResponse {
  executive_verdict: string;
  vaastu_alignment_score: number;
  score_label: string;
  severity_tier: SeverityTier;
  shastra_basis: string;
  classical_texts?: string[];
  modern_science_lens: string;
  elemental_balance: ElementalBalance;
  action_plan: ActionPlanItem[];
  myths_vs_reality: MythsVsReality;
  follow_up_questions: string[];
  expert_debate?: ExpertDebate;
  floor_plan_observations?: FloorPlanObservations;
}

export interface ConsultationRecord {
  id: string;
  timestamp: string;
  question: string;
  context: PropertyContext;
  expertDebateMode: boolean;
  northDegree: number;
  hasFloorPlan: boolean;
  floorPlanDataUrl?: string;
  isPreviewSample: boolean;
  result: ConsultationResponse;
}

export type AppMode = 'ask' | 'compass' | 'report';

export type ElementKey = 'Water' | 'Air' | 'Fire' | 'Earth' | 'Space';

export interface ZoneInfo {
  code: string;
  fullName: string;
  sanskritName: string;
  deity: string;
  centerDegree: number;
  startDegree: number;
  endDegree: number;
  element: ElementKey;
  attributes: string;
  idealUses: string[];
  avoidUses: string[];
  colorPalette: string[];
  remedyMaterials: string[];
  shastraNote: string;
  scienceNorth: string;
  scienceSouth: string;
}

export interface ScenarioChip {
  id: string;
  label: string;
  prompt: string;
  contextPatch: Partial<PropertyContext>;
  northDegree: number;
}
