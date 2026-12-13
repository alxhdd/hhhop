/**
 * The sides of a presentation: which panes hold what the author writes
 * and which hold what follows from it. Nothing here touches the DOM.
 */

import type { PaneSide, PaneSpec, Scenario } from './types.mjs';

/** Returns the side of `pane`, which stands at `index` in the list of its scenario: the one it names, or else `source` for the first pane and `derived` for any other. */
export function sideOf(pane: Pick<PaneSpec, 'side'>, index: number): PaneSide {
	return pane.side ?? (index === 0 ? 'source' : 'derived');
}

/** Returns the ids of the panes of `scenario` that stand on `side`, in display order. */
export function panesOn(scenario: Scenario, side: PaneSide): string[] {
	return scenario.panes.filter((pane, index) => sideOf(pane, index) === side).map((pane) => pane.id);
}
