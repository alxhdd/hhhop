/**
 * The trail of a presentation: every step of the scenario in one row,
 * each with where it stands relative to the path taken. Nothing here
 * touches the DOM.
 */

import type { Scenario, TrailStop } from './types.mjs';

/** Returns the ids of the steps that can be reached from the step `stepId` by one transition or more. */
function below(scenario: Scenario, stepId: string): Set<string> {
	const found = new Set<string>();
	/** Adds the steps the step `id` leads to and everything below them. */
	const visit = (id: string): void => {
		for (const next of scenario.steps[id]?.next ?? []) {
			if (found.has(next)) continue;
			found.add(next);
			visit(next);
		}
	};
	visit(stepId);
	return found;
}

/**
 * Returns the ids of all steps of `scenario` in the order of the
 * trail: by the number of transitions on the longest way from the
 * start step, and among equals in the order of the document. So the
 * start step is first and a step is always behind the steps that lead
 * to it.
 */
function trailOrder(scenario: Scenario): string[] {
	const ids = Object.keys(scenario.steps);
	// For every step, the steps that lead to it.
	const leading = new Map<string, string[]>();
	for (const id of ids) {
		for (const next of scenario.steps[id]?.next ?? []) leading.set(next, [...(leading.get(next) ?? []), id]);
	}
	const depths = new Map<string, number>();
	/** Returns the number of transitions on the longest way from the start step to the step `id`. */
	const depthOf = (id: string): number => {
		let depth = depths.get(id);
		if (depth === undefined) {
			depth = Math.max(-1, ...(leading.get(id) ?? []).map(depthOf)) + 1;
			depths.set(id, depth);
		}
		return depth;
	};
	return [...ids].sort((one, other) => depthOf(one) - depthOf(other));
}

/**
 * Returns the trail of `scenario` once the steps of `path` are taken:
 * every step of the scenario, the start step first and a step always
 * behind the steps that lead to it. The scenario must come from
 * `parseScenario`.
 */
export function trailOf(scenario: Scenario, path: string[]): TrailStop[] {
	const current = path[path.length - 1] ?? scenario.start;
	const ahead = below(scenario, current);
	return trailOrder(scenario).map((id): TrailStop => {
		const status = id === current ? 'current' : path.includes(id) ? 'taken' : ahead.has(id) ? 'ahead' : 'skipped';
		return { id, name: scenario.steps[id]?.name ?? id, status };
	});
}
