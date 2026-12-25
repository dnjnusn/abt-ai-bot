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
function plan(now = 100000) {
  return {
    project: 'ABT AI Bot', schema_version: '1.0', kind: 'game_action_plan',
    control_mode: 'manual_confirmation_required',
    safety: { automatic_input_enabled: false },
    screen: { coordinate_system: 'normalized_0_to_1' },
    created_at: new Date(now).toISOString(),
    actions: [{ sequence: 1, type: 'tap', label: '检查目标', priority: 1,
      target: { x: 0.5, y: 0.25 }, execute: false, requires_confirmation: true }]
  };
}

test('data contract rejects malformed and duplicate session records', () => {
  const result = Contracts.audit('abt-vision-sessions-v1', [
    { id: 'same', name: 'a.png', width: 10, height: 10, marks: [] },
    { id: 'same', name: 'b.png', width: 10, height: 10, marks: [] }
  ]);
  assert.equal(result.status, 'needs_review');
  assert.ok(result.issues.some(x => /重复/.test(x)));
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

test('action plans reject any automatic-input configuration', () => {
  const unsafe = plan();
  unsafe.safety.automatic_input_enabled = true;
  assert.throws(() => ActionPlan.validate(unsafe), /automatic input is forbidden/);
});

test('action plans reject out-of-range normalized coordinates', () => {
  const invalid = plan();
  invalid.actions[0].target.x = 1.1;
  assert.throws(() => ActionPlan.validate(invalid), /invalid action coordinates/);
});

test('viewport conversion uses normalized coordinates and viewport offset', () => {
  assert.deepEqual(ActionPlan.toViewport(plan().actions[0], viewport), { x: 510, y: 170 });
});

test('controller requires a fresh frame before proposing an action', () => {
  const session = Controller.create(plan(), viewport, 100000);
  assert.throws(() => Controller.propose(session, 97000, 100000, 1500, 'frame-old'),
    /stale or invalid frame/);
});

test('controller confirmation is explicit and frame-bound', () => {
  const session = Controller.create(plan(), viewport, 100000);
  Controller.propose(session, 100000, 100000, 1500, 'frame-1');
  assert.throws(() => Controller.confirm(session, 1, false, 'frame-1', 100000),
    /explicit confirmation required/);
  assert.throws(() => Controller.confirm(session, 1, true, 'frame-2', 100000),
    /frame changed or expired/);
  assert.equal(session.status, 'paused');
});

test('controller only completes after confirmed action and reported success', () => {
  const session = Controller.create(plan(), viewport, 100000);
  Controller.propose(session, 100000, 100000, 1500, 'frame-1');
  const confirmed = Controller.confirm(session, 1, true, 'frame-1', 100000);
  assert.equal(confirmed.execute, false);
  assert.equal(Controller.report(session, 1, 'succeeded').status, 'completed');
});

test('threat assessment prioritizes immediate hazards and states limitations', () => {
  const result = Threats.assess([
    { kind: 'player', x: 0.2, y: 0.5 },
    { kind: 'danger', x: 0.21, y: 0.5 },
    { kind: 'enemy', x: 0.8, y: 0.5 }
  ]);
  assert.equal(result.top_threat.kind, 'danger');
  assert.ok(result.limitation.length > 0);
});

test('sequence comparison reports movement, additions, and removals', () => {
  const before = { id: 'a', name: 'a.png', width: 100, height: 100,
    marks: [{ kind: 'enemy', x: 0.2, y: 0.2 }, { kind: 'tnt', x: 0.7, y: 0.7 }] };
  const after = { id: 'b', name: 'b.png', width: 100, height: 100,
    marks: [{ kind: 'enemy', x: 0.3, y: 0.2 }, { kind: 'player', x: 0.5, y: 0.5 }] };
  const result = Sequence.compare(before, after);
  assert.equal(result.moved, 1);
  assert.equal(result.added, 1);
  assert.equal(result.removed, 1);
});
