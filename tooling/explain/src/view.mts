/**
 * The explainer on a page: a field of source that can be edited, and
 * next to it the line that is pointed at, repeated with a note for
 * each of its fragments and a wire from every fragment to its note. A
 * line wider than the panel is repeated in several rows, each a figure
 * with its own notes and wires.
 *
 * The field is a `<textarea>` with clear text that lies over the same
 * text drawn in colours, line by line; lines do not wrap, so a line of
 * the source is a row of the field. The line that is repeated is the
 * one the pointer was last over or the caret was last moved to.
 *
 * This module draws into the light DOM, so the stylesheet of the page
 * styles it, and it loads only in a browser.
 */

import { figureRows } from './rows.mjs';
import { caretLine, MAX_LINES, readSheet, rowAt } from './sheet.mjs';
import { SPEC_VERSION } from './texts.mjs';
import type { ExplainView, Figure, Fragment, FragmentKind, MountOptions, Sheet } from './types.mjs';
import { wirePaths, wireRoom } from './wires.mjs';

/** Namespace of SVG elements. */
const SVG = 'http://www.w3.org/2000/svg';
/** Distance between two neighbouring wires, in CSS pixels. */
const WIRE_STEP = 6;
/** How far under the top of a note its wire enters it at most, in CSS pixels. */
const WIRE_ENTRY = 18;
/** Width kept free at the end of a row of a figure, in CSS pixels, since the width of a text is an estimate. */
const ROW_SLACK = 12;
/** Number of characters a tab is taken for when the width of a text is estimated. */
const TAB_WIDTH = 4;
/** Text whose width gives the width of one character of the repeated line. */
const PROBE = '0000000000';

/** What a note calls the kind of its fragment. */
const KIND_LABELS: Readonly<Record<FragmentKind, string>> = {
	space: 'whitespace',
	keyword: 'keyword',
	name: 'name',
	type: 'type',
	sign: 'sign',
	value: 'value',
	constraint: 'constraint',
	guarantee: 'named guarantee',
	prose: 'prose',
	comment: 'comment',
	unknown: 'not explained',
};

/** Creates an element with a class and, when given, a text. */
function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
	const created = document.createElement(tag);
	created.className = className;
	if (text !== undefined) created.textContent = text;
	return created;
}

/** Returns `text` as nodes: what stands between backticks is code, the rest plain text. */
function withCode(text: string): Node[] {
	return text.split('`').map((piece, index) => (index % 2 === 1 ? element('code', 'explain-code', piece) : document.createTextNode(piece)));
}

/** A mounted explainer: its elements, the source it shows and the line it explains. */
class View implements ExplainView {
	/** How many lines are explained. */
	private readonly limit: number;
	/** The outermost element of the explainer. */
	private readonly root: HTMLDivElement;
	/** The field the source is written in. */
	private readonly input: HTMLTextAreaElement;
	/** The source drawn in colours, a row for every line. */
	private readonly rows: HTMLDivElement;
	/** The numbers of the lines. */
	private readonly numbers: HTMLDivElement;
	/** Says when lines are past the limit. */
	private readonly status: HTMLParagraphElement;
	/** Where the line pointed at is repeated and explained. */
	private readonly panel: HTMLDivElement;
	/** Lays the wires again when a figure changes its size. */
	private readonly resizes: ResizeObserver;
	/** Breaks the repeated line into rows again when the panel changes its width. */
	private readonly widths: ResizeObserver;
	/** Called when the selection of the document changes. */
	private readonly onSelection: () => void;
	/** The source as it was last read. */
	private sheet: Sheet = { lines: [], excess: [] };
	/** Index of the line that is repeated, counted from 0. */
	private active: number | undefined;
	/** Whether the next Tab leaves the field instead of indenting. */
	private tabLeaves = false;
	/** The figures that are shown: one for every row of the repeated line. */
	private figures: Figure[] = [];
	/** Width of the panel for which the repeated line was last broken into rows. */
	private laidWidth = 0;

