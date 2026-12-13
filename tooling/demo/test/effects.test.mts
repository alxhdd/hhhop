/**
 * Tests of the text effects: the split of a change, selecting, typing,
 * scrambling, dissolving and the timeline of a redraw.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { changeOf, dissolved, erased, picked, scrambled, settleTimes, TONES, typed } from '../src/effects.mjs';
import { MAX_SPEED, MIN_SPEED, planReveal, speedOf } from '../src/reveal.mjs';
import type { Segment } from '../src/index.mjs';

/** Returns the characters `segments` show, whatever their kind. */
function textOf(segments: Segment[]): string {
	return segments.map((segment) => segment.text).join('');
}

test('a change is split into what stays at both ends and what differs', () => {
	assert.deepEqual(changeOf('\top add(id string)', '\top add(id ItemId)'), { head: '\top add(id ', old: 'string', fresh: 'ItemId', tail: ')' });
	assert.deepEqual(changeOf('same', 'same'), { head: 'same', old: '', fresh: '', tail: '' });
	assert.deepEqual(changeOf('aaa', 'aa'), { head: 'aa', old: 'a', fresh: '', tail: '' });
});

test('the indentation of a new stretch is not part of the change', () => {
	assert.deepEqual(changeOf('', '\tmaxLen 10'), { head: '\t', old: '', fresh: 'maxLen 10', tail: '' });
	assert.deepEqual(changeOf('return', 'return { ok: true }'), { head: 'return ', old: '', fresh: '{ ok: true }', tail: '' });
});

test('the old stretch is selected from its start, then the new one is written behind the caret', () => {
	const change = changeOf('add(id string)', 'add(id ItemId)');
	assert.deepEqual(picked(change, 0, true), [{ kind: 'text', text: 'add(id ' }, { kind: 'caret', text: '' }, { kind: 'text', text: 'string)' }]);
	assert.deepEqual(picked(change, 4, true), [
		{ kind: 'text', text: 'add(id ' },
		{ kind: 'selected', text: 'stri' },
		{ kind: 'caret', text: '' },
		{ kind: 'text', text: 'ng)' },
	]);
	assert.deepEqual(picked(change, 6, false), [{ kind: 'text', text: 'add(id ' }, { kind: 'selected', text: 'string' }, { kind: 'text', text: ')' }]);
	assert.deepEqual(typed(change, 0, true), [
		{ kind: 'text', text: 'add(id ' },
		{ kind: 'caret', text: '' },
		{ kind: 'pending', text: 'ItemId' },
		{ kind: 'text', text: ')' },
	]);
	assert.deepEqual(typed(change, 2, true), [
		{ kind: 'text', text: 'add(id It' },
		{ kind: 'caret', text: '' },
		{ kind: 'pending', text: 'emId' },
		{ kind: 'text', text: ')' },
	]);
	assert.deepEqual(typed(change, 6, false), [{ kind: 'text', text: 'add(id ItemId)' }]);
});

test('a line not typed yet takes its room unseen', () => {
	assert.deepEqual(typed(changeOf('', '\tmaxLen 10'), 0, false), [{ kind: 'text', text: '\t' }, { kind: 'pending', text: 'maxLen 10' }]);
});

test('a scramble keeps the shape of the line and ends at the new content', () => {
	const change = changeOf('', "\tif (x > 10) throw new Error('no')");
	const times = settleTimes(change.fresh, () => 0.5);
	assert.equal(times.length, change.fresh.length);
	assert.ok(times.every((time, index) => time >= 0.3 && time <= 1 && time >= (times[index - 1] ?? 0)));

	const start = scrambled(change, times, 0, () => 0);
	assert.equal(textOf(start), "\taa (a > aa) aaaaa aaa aaaaa('aa')");
	assert.ok(start.some((segment) => segment.kind === 'flux'));

	const middle = scrambled(change, times, 0.65, () => 0);
	assert.ok(textOf(middle).startsWith('\tif (x > 10) throw'));
	assert.ok(middle.some((segment) => segment.kind === 'flux'));

	assert.deepEqual(scrambled(change, times, 1, () => 0), [{ kind: 'text', text: "\tif (x > 10) throw new Error('no')" }]);
});

test('a whole line that goes from a typed pane is shown as it was, then selected', () => {
	assert.deepEqual(erased('error TooMuch', false, false), [{ kind: 'text', text: 'error TooMuch' }]);
	assert.deepEqual(erased('error TooMuch', true, true), [{ kind: 'selected', text: 'error TooMuch' }, { kind: 'caret', text: '' }]);
	assert.deepEqual(erased('', false, false), []);
	assert.deepEqual(erased('', true, false), [{ kind: 'selected', text: ' ' }]);
});

test('a line that goes from a scrambled pane dissolves from its end', () => {
	const text = '\treturn { ok: true }';
	const times = settleTimes(text, () => 0.5);
	assert.deepEqual(dissolved(text, times, 0, () => 0), [{ kind: 'text', text }]);
	assert.equal(textOf(dissolved(text, times, 0.4, () => 0)), '\treturn { aa: aaaa }');
	assert.equal(textOf(dissolved(text, times, 1, () => 0)), '\taaaaaa { aa: aaaa }');
});

