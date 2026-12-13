/**
 * The wires of a figure: one from every fragment of the repeated line
 * to its note, drawn so that no two of them cross.
 *
 * The notes stand under the line in the order of the fragments, and
 * the wires run to them down the right side. A wire drops from its
 * fragment, turns right, runs past the edge of the notes, drops again
 * and turns back left into its note. The wire of the leftmost fragment
 * drops deepest before it turns and comes down nearest to the notes;
 * every fragment to the right of it turns higher and comes down
 * farther out. So a wire that runs to the right passes under every
 * turn of the wires that start to its right, and a wire that comes
 * down has all the notes above its own behind lanes that end sooner.
 */

import type { WireGeometry } from './types.mjs';

/** Returns the room `count` wires, `step` apart, take up: under the repeated line, and to the right of the notes. */
export function wireRoom(count: number, step: number): number {
	return (count + 1) * step;
}

/**
 * Returns the corners of the wire of every fragment, as points
 * `[x, y]` from its start under the fragment to its end at the note.
 */
export function wirePoints(geometry: WireGeometry): Array<Array<[number, number]>> {
	const count = geometry.anchors.length;
	return geometry.anchors.map((anchor, index): Array<[number, number]> => {
		const turn = geometry.top + (count - index) * geometry.step;
		const lane = geometry.edge + (index + 1) * geometry.step;
		const entry = geometry.entries[index] ?? turn;
		return [[anchor, geometry.top], [anchor, turn], [lane, turn], [lane, entry], [geometry.edge, entry]];
	});
}

/** Returns the wire of every fragment as the `d` of an SVG path. */
export function wirePaths(geometry: WireGeometry): string[] {
	return wirePoints(geometry).map((points) => points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`).join(' '));
}