	/** Draws the explainer into `host`, in place of what stands there. */
	public constructor(host: HTMLElement, options: MountOptions) {
		this.limit = options.limit ?? MAX_LINES;
		this.root = element('div', 'explain');
		this.numbers = element('div', 'explain-numbers');
		this.numbers.setAttribute('aria-hidden', 'true');
		this.rows = element('div', 'explain-rows');
		this.rows.setAttribute('aria-hidden', 'true');
		this.input = element('textarea', 'explain-input');
		this.input.spellcheck = false;
		this.input.wrap = 'off';
		this.input.autocapitalize = 'off';
		this.input.setAttribute('autocomplete', 'off');
		this.input.setAttribute('aria-label', 'hhhop source');
		this.input.placeholder = 'Write or paste hhhop here.';
		this.input.value = (options.code ?? '').replace(/\r\n?/g, '\n');
		this.status = element('p', 'explain-status');
		this.status.setAttribute('role', 'status');
		this.panel = element('div', 'explain-panel');
		this.panel.setAttribute('role', 'region');
		this.panel.setAttribute('aria-label', 'Explanation of the line');

		const sheet = element('div', 'explain-sheet');
		sheet.append(this.rows, this.input);
		const scroll = element('div', 'explain-scroll');
		scroll.append(sheet);
		const editor = element('div', 'explain-editor');
		editor.append(this.numbers, scroll);
		const hint = element('p', 'explain-keys', 'Tab indents. Press Escape, then Tab, to leave the field.');
		hint.id = `explain-keys-${Math.random().toString(36).slice(2)}`;
		this.input.setAttribute('aria-describedby', hint.id);
		const source = element('div', 'explain-source');
		source.append(editor, this.status, hint);
		this.root.append(source, this.panel);

		sheet.addEventListener('pointermove', (event) => this.point(event.clientY));
		this.input.addEventListener('input', () => {
			this.tabLeaves = false;
			this.read();
			this.followCaret();
		});
		this.input.addEventListener('keydown', (event) => this.key(event));
		this.input.addEventListener('keyup', () => this.followCaret());
		this.input.addEventListener('click', () => this.followCaret());
		this.input.addEventListener('blur', () => {
			this.tabLeaves = false;
		});
		this.onSelection = (): void => this.followCaret();
		document.addEventListener('selectionchange', this.onSelection);
		this.resizes = new ResizeObserver(() => this.drawWires());
		this.widths = new ResizeObserver(() => {
			if (this.panel.clientWidth !== this.laidWidth) this.show();
		});

		host.replaceChildren(this.root);
		this.widths.observe(this.panel);
		this.read();
		this.activate(this.sheet.lines.findIndex((line) => line.role !== 'blank'));
	}

	/** The source that stands in the field. */
	public get code(): string {
		return this.input.value;
	}

	/** Puts `code` in the field in place of what stands there. */
	public setCode(code: string): void {
		this.input.value = code.replace(/\r\n?/g, '\n');
		this.read();
		this.activate(this.sheet.lines.findIndex((line) => line.role !== 'blank'));
	}

	/** Takes the explainer off the page: its elements and everything that listens for it. */
	public destroy(): void {
		document.removeEventListener('selectionchange', this.onSelection);
		this.resizes.disconnect();
		this.widths.disconnect();
		this.root.remove();
	}

	/** Reads the source of the field again and draws it: the rows, the numbers, the word on the limit and the panel. */
	private read(): void {
		this.sheet = readSheet(this.input.value, this.limit);
		const rows = this.sheet.lines.map((line) => {
			const row = element('div', 'explain-row');
			for (const part of line.fragments) {
				if (part.kind === 'space') {
					row.append(part.text);
					continue;
				}
				const span = element('span', 'explain-token', part.text);
				span.dataset['kind'] = part.kind;
				row.append(span);
			}
			return row;
		});
		const excess = this.sheet.excess.map((text) => element('div', 'explain-row is-excess', text));
		this.rows.replaceChildren(...rows, ...excess);
		this.numbers.replaceChildren(...[...rows, ...excess].map((row, index) => element('div', row.classList.contains('is-excess') ? 'explain-number is-excess' : 'explain-number', String(index + 1))));
		const over = this.sheet.excess.length;
		this.status.textContent = over === 0 ? '' : `Only the first ${this.limit} lines are explained. The ${over === 1 ? 'last line is' : `last ${over} lines are`} shown, but not explained.`;
		this.status.hidden = over === 0;
		const count = this.rows.childElementCount;
		this.active = this.active === undefined || count === 0 ? undefined : Math.min(this.active, count - 1);
		this.show();
	}

