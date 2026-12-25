'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{evaluate}=require('../ballistic-calibration');
const sample=(x,source='measured')=>({character:'A',weapon:'W',source,predicted_x:.5,predicted_y:.5,observed_x:.5+x,observed_y:.5});
test('ballistic calibration separates measured and inferred points',()=>{const r=evaluate([sample(.01),sample(.02),sample(.03),sample(.9,'predicted')],{character:'A',weapon:'W'});assert.equal(r.measured_count,3);assert.equal(r.inferred_count,1);assert.ok(r.mean_residual<.03);assert.match(r.source_policy,/不混入/)});
test('insufficient or malformed measured samples cannot produce a calibration',()=>{assert.equal(evaluate([sample(.01),sample(.02)],{character:'A',weapon:'W'}).status,'insufficient');assert.equal(evaluate([sample(2),sample(.02),sample(.03)],{character:'A',weapon:'W'}).measured_count,2)});
test('high residuals are flagged and never pass advisory gate',()=>{const r=evaluate([sample(.2),sample(.3),sample(.25),sample(.22),sample(.28)],{character:'A',weapon:'W'});assert.equal(r.usable_for_advisory,false);assert.match(r.status,/误差偏高/)});
