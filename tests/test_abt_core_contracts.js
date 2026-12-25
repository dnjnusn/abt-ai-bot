'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Contracts = require('../data-contracts');
const Taxonomy = require('../vision-taxonomy');
const ActionPlan = require('../action-plan');
const Controller = require('../controller-session');
const Threats = require('../threat-assessment');
const Sequence = require('../vision-sequence');

const viewport = { left: 10, top: 20, width: 1000, height: 600 };
function plan(now = 100000, actions) {
  return {
    project: 'ABT AI Bot', schema_version: '1.0', kind: 'game_action_plan',
    control_mode: 'manual_confirmation_required',
    safety: { automatic_input_enabled: false },
    screen: { coordinate_system: 'normalized_0_to_1' },
    created_at: new Date(now).toISOString(),
    actions: actions || [{ sequence: 1, type: 'tap', label: '检查目标', priority: 1,
      target: { x: 0.5, y: 0.25 }, execute: false, requires_confirmation: true }]
  };
}
const frame = (id, updated_at, marks = []) =>
  ({ id, name: id + '.png', width: 100, height: 100, updated_at, marks });

test('data contract rejects duplicate session IDs', () => {
  const result = Contracts.audit('abt-vision-sessions-v1', [
    { id: 'same', name: 'a.png', width: 10, height: 10, marks: [] },
    { id: 'same', name: 'b.png', width: 10, height: 10, marks: [] }
  ]);
  assert.equal(result.status, 'needs_review');
  assert.ok(result.issues.some(x => /ID 重复/.test(x)));
});

test('data contract flags missing required fields and unknown schemas', () => {
  assert.equal(Contracts.audit('abt-vision-labels-v1', { width: 640 }).status, 'needs_review');
  assert.equal(Contracts.audit('unregistered', {}).status, 'unregistered');
});

test('data contract accepts a valid screenshot label object', () => {
  assert.equal(Contracts.audit('abt-vision-labels-v1',
    { width: 640, height: 480, marks: [] }).status, 'valid');
});

test('taxonomy normalizes documented aliases without inventing classes', () => {
  assert.equal(Taxonomy.normalize('pig'), 'enemy');
  assert.equal(Taxonomy.isKnown('enemy'), true);
  assert.equal(Taxonomy.isKnown('unknown-class'), false);
});

test('action plans preserve mandatory manual confirmation', () => {
  const clean = ActionPlan.create(plan());
  assert.equal(clean.actions[0].execute, false);
  assert.equal(clean.actions[0].requires_confirmation, true);
});

test('action plans reject automatic input and out-of-range coordinates', () => {
  const unsafe = plan();
  unsafe.safety.automatic_input_enabled = true;
  assert.throws(() => ActionPlan.validate(unsafe), /automatic input is forbidden/);
  const invalid = plan();
  invalid.actions[0].target.x = 1.1;
  assert.throws(() => ActionPlan.validate(invalid), /invalid action coordinates/);
});

test('action plans enforce the 100-action bound', () => {
  const actions = Array.from({ length: 101 }, (_, i) => ({
    sequence: i + 1, type: 'tap', label: 'review', target: { x: 0.5, y: 0.5 },
    execute: false, requires_confirmation: true
  }));
  assert.throws(() => ActionPlan.validate(plan(100000, actions)), /invalid action plan schema/);
});

test('viewport conversion respects normalized coordinates and viewport offsets', () => {
  assert.deepEqual(ActionPlan.toViewport(plan().actions[0], viewport), { x: 510, y: 170 });
  assert.throws(() => ActionPlan.toViewport({ target: { x: -0.1, y: 0.5 } }, viewport),
    /invalid action coordinates/);
});

test('controller refuses stale frames and mismatched frame confirmations', () => {
  const session = Controller.create(plan(), viewport, 100000);
  assert.throws(() => Controller.propose(session, 97000, 100000, 1500, 'frame-old'),
    /stale or invalid frame/);
  Controller.propose(session, 100000, 100000, 1500, 'frame-1');
  assert.throws(() => Controller.confirm(session, 1, true, 'frame-2', 100000),
    /frame changed or expired/);
  assert.equal(session.status, 'paused');
});

test('controller requires explicit confirmation and a successful outcome', () => {
  const session = Controller.create(plan(), viewport, 100000);
  Controller.propose(session, 100000, 100000, 1500, 'frame-1');
  assert.throws(() => Controller.confirm(session, 1, false, 'frame-1', 100000),
    /explicit confirmation required/);
  const confirmed = Controller.confirm(session, 1, true, 'frame-1', 100000);
  assert.equal(confirmed.execute, false);
  assert.equal(Controller.report(session, 1, 'succeeded').status, 'completed');
});

test('controller pauses after failed action reports', () => {
  const session = Controller.create(plan(), viewport, 100000);
  Controller.propose(session, 100000, 100000, 1500, 'frame-1');
  Controller.confirm(session, 1, true, 'frame-1', 100000);
  assert.equal(Controller.report(session, 1, 'failed').status, 'paused');
});

test('threat assessment prioritizes nearby hazards and documents limitations', () => {
  const result = Threats.assess([
    { kind: 'player', x: 0.2, y: 0.5 },
    { kind: 'danger', x: 0.21, y: 0.5 },
    { kind: 'enemy', x: 0.8, y: 0.5 }
  ]);
  assert.equal(result.top_threat.kind, 'danger');
  assert.ok(result.limitations.length > 0);
});

