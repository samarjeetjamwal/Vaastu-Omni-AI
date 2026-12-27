import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cardinalToHeading,
  classifySeverity,
  getHemisphereSolarSummary,
  getZoneByHeading,
  normalizeConsultationResponse,
  normalizeHeading,
} from './vaastuMath';

test('normalizeHeading wraps negative, zero, and over-360 angles cleanly', () => {
  assert.equal(normalizeHeading(0), 0);
  assert.equal(normalizeHeading(360), 0);
  assert.equal(normalizeHeading(405), 45);
  assert.equal(normalizeHeading(-45), 315);
  assert.equal(normalizeHeading(-360), 0);
});

test('getZoneByHeading resolves all cardinal and boundary 16-zone sectors accurately', () => {
  assert.equal(getZoneByHeading(0).code, 'N');
  assert.equal(getZoneByHeading(359).code, 'N');
  assert.equal(getZoneByHeading(349).code, 'N');
  assert.equal(getZoneByHeading(12).code, 'NNE');
  assert.equal(getZoneByHeading(45).code, 'NE');
  assert.equal(getZoneByHeading(90).code, 'E');
  assert.equal(getZoneByHeading(135).code, 'SE');
  assert.equal(getZoneByHeading(180).code, 'S');
  assert.equal(getZoneByHeading(225).code, 'SW');
  assert.equal(getZoneByHeading(247.5).code, 'WSW');
  assert.equal(getZoneByHeading(270).code, 'W');
  assert.equal(getZoneByHeading(315).code, 'NW');
  assert.equal(getZoneByHeading(338).code, 'NNW');
});

test('cardinalToHeading maps directional codes to center degrees', () => {
  assert.equal(cardinalToHeading('N'), 0);
  assert.equal(cardinalToHeading('ne'), 45);
  assert.equal(cardinalToHeading('SW'), 225);
  assert.equal(cardinalToHeading('WSW'), 247.5);
});

test('getHemisphereSolarSummary adjusts environmental explanations between hemispheres', () => {
  const northS = getHemisphereSolarSummary('Northern', 180);
  const southS = getHemisphereSolarSummary('Southern', 180);
  assert.notEqual(northS, southS);
  assert.match(northS, /midday solar heat/i);
  assert.match(southS, /equator/i);
});

test('classifySeverity maps numeric alignment scores deterministically', () => {
  assert.equal(classifySeverity(92), 'Optimal');
  assert.equal(classifySeverity(80), 'Optimal');
  assert.equal(classifySeverity(72), 'Minor Imbalance');
  assert.equal(classifySeverity(50), 'Moderate Conflict');
  assert.equal(classifySeverity(25), 'High Priority');
});

test('normalizeConsultationResponse validates bounds and preserves optional debate/plan fields', () => {
  const normalized = normalizeConsultationResponse({
    executive_verdict: 'Calm, balanced alignment with minor adjustments.',
    vaastu_alignment_score: 145,
    severity_tier: 'InvalidTier',
    elemental_balance: { earth: -10, water: 120, fire: 65, air: 70, space: 80 },
    action_plan: [
      {
        priority: 'Immediate (Today)',
        action: 'Keep the doorway uncluttered.',
        why_it_works: 'Improves daylight flow.',
      },
    ],
    myths_vs_reality: {
      myth: 'A tilted wall causes doom.',
      reality: 'Soft lighting restores balance.',
    },
    follow_up_questions: ['Q1?', 'Q2?', 'Q3 ignored?'],
    expert_debate: {
      traditional_stance: 'Strict grid alignment.',
      modern_adaptation: 'Acoustic and daylight optimization.',
      grandmaster_synthesis: 'Practical equilibrium.',
    },
  });

  assert.equal(normalized.vaastu_alignment_score, 100);
  assert.equal(normalized.severity_tier, 'Optimal');
  assert.equal(normalized.elemental_balance.earth, 0);
  assert.equal(normalized.elemental_balance.water, 100);
  assert.equal(normalized.follow_up_questions.length, 2);
  assert.equal(normalized.expert_debate?.grandmaster_synthesis, 'Practical equilibrium.');
});
