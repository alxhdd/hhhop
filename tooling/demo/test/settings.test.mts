/**
 * Tests of the settings of a stage: what a browser kept is read back,
 * and what is not a setting is left out.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatSettings, MAX_TEXT_SIZE, MIN_TEXT_SIZE, parseSettings, SPEEDS, TEXT_SIZES, textSizeOf } from '../src/index.mjs';

test('settings that were kept are read back as they were', () => {
	assert.deepEqual(parseSettings(formatSettings({ speed: 1.5, motion: false, text: 1.2 })), { speed: 1.5, motion: false, text: 1.2 });
	assert.deepEqual(parseSettings(formatSettings({ motion: true })), { motion: true });
	assert.deepEqual(parseSettings(formatSettings({})), {});
});

test('text that is not settings gives none', () => {
	for (const stored of [null, undefined, '', 'fast', '[]', '7', 'null']) assert.deepEqual(parseSettings(stored), {});
});

test('a field that is not what a setting may be is left out, and a number out of range is brought into it', () => {
	assert.deepEqual(parseSettings('{"speed":"2","motion":"off","text":null,"theme":"light"}'), {});
	assert.deepEqual(parseSettings('{"speed":0,"text":-1,"motion":true}'), { motion: true });
	assert.deepEqual(parseSettings('{"speed":1000,"text":1000}'), { speed: 10, text: MAX_TEXT_SIZE });
	assert.deepEqual(parseSettings('{"speed":0.001,"text":0.001}'), { speed: 0.1, text: MIN_TEXT_SIZE });
});

test('the text size is a number above zero, kept in its range; anything else is the usual size', () => {
	assert.equal(textSizeOf(1.2), 1.2);
	assert.equal(textSizeOf(0.1), MIN_TEXT_SIZE);
	assert.equal(textSizeOf(9), MAX_TEXT_SIZE);
	for (const value of [0, -1, NaN, Infinity, '1.2', null, undefined]) assert.equal(textSizeOf(value), 1);
});

test('the usual pace and the usual text size are among those a stage offers', () => {
	assert.ok(SPEEDS.includes(1));
	assert.ok(TEXT_SIZES.includes(1));
});
