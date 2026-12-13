/**
 * Explaining a whole source: every line is read as a line of its
 * owner, the nearest line above it with less indentation (§3.1).
 */

import { explainLine, opaqueLine } from './line.mjs';
import type { ExplainedLine, LineExplanation, OwnerKind } from './types.mjs';

/** The end of a line, in any of its three spellings. */
const LINE_END = /\r\n|\n|\r/;
/** The indentation of a line: tabs and spaces at its start. */
const INDENT = /^[\t ]*/;
/** What opens and closes a fence. */
const FENCE = '```';

/** Whether `body`, a line without its indentation, opens a fence of several lines: it starts with the backticks and does not close them (§3.4). */
function opensFence(body: string): boolean {
	return body.startsWith(FENCE) && !body.slice(FENCE.length).includes(FENCE);
}

/**
 * Explains the hhhop source `source` line by line. The result has one
 * entry for every line, blank ones included, and the texts of the
 * fragments of an entry, joined, give its line. A fence of several
 * lines is not read: inside it all rules of the notation are
 * suspended, so its lines are not recognised.
 */
export function explain(source: string): ExplainedLine[] {
	/** The lines that own the current one, the outermost first, with the indentation of each. */
	const owners: Array<{ indent: number; opens: OwnerKind }> = [];
	let inFence = false;
	return source.split(LINE_END).map((line, index): ExplainedLine => {
		const indent = INDENT.exec(line)?.[0].length ?? 0;
		const body = line.slice(indent);
		let read: LineExplanation;
		if (inFence) {
			read = opaqueLine(line);
			if (body.trim() === FENCE) inFence = false;
		} else if (opensFence(body)) {
			read = opaqueLine(line);
			inFence = true;
		} else {
			let depth = owners.length;
			while (depth > 0 && owners[depth - 1]!.indent >= indent) depth--;
			read = explainLine(line, owners[depth - 1]?.opens ?? 'root');
			// A blank line and a comment own nothing and end nothing, wherever they stand.
			if (read.role !== 'blank' && read.role !== 'comment') {
				owners.length = depth;
				owners.push({ indent, opens: read.opens });
			}
		}
		return { number: index + 1, role: read.role, fragments: read.fragments };
	});
}