	/** Repeats the line the pointer is over, at the height `clientY` of the window. */
	private point(clientY: number): void {
		const first = this.rows.firstElementChild;
		if (first === null) return;
		const row = rowAt(clientY - this.rows.getBoundingClientRect().top, first.getBoundingClientRect().height, this.rows.childElementCount);
		if (row !== undefined) this.activate(row);
	}

	/** Repeats the line the caret is in, when the field has the focus. */
	private followCaret(): void {
		if (document.activeElement !== this.input) return;
		this.activate(caretLine(this.input.value, this.input.selectionStart));
	}

	/** Lets Tab indent: it writes a tab, unless Escape was pressed just before; Shift+Tab always leaves the field. */
	private key(event: KeyboardEvent): void {
		if (event.key === 'Escape') {
			this.tabLeaves = true;
			return;
		}
		if (event.key !== 'Tab' || this.tabLeaves || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
		event.preventDefault();
		// `execCommand` is deprecated, but it alone keeps the step in the undo history of the field.
		if (document.execCommand('insertText', false, '\t')) return;
		this.input.setRangeText('\t', this.input.selectionStart, this.input.selectionEnd, 'end');
		this.read();
		this.followCaret();
	}

	/** Makes the line of index `index` the repeated one; a negative index means none. */
	private activate(index: number): void {
		const next = index < 0 || index >= this.rows.childElementCount ? undefined : index;
		if (next === this.active) return;
		this.active = next;
		this.show();
	}

	/** Marks the repeated line in the field and draws the panel for it. */
	private show(): void {
		for (const list of [this.rows, this.numbers]) {
			Array.from(list.children).forEach((child, index) => child.classList.toggle('is-active', index === this.active));
		}
		this.resizes.disconnect();
		this.figures = [];
		this.laidWidth = this.panel.clientWidth;
		if (this.active === undefined) {
			this.panel.replaceChildren(element('p', 'explain-hint', 'Point at a line of the source, or move the caret to it, and the line is explained here.'));
			return;
		}
		const caption = element('p', 'explain-caption', `Line ${this.active + 1}`);
		const line = this.sheet.lines[this.active];
		if (line === undefined) {
			this.panel.replaceChildren(caption, element('p', 'explain-hint', `This line is past the limit of ${this.limit} lines, so it is not explained.`));
			return;
		}
		// The probe stands in the panel as a row of a figure does, so it measures the font the rows will have.
		const probe = element('div', 'explain-figure-line', PROBE);
		probe.style.width = 'max-content';
		this.panel.replaceChildren(caption, probe);
		const character = probe.getBoundingClientRect().width / PROBE.length;
		const style = getComputedStyle(this.panel);
		const width = this.panel.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - ROW_SLACK;
		const rows = figureRows(line.fragments, width, (text) => Array.from(text.replace(/\t/g, ' '.repeat(TAB_WIDTH))).length * character, WIRE_STEP);
		if (rows.length === 0) {
			this.panel.replaceChildren(caption, element('p', 'explain-hint', 'This line is blank.'));
			return;
		}
		let first = 0;
		this.figures = rows.map((row, index) => {
			const figure = this.drawFigure(row, first, index > 0);
			first += figure.parts.length;
			return figure;
		});
		this.panel.replaceChildren(caption, ...this.figures.map((figure) => figure.root));
		this.drawWires();
		for (const figure of this.figures) this.resizes.observe(figure.root);
	}

	/**
	 * Builds the figure of one row of the repeated line: the row, a note
	 * for each of its fragments, and the wires between them, not yet
	 * laid. `first` is the number of fragments in the rows before it,
	 * and `continued` says that the row is not the first of its line.
	 */
	private drawFigure(fragments: readonly Fragment[], first: number, continued: boolean): Figure {
		const root = element('div', continued ? 'explain-figure is-continued' : 'explain-figure');
		const repeated = element('div', 'explain-figure-line');
		const list = element('ol', 'explain-notes');
		const drawing = document.createElementNS(SVG, 'svg');
		drawing.setAttribute('class', 'explain-wires');
		drawing.setAttribute('aria-hidden', 'true');
		const figure: Figure = { root, list, parts: [], notes: [], wires: [] };
		for (const fragment of fragments) {
			if (fragment.kind === 'space') {
				repeated.append(fragment.text);
				continue;
			}
			const index = first + figure.parts.length;
			const part = element('span', 'explain-part', fragment.text);
			const note = element('li', 'explain-note');
			const head = element('div', 'explain-note-head');
			head.append(element('code', 'explain-note-text', fragment.text), element('span', 'explain-note-kind', KIND_LABELS[fragment.kind]));
			const body = element('p', 'explain-note-body');
			body.append(...withCode(fragment.explanation ?? 'This explainer does not know this fragment yet.'));
			note.append(head, body);
			if (fragment.spec !== undefined) note.append(element('p', 'explain-note-spec', `§${fragment.spec} of the specification, version ${SPEC_VERSION}`));
			const wire = document.createElementNS(SVG, 'path');
			wire.setAttribute('class', 'explain-wire');
			for (const marked of [part, note, wire]) {
				marked.dataset['kind'] = fragment.kind;
				marked.addEventListener('pointerenter', () => this.light(index));
				marked.addEventListener('pointerleave', () => this.light(undefined));
			}
			repeated.append(part);
			list.append(note);
			drawing.append(wire);
			figure.parts.push(part);
			figure.notes.push(note);
			figure.wires.push(wire);
		}
		const room = `${wireRoom(figure.parts.length, WIRE_STEP)}px`;
		repeated.style.paddingRight = room;
		repeated.style.marginBottom = room;
		list.style.marginRight = room;
		root.append(repeated, list, drawing);
		return figure;
	}

	/** Lays the wires of every figure by where its fragments and notes stand now. */
	private drawWires(): void {
		for (const figure of this.figures) {
			const origin = figure.root.getBoundingClientRect();
			const paths = wirePaths({
				anchors: figure.parts.map((part) => {
					const box = part.getBoundingClientRect();
					return Math.round(box.left + box.width / 2 - origin.left) + 0.5;
				}),
				top: Math.round(Math.max(...figure.parts.map((part) => part.getBoundingClientRect().bottom)) - origin.top) + 0.5,
				entries: figure.notes.map((note) => {
					const box = note.getBoundingClientRect();
					return Math.round(box.top + Math.min(box.height / 2, WIRE_ENTRY) - origin.top) + 0.5;
				}),
				edge: Math.round(figure.list.getBoundingClientRect().right - origin.left),
				step: WIRE_STEP,
			});
			figure.wires.forEach((wire, index) => wire.setAttribute('d', paths[index] ?? ''));
		}
	}

	/** Lights the fragment of index `index`, counted through all figures, with its note and its wire, and dims the others; `undefined` lights none. */
	private light(index: number | undefined): void {
		this.panel.classList.toggle('has-lit', index !== undefined);
		let position = 0;
		for (const figure of this.figures) {
			figure.parts.forEach((part, place) => {
				const lit = position + place === index;
				for (const marked of [part, figure.notes[place], figure.wires[place]]) marked?.classList.toggle('is-lit', lit);
			});
			position += figure.parts.length;
		}
	}
}

/**
 * Draws an explainer into `host`, in place of what stands there, and
 * returns it. The field starts with `options.code`.
 */
export function mount(host: HTMLElement, options: MountOptions = {}): ExplainView {
	return new View(host, options);
}
