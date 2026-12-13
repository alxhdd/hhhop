/**
 * Tests of what the page needs and no DOM gives: source in the address
 * of a page, the limit of lines, the line of the caret and of a point,
 * the rows a line is repeated in, and the wires of a figure.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { caretLine, CODE_PARAMETER, codeFromQuery, explainLine, figureRows, MAX_LINES, queryForCode, readSheet, rowAt, wirePaths, wirePoints, wireRoom } from '../src/index.mjs';
import type { Fragment, WireGeometry } from '../src/index.mjs';

/** A stretch of a wire between two of its corners. */
type Segment = [[number, number], [number, number]];

/** Returns the stretches of the wire whose corners are `points`. */
function segments(points: ReadonlyArray<[number, number]>): Segment[] {
	return points.slice(1).map((point, index): Segment => [points[index]!, point]);
}

/** Whether two stretches, each upright or level, have a point in common. */
function meet([[ax, ay], [bx, by]]: Segment, [[cx, cy], [dx, dy]]: Segment): boolean {
	const overlap = (a: number, b: number, c: number, d: number): boolean => Math.max(Math.min(a, b), Math.min(c, d)) <= Math.min(Math.max(a, b), Math.max(c, d));
	return overlap(ax, bx, cx, dx) && overlap(ay, by, cy, dy);
}

/** Returns a geometry of `count` fragments as a figure lays it: the fragments `spread` apart from 10, the notes under the room of the wires, `tall` apart. */
function geometry(count: number, spread: number, tall: number, step = 6): WireGeometry {
	const top = 20;
	const anchors = Array.from({ length: count }, (_, index) => 10 + index * spread);
	return {
		anchors,
		top,
		entries: Array.from({ length: count }, (_, index) => top + wireRoom(count, step) + 18 + index * tall),
		edge: Math.max(400, anchors[count - 1] ?? 0),
		step,
	};
}

test('a source goes into a query and comes back as it was', () => {
	const sources = ['struct Item\n\tid ItemId', 'op f(a Map<K, V> = ~ x & y) -> A | B?  // 100% + more', 'żółć 🙂\n\n\t~ prose', ' leading and trailing '];
	for (const source of sources) {
		assert.equal(codeFromQuery(queryForCode(source)), source);
		assert.equal(codeFromQuery(`?${queryForCode(source)}`), source);
		assert.equal(codeFromQuery(`?theme=dark&${queryForCode(source, 'src')}`, 'src'), source);
	}
	assert.equal(queryForCode('struct Item\n\tid ItemId'), 'code=struct+Item%0A%09id+ItemId');
	assert.equal(CODE_PARAMETER, 'code');
});

test('a query without the source gives none', () => {
	assert.equal(codeFromQuery(''), undefined);
	assert.equal(codeFromQuery('?theme=dark'), undefined);
	assert.equal(codeFromQuery('?code='), undefined);
	assert.equal(codeFromQuery('?code=x', 'src'), undefined);
});

test('line ends of a query come back as \\n', () => {
	assert.equal(codeFromQuery('?code=a%0D%0Ab%0Dc%0Ad'), 'a\nb\nc\nd');
});

test('a source within the limit is explained whole', () => {
	const sheet = readSheet('struct Item\n\tid ItemId\n');
	assert.deepEqual(sheet.lines.map((line) => line.role), ['struct', 'field', 'blank']);
	assert.deepEqual(sheet.excess, []);
	assert.equal(MAX_LINES, 100);
	const full = readSheet(Array.from({ length: MAX_LINES }, (_, index) => `type T${index} string`).join('\n'));
	assert.equal(full.lines.length, MAX_LINES);
	assert.deepEqual(full.excess, []);
});

test('lines past the limit are kept, but not explained', () => {
	const lines = Array.from({ length: MAX_LINES + 3 }, (_, index) => `type T${index} string`);
	const sheet = readSheet(lines.join('\n'));
	assert.equal(sheet.lines.length, MAX_LINES);
	assert.equal(sheet.lines[MAX_LINES - 1]?.number, MAX_LINES);
	assert.deepEqual(sheet.excess, lines.slice(MAX_LINES));
	const short = readSheet('struct Item\n\tid ItemId\n\tamount integer', 2);
	assert.deepEqual(short.lines.map((line) => line.role), ['struct', 'field']);
	assert.deepEqual(short.excess, ['\tamount integer']);
});

test('the line of the caret', () => {
	const text = 'ab\ncd\n\nef';
	assert.equal(caretLine(text, 0), 0);
	assert.equal(caretLine(text, 2), 0);
	assert.equal(caretLine(text, 3), 1);
	assert.equal(caretLine(text, 6), 2);
	assert.equal(caretLine(text, 7), 3);
	assert.equal(caretLine(text, 99), 3);
	assert.equal(caretLine(text, -1), 0);
	assert.equal(caretLine('', 0), 0);
});

