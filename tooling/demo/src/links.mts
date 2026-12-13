/**
 * Links between lines: which lines a line was made from and which
 * lines were made from it. Nothing here touches the DOM.
 */

import type { PaneState } from './types.mjs';

/**
 * Returns, for every line that has a link, the ids of the lines linked
 * to it: its origins and the lines that name it as an origin, in the
 * order the panes show them. A line without links has no entry.
 */
export function linkMap(panes: readonly PaneState[]): Map<string, string[]> {
	const linked = new Map<string, Set<string>>();
	/** Records that the line `id` is linked to the line `other`. */
	const add = (id: string, other: string): void => {
		const set = linked.get(id) ?? new Set<string>();
		set.add(other);
		linked.set(id, set);
	};
	const order: string[] = [];
	for (const pane of panes) {
		for (const line of pane.lines) {
			order.push(line.id);
			for (const origin of line.from) {
				if (origin === line.id) continue;
				add(line.id, origin);
				add(origin, line.id);
			}
		}
	}
	const links = new Map<string, string[]>();
	for (const id of order) {
		const set = linked.get(id);
		if (set) links.set(id, order.filter((other) => set.has(other)));
	}
	return links;
}
