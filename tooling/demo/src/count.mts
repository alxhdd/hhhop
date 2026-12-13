/**
 * Counting what steps did: how many lines they touched in the `source`
 * panes and how many in the `derived` ones, and how many lines carry
 * each mark of the legend. Nothing here touches the DOM.
 */

import { panesOn } from './sides.mjs';
import type { LineCount, MarkCount, PaneState, Scenario } from './types.mjs';

/** Tells whether a line with the content `text` is counted: a blank one is not. */
function isCounted(text: string): boolean {
	return text.trim() !== '';
}

/** Returns how many lines the last step touched in `pane`: inserted, changed in place or removed. */
function touched(pane: PaneState): number {
	const ids = new Set([...pane.inserted, ...pane.changed]);
	const present = pane.lines.filter((line) => ids.has(line.id) && isCounted(line.text)).length;
	return present + pane.removed.filter((line) => isCounted(line.text)).length;
}

/**
 * Counts the lines touched by the last step of each of `states`; every
 * one of them is the panes of `scenario` after one step. The `source`
 * panes are counted apart from the `derived` ones.
 */
export function countLines(scenario: Scenario, states: readonly (readonly PaneState[])[]): LineCount {
	const sources = new Set(panesOn(scenario, 'source'));
	let source = 0;
	let derived = 0;
	const sourcePanes = new Set<string>();
	const derivedPanes = new Set<string>();
	for (const state of states) {
		for (const pane of state) {
			const lines = touched(pane);
			if (lines === 0) continue;
			if (sources.has(pane.id)) {
				source += lines;
				sourcePanes.add(pane.id);
			} else {
				derived += lines;
				derivedPanes.add(pane.id);
			}
		}
	}
	return { source, sourcePanes: sourcePanes.size, derived, derivedPanes: derivedPanes.size };
}

/**
 * Counts, for every mark of the legend of `scenario` and in its order,
 * the lines of `panes` that carry the mark. A scenario without a
 * legend gives an empty list.
 */
export function countMarks(scenario: Scenario, panes: readonly PaneState[]): MarkCount[] {
	return Object.entries(scenario.marks ?? {}).map(([id, spec]) => ({
		id,
		label: spec.label,
		lines: panes.reduce((sum, pane) => sum + pane.lines.filter((line) => line.marks.includes(id)).length, 0),
	}));
}