test('the row of a point', () => {
	assert.equal(rowAt(0, 21, 3), 0);
	assert.equal(rowAt(20.9, 21, 3), 0);
	assert.equal(rowAt(21, 21, 3), 1);
	assert.equal(rowAt(62.9, 21, 3), 2);
	assert.equal(rowAt(63, 21, 3), undefined);
	assert.equal(rowAt(-1, 21, 3), undefined);
	assert.equal(rowAt(5, 0, 3), undefined);
	assert.equal(rowAt(5, 21, 0), undefined);
});

test('a wire runs from under its fragment to the edge of its note', () => {
	const figure = geometry(3, 40, 60);
	const wires = wirePoints(figure);
	assert.equal(wires.length, 3);
	wires.forEach((points, index) => {
		assert.deepEqual(points[0], [figure.anchors[index], figure.top]);
		assert.deepEqual(points[points.length - 1], [figure.edge, figure.entries[index]]);
		for (const [[ax, ay], [bx, by]] of segments(points)) assert.ok(ax === bx || ay === by, 'a stretch is upright or level');
	});
	assert.equal(wirePaths(figure)[0], 'M10 20 L10 38 L406 38 L406 62 L400 62');
	assert.deepEqual(wirePaths({ anchors: [], top: 0, entries: [], edge: 0, step: 6 }), []);
});

test('the wires stay within the room kept for them', () => {
	const figure = geometry(7, 30, 50);
	const room = wireRoom(7, figure.step);
	for (const points of wirePoints(figure)) {
		for (const [x, y] of points) {
			assert.ok(x <= figure.edge + room, 'no wire runs past the room to the right of the notes');
			assert.ok(y >= figure.top);
		}
		assert.ok(points[1]![1] < figure.top + room, 'every wire turns above the first note');
	}
});

test('no two wires cross', () => {
	for (const [count, spread, tall] of [[2, 40, 60], [5, 12, 40], [12, 30, 44], [20, 9, 70]] as const) {
		const wires = wirePoints(geometry(count, spread, tall)).map(segments);
		wires.forEach((wire, index) => {
			for (const other of wires.slice(index + 1)) {
				for (const stretch of wire) {
					for (const crossing of other) assert.ok(!meet(stretch, crossing), `${count} wires: wire ${index} meets another`);
				}
			}
		});
	}
});

/** Returns the texts of the fragments of `row`, joined. */
function rowText(row: readonly Fragment[]): string {
	return row.map((part) => part.text).join('');
}

/** Width of a text in which every character is 10 wide. */
const tenEach = (text: string): number => text.length * 10;

test('a line that fits is one row, without the whitespace on either end of it', () => {
	const line = explainLine('\t\tname ToolName  // the key', 'struct');
	assert.deepEqual(figureRows(line.fragments, 1000, tenEach, 6).map(rowText), ['name ToolName  // the key']);
	assert.deepEqual(figureRows(explainLine('\tname ToolName   ', 'struct').fragments, 1000, tenEach, 6).map(rowText), ['name ToolName']);
	assert.deepEqual(figureRows(explainLine('\t  ').fragments, 1000, tenEach, 6), []);
	assert.deepEqual(figureRows([], 1000, tenEach, 6), []);
});

test('a line wider than the panel is repeated in rows that fit', () => {
	const line = explainLine('op prepare(request ToolCall, strict bool = false) -> Invocation on fail InvalidInput | InvalidBatch');
	const noted = line.fragments.filter((part) => part.kind !== 'space');
	for (const width of [1200, 600, 400, 250, 120]) {
		const rows = figureRows(line.fragments, width, tenEach, 6);
		assert.deepEqual(rows.flat().filter((part) => part.kind !== 'space'), noted, `at ${width}: every fragment is in a row, in order`);
		for (const row of rows) {
			const count = row.filter((part) => part.kind !== 'space').length;
			assert.ok(count > 0);
			assert.notEqual(row[0]?.kind, 'space');
			assert.notEqual(row[row.length - 1]?.kind, 'space');
			if (count > 1) assert.ok(tenEach(rowText(row)) + wireRoom(count, 6) <= width, `at ${width}: "${rowText(row)}" fits with its wires`);
		}
	}
	assert.equal(figureRows(line.fragments, 1200, tenEach, 6).length, 1);
	assert.ok(figureRows(line.fragments, 400, tenEach, 6).length > 1);
});

test('a fragment wider than the panel has a row to itself', () => {
	const line = explainLine('\t~ a sentence of prose that is far longer than the panel is wide', 'requires');
	const rows = figureRows(line.fragments, 200, tenEach, 6);
	assert.deepEqual(rows.map(rowText), ['~', 'a sentence of prose that is far longer than the panel is wide']);
});