test('typed lines follow one another and scrambled lines overlap', () => {
	const items = [
		{ id: 'a', from: '', to: 'abcde' },
		{ id: 'b', from: 'same', to: 'same' },
		{ id: 'c', from: 'x1', to: 'x2' },
	];
	const [firstTyped, secondTyped, ...moreTyped] = planReveal('type', items, () => 0);
	assert.ok(firstTyped && secondTyped);
	assert.deepEqual(moreTyped, []);
	assert.deepEqual([firstTyped.id, secondTyped.id], ['a', 'c']);
	assert.ok(firstTyped.start > 0 && firstTyped.end > firstTyped.start);
	assert.ok(secondTyped.start > firstTyped.end);

	const [firstScrambled, secondScrambled] = planReveal('scramble', items, () => 0);
	assert.ok(firstScrambled && secondScrambled);
	assert.ok(secondScrambled.start > firstScrambled.start && secondScrambled.start < firstScrambled.end);
	assert.equal(firstScrambled.times.length, 5);
});

test('a stretch that goes is selected first and deleted at one moment', () => {
	const [trimmed, replaced] = planReveal('type', [{ id: 'trimmed', from: 'add() -> void', to: 'add()' }, { id: 'replaced', from: 'x1', to: 'x2' }], () => 0);
	assert.ok(trimmed && replaced);
	assert.ok(trimmed.cut > trimmed.start);
	assert.equal(trimmed.end, trimmed.cut);
	assert.ok(replaced.start > trimmed.end && replaced.cut > replaced.start && replaced.end > replaced.cut);

	const [added] = planReveal('type', [{ id: 'added', from: '', to: 'abc' }], () => 0);
	assert.equal(added?.cut, added?.start);
});

test('whole lines that go together are selected one after another and deleted together', () => {
	const items = [
		{ id: 'a', from: 'error TooMuch', to: '', removed: true },
		{ id: 'b', from: '', to: '', removed: true, joined: true },
		{ id: 'c', from: '\t~ too much', to: '', removed: true, joined: true },
		{ id: 'd', from: 'apart', to: '', removed: true },
	];
	const [a, b, c, d] = planReveal('type', items, () => 0);
	assert.ok(a && b && c && d);
	assert.ok(a.start < b.start && b.start < c.start);
	assert.ok(c.start < a.end);
	assert.deepEqual([a.end, b.end], [c.end, c.end]);
	assert.ok(d.start > c.end);

	const [gone, blank] = planReveal('scramble', items, () => 0);
	assert.equal(gone?.times.length, 13);
	assert.deepEqual(blank?.times, []);
});

test('a lot of typing is sped up to fit the limit', () => {
	const [long] = planReveal('type', [{ id: 'long', from: '', to: 'x'.repeat(500) }], () => 0);
	assert.ok(long);
	assert.equal(long.end - long.start, 2000);
});

test('the pace is a number above zero, kept in its range; anything else is the usual pace', () => {
	assert.equal(speedOf(0.5), 0.5);
	assert.equal(speedOf('0.5'), 0.5);
	assert.equal(speedOf(' 2 '), 2);
	assert.equal(speedOf(1e-9), MIN_SPEED);
	assert.equal(speedOf('1000'), MAX_SPEED);
	for (const value of [undefined, null, '', ' ', 'fast', '0', 0, -1, NaN, Infinity]) assert.equal(speedOf(value), 1);
});

test('while a line settles its new stretch is coloured, and once it has settled nothing is', () => {
	const change = changeOf('if (count >= 50) fail()', 'if (count >= MAX_ITEMS) fail()');
	const times = settleTimes(change.fresh, () => 0.5);
	/** Returns numbers that go round 0, 0.2, 0.4, 0.6 and 0.8, so that neighbours differ. */
	const cycle = (): (() => number) => {
		let calls = 0;
		return () => (calls++ % 5) / 5;
	};

	const start = scrambled(change, times, 0, cycle());
	assert.deepEqual(start[0], { kind: 'text', text: 'if (count >= ' });
	assert.deepEqual(start[start.length - 1], { kind: 'text', text: ') fail()' });
	const coloured = start.slice(1, -1);
	assert.equal(textOf(coloured).length, 'MAX_ITEMS'.length);
	assert.ok(coloured.every((segment) => (segment.kind === 'flux' || segment.kind === 'fresh') && Number.isInteger(segment.tone) && (segment.tone ?? -1) >= 0 && (segment.tone ?? TONES) < TONES));
	// The underscore is not scrambled: it shows as itself, coloured.
	assert.ok(coloured.some((segment) => segment.kind === 'fresh' && segment.text === '_'));
	assert.ok(new Set(coloured.map((segment) => segment.tone)).size > 1);

	// Late in the scramble every character has settled and is still coloured.
	const late = scrambled(change, times, 0.99, cycle()).slice(1, -1);
	assert.equal(textOf(late), 'MAX_ITEMS');
	assert.ok(late.every((segment) => segment.kind === 'fresh' && segment.tone !== undefined));

	assert.deepEqual(scrambled(change, times, 1, cycle()), [{ kind: 'text', text: 'if (count >= MAX_ITEMS) fail()' }]);
});

test('blank characters of a new stretch are not coloured, and a line that goes is coloured where it dissolves', () => {
	const change = changeOf('', 'a b');
	assert.deepEqual(scrambled(change, [0, 0, 0], 0.5, () => 0.5), [
		{ kind: 'fresh', text: 'a', tone: 3 },
		{ kind: 'text', text: ' ' },
		{ kind: 'fresh', text: 'b', tone: 3 },
	]);
	const text = 'ok: true';
	const gone = dissolved(text, settleTimes(text, () => 0.5), 1, () => 0.5);
	assert.deepEqual(gone.map((segment) => [segment.kind, segment.tone]), [['flux', 3], ['text', undefined], ['flux', 3]]);
});
