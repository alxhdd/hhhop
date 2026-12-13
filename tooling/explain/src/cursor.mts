/**
 * Reading a text from left to right into fragments. Every character is
 * taken exactly once, so the texts of the fragments, joined, always
 * give back the text that was read.
 */

import type { Entry, Fragment, FragmentKind } from './types.mjs';

/** Whitespace at the start of a text. */
const LEADING_SPACE = /^\s+/;

/** Builds a fragment; `entry` gives its explanation and is left out for whitespace and unrecognised text. */
export function fragment(text: string, kind: FragmentKind, entry?: Entry): Fragment {
	return entry ? { text, kind, explanation: entry.explanation, spec: entry.spec } : { text, kind };
}

/** A position in a text, and the fragments read up to it. */
export class Cursor {
	/** The text being read. */
	private readonly text: string;
	/** The fragments read so far, in order. */
	private readonly read: Fragment[] = [];
	/** Number of characters read so far. */
	private position = 0;

	/** Starts reading `text` at its first character. */
	public constructor(text: string) {
		this.text = text;
	}

	/** What is still to be read. */
	public get rest(): string {
		return this.text.slice(this.position);
	}

	/** Whether everything has been read. */
	public get done(): boolean {
		return this.position >= this.text.length;
	}

	/** Returns what `pattern`, which is anchored with `^`, matches at the position, or `undefined`; nothing is read. */
	public peek(pattern: RegExp): string | undefined {
		return pattern.exec(this.rest)?.[0];
	}

	/** Reads the next `length` characters as one fragment and returns them; zero characters make no fragment. */
	public take(length: number, kind: FragmentKind, entry?: Entry): string {
		const text = this.text.slice(this.position, this.position + length);
		if (text === '') return text;
		this.position += text.length;
		const last = this.read[this.read.length - 1];
		if (kind === 'unknown' && last?.kind === 'unknown') last.text += text;
		else this.read.push(fragment(text, kind, entry));
		return text;
	}

	/** Reads the whitespace at the position, if there is any, as a `space` fragment. */
	public space(): void {
		this.take(this.peek(LEADING_SPACE)?.length ?? 0, 'space');
	}

	/** Reads the next `length` characters as one fragment, with the whitespace on either end of them as `space` fragments. */
	public takePadded(length: number, kind: FragmentKind, entry?: Entry): void {
		const text = this.text.slice(this.position, this.position + length);
		const core = text.trim();
		const leading = text.length - text.trimStart().length;
		this.take(leading, 'space');
		this.take(core.length, kind, entry);
		this.take(text.length - leading - core.length, 'space');
	}

	/** Lets `reader` read the next `length` characters with a cursor of their own; what it leaves unread is not recognised. */
	public within(length: number, reader: (cursor: Cursor) => void): void {
		const inner = new Cursor(this.text.slice(this.position, this.position + length));
		reader(inner);
		this.append(inner.finish());
	}

	/** Reads the fragments `parts`, which stand next in the text, as they are. */
	public append(parts: readonly Fragment[]): void {
		for (const part of parts) this.take(part.text.length, part.kind, part.explanation !== undefined && part.spec !== undefined ? { explanation: part.explanation, spec: part.spec } : undefined);
	}

	/** Reads what is left as not recognised, the whitespace on either end of it apart, and returns all fragments. */
	public finish(): Fragment[] {
		this.takePadded(this.text.length - this.position, 'unknown');
		return this.read;
	}
}