test('threat assessment ignores invalid coordinates and handles empty input', () => {
  const result = Threats.assess([
    { kind: 'projectile', x: 2, y: 0.5 },
    { kind: 'enemy', x: 0.5, y: 0.5 }
  ]);
  assert.equal(result.threats.length, 1);
  assert.equal(Threats.assess([]).top_threat, null);
});

test('sequence comparison reports movement, additions, and removals', () => {
  const before = frame('a', '2026-01-01', [
    { kind: 'enemy', x: 0.2, y: 0.2 }, { kind: 'tnt', x: 0.7, y: 0.7 }
  ]);
  const after = frame('b', '2026-01-02', [
    { kind: 'enemy', x: 0.23, y: 0.2 }, { kind: 'player', x: 0.5, y: 0.5 }
  ]);
  const result = Sequence.compare(before, after);
  assert.equal(result.moved, 1);
  assert.equal(result.added, 1);
  assert.equal(result.removed, 1);
});

test('sequence listing filters by level and sorts by update time', () => {
  const rows = Sequence.list([
    { ...frame('later', '2026-02-01'), level_id: '2' },
    { ...frame('first', '2026-01-01'), level_id: '1' },
    { ...frame('middle', '2026-01-15'), level_id: '1' }
  ], { levelId: '1' });
  assert.deepEqual(rows.map(x => x.id), ['first', 'middle']);
});

test('threat assessment ignores invalid player points and sanitizes aspect ratio', () => {
  const result = Threats.assess([
    { kind: 'player', x: 3, y: 0.5 },
    { kind: 'danger', x: 0.5, y: 0.5, source: 'model', confidence: 0.72 }
  ], { aspect_ratio: NaN, health: 50, max_health: 100 });
  assert.equal(result.threats[0].distance, null);
  assert.equal(result.low_health_ratio, 0.5);
  assert.equal(result.threats[0].evidence, '模型候选，需人工核验');
  assert.ok(Number.isFinite(result.threats[0].score));
});

test('threat assessment rejects malformed top-level inputs', () => {
  assert.throws(() => Threats.assess({}), /invalid threat assessment input/);
  assert.throws(() => Threats.assess([], null), /invalid threat assessment input/);
});


test('sequence comparison counts duplicate-coordinate annotations by identity', () => {
  const before = frame('dup-before', '2026-03-01', [
    { kind: 'enemy', x: 0.4, y: 0.4 },
    { kind: 'enemy', x: 0.4, y: 0.4 }
  ]);
  const after = frame('dup-after', '2026-03-02', [
    { kind: 'enemy', x: 0.4, y: 0.4 }
  ]);
  const result = Sequence.compare(before, after);
  assert.equal(result.matched, 1);
  assert.equal(result.removed, 1);
  assert.equal(result.added, 0);
});

test('sequence comparison orders frames by timestamp without mutating input', () => {
  const later = frame('z-later', '2026-04-02', []);
  const earlier = frame('a-earlier', '2026-04-01', []);
  const input = [later, earlier];
  const result = Sequence.compareSequence(input);
  assert.deepEqual(result.frame_ids, ['a-earlier', 'z-later']);
  assert.equal(result.comparisons[0].before_id, 'a-earlier');
  assert.equal(input[0].id, 'z-later');
});

test('sequence comparison rejects malformed frames instead of silently skipping them', () => {
  assert.throws(() => Sequence.compareSequence([frame('ok', '2026-01-01'), { id: 'bad' }]),
    /frames must contain valid frames/);
});


test('sequence matching maximizes matched annotations before choosing nearest pairs', () => {
  const before = frame('match-before', '2026-05-01', [
    { kind: 'enemy', x: 0.44, y: 0.5 },
    { kind: 'enemy', x: 0.50, y: 0.5 }
  ]);
  const after = frame('match-after', '2026-05-02', [
    { kind: 'enemy', x: 0.47, y: 0.5 },
    { kind: 'enemy', x: 0.40, y: 0.5 }
  ]);
  const result = Sequence.compare(before, after, { matchRadius: 0.06 });
  assert.equal(result.matched, 2);
  assert.equal(result.added, 0);
  assert.equal(result.removed, 0);
});

test('sequence matching accounts for display aspect ratio and validates it', () => {
  const before = frame('wide-before', '2026-06-01', [
    { kind: 'enemy', x: 0.2, y: 0.5 }
  ]);
  const after = frame('wide-after', '2026-06-02', [
    { kind: 'enemy', x: 0.25, y: 0.5 }
  ]);
  assert.equal(Sequence.compare(before, after, { matchRadius: 0.06, aspectRatio: 2 }).matched, 0);
  assert.throws(() => Sequence.compare(before, after, { aspectRatio: 0 }), /invalid frame comparison/);
});


test('sequence comparison skips adjacent frames from different battles or levels', () => {
  const a = { ...frame('battle-a', '2026-07-01'), battle_id: 'A', level_id: '1' };
  const b = { ...frame('battle-b', '2026-07-02'), battle_id: 'B', level_id: '1' };
  const c = { ...frame('level-c', '2026-07-03'), battle_id: 'B', level_id: '2' };
  const result = Sequence.compareSequence([a, b, c]);
  assert.equal(result.comparisons.length, 0);
  assert.deepEqual(result.skipped_pairs.map(x => x.reason), ['different_battles', 'different_levels']);
});
