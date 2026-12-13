/**
 * DOM view of a presentation: the panes, the current step and the
 * buttons that move between steps. This is the only module of the
 * package that touches the DOM.
 *
 * The view draws every pane anew when its content changes. Appearance
 * belongs to the stylesheet, which keys on the classes and `data-`
 * attributes written here. The only inline style the view sets is the
 * custom property `--demo-shift` of a line: the distance from the place
 * the line had before the redraw, for the stylesheet to slide it from
 * there.
 *
 * After a move forward the first pane is redrawn at once and what
 * changed in it is typed in. When the typing is over, the other panes
 * that are about to change show for a moment that they are being
 * worked on, marked `is-working`; then they are redrawn, and what
 * changed in them settles out of random characters. A line that goes
 * stays in its place, marked `is-removed`, until its pane has shown it
 * going.
 *
 * A tutorial shows the note of the current part in its pane, under the
 * line it is about, with the buttons that lead on: to the next part
 * or, after the last one, to the next steps.
 *
 * The trail, next to the buttons, shows every step of the scenario as
 * a dot. A step on the path behind the current one is a button that
 * returns to it.
 *
 * The legend, under the counter, says what the marks of lines mean
 * and how many lines carry each of them at the moment. A marked line
 * has the meaning of its marks as its hint.
 */

import { loadScenario } from './load.mjs';
import { linkMap } from './links.mjs';
import { Player } from './player.mjs';
import { Reveal } from './reveal.mjs';
import { ScenarioError } from './scenario.mjs';
import type { EffectKind, Line, LineCount, MountOptions, PaneState, PlayOptions, PresentationState, RevealItem, Scenario, Segment, TrailStop } from './types.mjs';

/** Label of the button that goes back one step. */
const BACK_LABEL = 'Back';
/** Label of the button that returns to the start step. */
const RESTART_LABEL = 'Start over';
/** Label of the count of what the current step touched. */
const STEP_COUNT_LABEL = 'This step';
/** Label of the count of what all steps so far touched. */
const TOTAL_COUNT_LABEL = 'So far';
/** Name of the trail, for assistive technology. */
const TRAIL_LABEL = 'Steps';
/** What a button of the trail says in front of the name of its step. */
const BACK_TO_LABEL = 'Back to';
/** What the trail says behind the name of a step that can no longer be reached. */
const SKIPPED_LABEL = 'skipped';
/** Label of the button of a note that shows the next part of the step. */
const NEXT_PART_LABEL = 'Next';
/** Label a pane shows while it is being worked on. */
const WORKING_LABEL = 'AI at work';
/** Time the panes about to change show that they are being worked on, in milliseconds. */
const WORK_DURATION = 900;

/** How many notes were shown so far, in all presentations of the page: the source of their ids. */
let notesShown = 0;

/** Creates an element with the class `className` and, when given, the text `text`. */
function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	node.className = className;
	if (text !== undefined) node.textContent = text;
	return node;
}

/** Returns `count` followed by `noun` in the number it calls for, e.g. `1 line` or `3 lines`. */
function plural(count: number, noun: string): string {
	return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/** Describes `count` in words, e.g. `2 lines in cart.hhhop → 14 lines in 4 files`; `source` is the title of the first pane. */
function describeCount(count: LineCount, source: string): string {
	const derived = count.panes > 0 ? `${plural(count.derived, 'line')} in ${plural(count.panes, 'file')}` : plural(0, 'line');
	return `${plural(count.source, 'line')} in ${source} → ${derived}`;
}

/** Describes `stop` in words, e.g. `Back to: Start`: the text of its dot in the trail. */
function describeStop(stop: TrailStop): string {
	if (stop.status === 'taken') return `${BACK_TO_LABEL}: ${stop.name}`;
	return stop.status === 'skipped' ? `${stop.name} (${SKIPPED_LABEL})` : stop.name;
}

/** Shows one scenario inside a root element and lets the visitor move through its steps. */
export class PresentationView {
	/** The element the presentation lives in. */
	private readonly root: HTMLElement;
	/** Holds the path taken and computes the state. */
	private readonly player: Player;
	/** The outermost element of the presentation. */
	private readonly frame: HTMLElement;
	/** The element holding the lines of each pane, keyed by pane id. */
	private readonly paneBodies = new Map<string, HTMLElement>();
	/** Shows the name of the current step. */
	private readonly stepName: HTMLElement;
	/** Shows the description of the current step. */
	private readonly stepDescription: HTMLElement;
	/** Shows what the current step touched. */
	private readonly stepCount: HTMLElement;
	/** Shows what all steps so far touched. */
	private readonly totalCount: HTMLElement;
	/** Title of the first pane, which the counter names. */
	private readonly sourceTitle: string;
	/** Shows what the marks of lines mean and how many lines carry each. */
	private readonly legend: HTMLElement;
	/** What every mark of the legend means, keyed by mark. */
	private readonly markLabels: Map<string, string>;
	/** Goes back one step. */
	private readonly backButton: HTMLButtonElement;
	/** Returns to the start step. */
	private readonly restartButton: HTMLButtonElement;
	/** Holds one button per step reachable from the current one. */
	private readonly nextButtons: HTMLElement;
	/** Holds one dot per step of the scenario. */
	private readonly trail: HTMLOListElement;
	/** The element of every line shown, keyed by line id. */
	private readonly lineNodes = new Map<string, HTMLElement>();
	/** The content of every line shown, keyed by line id; while a text effect plays, a line may show less than this. */
	private readonly texts = new Map<string, string>();
	/** The text effect that is playing, when one is. */
	private effect: Reveal | undefined;
	/** The timer that ends the moment in which panes show that they are being worked on, while it runs. */
	private working: number | undefined;
	/** Id of the step whose panes have shown that already, so the later parts of the step do not repeat it. */
	private worked: string | undefined;
	/** The note shown, when one is. */
	private note: HTMLElement | undefined;
	/** For every line shown that has links: the ids of the lines linked to it. */
	private links = new Map<string, string[]>();
	/** The elements that carry `is-traced` or `is-linked` at the moment. */
	private marked: HTMLElement[] = [];
	/** Id of the linked line under the pointer. */
	private pointed: string | undefined;
	/** Id of the linked line the keyboard moved the focus to. */
	private focused: string | undefined;
	/** Id of the linked line pinned by a click or a tap. */
	private pinned: string | undefined;
	/** Id of the line whose links are shown at the moment. */
	private traced: string | undefined;

	/** Builds the presentation of `scenario` in `root`, replacing the root's content, and shows the start step. */
	public constructor(root: HTMLElement, scenario: Scenario, options: PlayOptions = {}) {
		this.root = root;
		this.player = new Player(scenario, options);

		this.frame = element('section', 'demo');
		this.frame.dataset['scenario'] = scenario.id;
		const panes = element('div', 'demo-panes');
		for (const pane of scenario.panes) {
			const figure = element('figure', 'demo-pane');
			figure.dataset['pane'] = pane.id;
			figure.dataset['language'] = pane.language;
			const body = element('div', 'demo-lines');
			const title = element('figcaption', 'demo-pane-title', pane.title);
			if (pane !== scenario.panes[0]) {
				// Decoration only: what the pane holds afterwards is what counts.
				const status = element('span', 'demo-pane-status', WORKING_LABEL);
				status.setAttribute('aria-hidden', 'true');
				title.append(status);
			}
			figure.append(title, body);
			panes.append(figure);
			this.paneBodies.set(pane.id, body);
		}
		panes.addEventListener('pointerover', (event) => {
			this.pointed = this.linkedLineAt(event.target);
			this.trace();
		});
		panes.addEventListener('pointerout', (event) => {
			this.pointed = this.linkedLineAt(event.relatedTarget);
			this.trace();
		});
		panes.addEventListener('focusin', (event) => {
			// Only a focus the keyboard moved counts: a click or a tap focuses the line too, and that one is a pin.
			if (!(event.target instanceof Element) || !event.target.matches(':focus-visible')) return;
			this.focused = this.linkedLineAt(event.target);
			this.trace();
			if (this.focused !== undefined) this.follow(this.focused);
		});
		panes.addEventListener('focusout', () => {
			this.focused = undefined;
			this.trace();
		});
		panes.addEventListener('click', (event) => {
			// A click that ends a text selection is not a pin.
			if (document.getSelection()?.isCollapsed === false) return;
			const id = this.linkedLineAt(event.target);
			this.pinned = id === this.pinned ? undefined : id;
			this.trace();
			if (this.pinned !== undefined) this.follow(this.pinned);
		});

		const step = element('div', 'demo-step');
		step.setAttribute('aria-live', 'polite');
		this.stepName = element('p', 'demo-step-name');
		this.stepDescription = element('p', 'demo-step-description');
		const count = element('p', 'demo-count');
		this.stepCount = element('span', 'demo-count-step');
		this.totalCount = element('span', 'demo-count-total');
		this.sourceTitle = scenario.panes[0]?.title ?? '';
		// With a single pane there is nothing for the first one to be compared with.
		count.hidden = scenario.panes.length < 2;
		count.append(this.stepCount, this.totalCount);
		this.legend = element('p', 'demo-legend');
		this.markLabels = new Map(Object.entries(scenario.marks ?? {}).map(([mark, spec]) => [mark, spec.label]));
		this.legend.hidden = this.markLabels.size === 0;
		step.append(this.stepName, this.stepDescription, count, this.legend);

		const controls = element('div', 'demo-controls');
		this.nextButtons = element('div', 'demo-next');
		this.backButton = element('button', 'demo-button demo-back', BACK_LABEL);
		this.restartButton = element('button', 'demo-button demo-restart', RESTART_LABEL);
		this.backButton.type = 'button';
		this.restartButton.type = 'button';
		this.trail = element('ol', 'demo-trail');
		this.trail.setAttribute('aria-label', TRAIL_LABEL);
		controls.append(this.nextButtons, this.backButton, this.restartButton, this.trail);

		this.backButton.addEventListener('click', () => this.move(this.player.back(), false));
		this.restartButton.addEventListener('click', () => this.move(this.player.restart(), false));
		this.nextButtons.addEventListener('click', (event) => {
			const button = event.target instanceof Element ? event.target.closest('button') : null;
			const stepId = button?.dataset['step'];
			if (stepId !== undefined) this.move(this.player.advance(stepId), true);
		});
		this.trail.addEventListener('click', (event) => {
			const button = event.target instanceof Element ? event.target.closest('button') : null;
			const stepId = button?.dataset['step'];
			if (stepId !== undefined) this.move(this.player.backTo(stepId), false);
		});

		// The buttons come first so they stay where they are while the panes below grow and shrink.
		this.frame.append(element('h2', 'demo-title', scenario.title), controls, step, panes);
		const state = this.player.state;
		this.renderStep(state);
		for (const pane of state.panes) this.renderPane(pane, false, false);
		root.replaceChildren(this.frame);
	}

	/**
	 * Shows `state` after a move the visitor made, and keeps the
	 * keyboard focus on a usable button. After a move `forward` the
	 * changes come with text effects, unless the visitor asked for
	 * reduced motion: the first pane is typed in, and when that is
	 * over the other panes show that they are being worked on, change
	 * and settle out of random characters. Any other move shows the
	 * whole state at once. The note of a tutorial part comes as soon as
	 * its pane is drawn.
	 */
	private move(state: PresentationState, forward: boolean): void {
		this.halt();
		this.dismiss();
		if (!forward || this.frame.dataset['step'] !== state.stepId) this.worked = undefined;
		this.renderStep(state);
		const [first, ...rest] = state.panes;
		const part = state.part;
		if (first && forward && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
			// Until their turn the other panes show the state before the move, without the marks of the step before.
			for (const pane of rest) {
				for (const line of this.paneBodies.get(pane.id)?.children ?? []) line.classList.remove('is-inserted', 'is-changed');
			}
			const typed = this.renderPane(first, true, true);
			if (part?.pane === first.id) this.annotate(state);
			this.play('type', typed, () => {
				this.sweep(this.leftovers([first]));
				this.work(state.stepId, rest.filter((pane) => this.differs(pane)), () => {
					const scrambled = rest.flatMap((pane) => this.renderPane(pane, true, true));
					if (part && part.pane !== first.id) this.annotate(state);
					this.play('scramble', scrambled, () => {
						this.sweep(this.leftovers(rest));
						this.paneBodies.get(first.id)?.querySelector('.demo-caret')?.remove();
					});
				});
			});
		} else {
			for (const pane of state.panes) this.renderPane(pane, state.canGoBack, false);
			this.annotate(state);
		}
		// With a note to come, the focus waits for its buttons.
		if (!part) this.refocus();
	}

	/** Stops what the last move left in progress: a text effect, or the moment in which panes show that they are being worked on. */
	private halt(): void {
		this.effect?.stop();
		this.effect = undefined;
		window.clearTimeout(this.working);
		this.working = undefined;
		for (const pane of this.frame.querySelectorAll('.is-working')) pane.classList.remove('is-working');
	}

	/** Tells whether `pane` differs from what its element shows: in its lines or in their content. */
	private differs(pane: PaneState): boolean {
		const shown = [...(this.paneBodies.get(pane.id)?.children ?? [])].flatMap((node) => {
			const id = node instanceof HTMLElement && !node.classList.contains('is-removed') ? node.dataset['line'] : undefined;
			return id === undefined ? [] : [id];
		});
		return shown.length !== pane.lines.length || pane.lines.some((line, index) => shown[index] !== line.id || this.texts.get(line.id) !== line.text);
	}

	/**
	 * Lets `panes`, which are about to change, show for a moment that
	 * they are being worked on, and then calls `done`. With no pane to
	 * change, and when the step `stepId` has shown that already, `done`
	 * is called at once. A moment the next move cuts short never ends.
	 */
	private work(stepId: string, panes: PaneState[], done: () => void): void {
		if (panes.length === 0 || this.worked === stepId) {
			done();
			return;
		}
		this.worked = stepId;
		for (const pane of panes) this.paneBodies.get(pane.id)?.closest('.demo-pane')?.classList.add('is-working');
		this.working = window.setTimeout(() => {
			this.halt();
			done();
		}, WORK_DURATION);
	}

	/** Moves the keyboard focus, when a move took it away, to `preferred` or else to the first usable button. The page does not scroll away from a note. */
	private refocus(preferred?: HTMLElement): void {
		const focused = document.activeElement;
		const lost = !(focused instanceof HTMLElement) || !this.root.contains(focused) || (focused instanceof HTMLButtonElement && focused.disabled);
		if (lost) (preferred ?? this.nextButtons.querySelector('button') ?? this.backButton).focus({ preventScroll: this.note !== undefined });
	}

	/**
	 * Shows the note of the part of `state`, when it has one, in its
	 * pane, which must be drawn already: under the line the note is
	 * about and under the lines that are going from there. The note
	 * carries the buttons that lead on: to the next part or, after the
	 * last one, to the steps reachable from here.
	 */
	private annotate(state: PresentationState): void {
		const part = state.part;
		const body = part ? this.paneBodies.get(part.pane) : undefined;
		if (!part || !body) return;
		const note = element('div', 'demo-note');
		note.setAttribute('role', 'note');
		const text = element('p', 'demo-note-text', part.note);
		text.id = `demo-note-${++notesShown}`;
		/** Builds a button of the note that makes the move `act`. */
		const button = (label: string, act: () => PresentationState): HTMLButtonElement => {
			const node = element('button', 'demo-button demo-forward', label);
			node.type = 'button';
			node.setAttribute('aria-describedby', text.id);
			node.addEventListener('click', () => this.move(act(), true));
			return node;
		};
		const buttons = part.number < part.count
			? [button(NEXT_PART_LABEL, () => this.player.proceed())]
			: state.next.map((next) => button(next.name, () => this.player.advance(next.id)));
		const actions = element('div', 'demo-note-actions');
		actions.append(...buttons, element('span', 'demo-note-progress', `${part.number} / ${part.count}`));
		note.append(text, actions);
		const under = part.after === null ? undefined : this.lineNodes.get(part.after);
		let below = under ? under.nextElementSibling : body.firstElementChild;
		while (below?.classList.contains('is-removed')) below = below.nextElementSibling;
		this.settle(() => body.insertBefore(note, below));
		this.note = note;
		note.scrollIntoView({ block: 'nearest' });
		this.refocus(buttons[0]);
	}

	/** Takes the note shown away. */
	private dismiss(): void {
		const note = this.note;
		if (!note) return;
		this.note = undefined;
		this.settle(() => note.remove());
	}

	/** Plays the text effect `effect` on `items` and calls `done` when it is over; an effect stopped by the next move never ends. */
	private play(effect: EffectKind, items: RevealItem[], done: () => void): void {
		const show = (id: string, segments: Segment[]): void => this.show(id, segments);
		const drop = (ids: string[]): void => this.sweep(ids.flatMap((id) => this.lineNodes.get(id) ?? []));
		const reveal = new Reveal(effect, items, show, drop, () => {
			if (this.effect === reveal) this.effect = undefined;
			done();
		});
		this.effect = reveal;
		reveal.start();
	}

	/** Shows `segments` as the content of the line `id`: plain text as it is, every other stretch in an element the stylesheet keys on. */
	private show(id: string, segments: Segment[]): void {
		this.lineNodes.get(id)?.replaceChildren(...segments.map((segment) => (segment.kind === 'text' ? segment.text : element('span', `demo-${segment.kind}`, segment.text))));
	}

	/** Scrolls `body`, when it scrolls on its own as in the stage layout, so that `line` is in sight; a line already in sight stays where it is. */
	private reveal(body: HTMLElement, line: Element): void {
		if (body.scrollHeight <= body.clientHeight) return;
		const bounds = line.getBoundingClientRect();
		const top = bounds.top - body.getBoundingClientRect().top + body.scrollTop;
		const inSight = top >= body.scrollTop && top + bounds.height <= body.scrollTop + body.clientHeight;
		if (!inSight) body.scrollTo({ top: Math.max(0, top - body.clientHeight / 4) });
	}

	/** Returns the id of the line that holds `target`, when that line has links. */
	private linkedLineAt(target: EventTarget | null): string | undefined {
		const id = target instanceof Element ? target.closest<HTMLElement>('.demo-line')?.dataset['line'] : undefined;
		return id !== undefined && this.links.has(id) ? id : undefined;
	}

	/**
	 * Shows the links of the line under the pointer, or else of the line
	 * the keyboard focused, or else of the pinned line: that line and
	 * the lines linked to it are marked, the ones marked before are not.
	 */
	private trace(): void {
		const traced = this.pointed ?? this.focused ?? this.pinned;
		if (traced === this.traced) return;
		this.traced = traced;
		for (const node of this.marked) node.classList.remove('is-traced', 'is-linked');
		this.marked = [];
		this.frame.classList.toggle('is-tracing', traced !== undefined);
		if (traced === undefined) return;
		const node = this.lineNodes.get(traced);
		if (node) {
			node.classList.add('is-traced');
			this.marked.push(node);
		}
		for (const id of this.links.get(traced) ?? []) {
			const linked = this.lineNodes.get(id);
			if (!linked) continue;
			linked.classList.add('is-linked');
			this.marked.push(linked);
		}
	}

	/** Scrolls the panes that do not hold the line `id` so that the first line linked to it is in sight. */
	private follow(id: string): void {
		const origin = this.lineNodes.get(id);
		const linked = (this.links.get(id) ?? []).map((other) => this.lineNodes.get(other));
		for (const body of this.paneBodies.values()) {
			if (origin && body.contains(origin)) continue;
			const line = linked.find((node) => node && body.contains(node));
			if (line) this.reveal(body, line);
		}
	}

	/** Draws everything of `state` but the panes: the current step, the counter, the legend, the buttons and the trail. */
	private renderStep(state: PresentationState): void {
		this.frame.dataset['step'] = state.stepId;
		this.pointed = undefined;
		this.focused = undefined;
		this.pinned = undefined;
		this.trace();
		this.links = linkMap(state.panes);
		this.stepName.textContent = state.step.name;
		this.stepDescription.textContent = state.step.description;
		this.stepCount.textContent = state.canGoBack ? `${STEP_COUNT_LABEL}: ${describeCount(state.stepCount, this.sourceTitle)}` : '';
		this.totalCount.textContent = state.canGoBack ? `${TOTAL_COUNT_LABEL}: ${describeCount(state.totalCount, this.sourceTitle)}` : '';
		this.legend.replaceChildren(...state.marks.map((mark) => {
			const item = element('span', 'demo-legend-item', `${mark.label}: ${plural(mark.lines, 'line')}`);
			item.dataset['mark'] = mark.id;
			return item;
		}));
		this.backButton.disabled = !state.canGoBack;
		this.restartButton.disabled = !state.canGoBack;
		this.nextButtons.replaceChildren(...state.next.map((next) => {
			const button = element('button', 'demo-button demo-forward', next.name);
			button.type = 'button';
			button.dataset['step'] = next.id;
			return button;
		}));
		// A scenario of one step has no trail to show.
		this.trail.hidden = state.trail.length < 2;
		this.trail.replaceChildren(...state.trail.map((stop) => {
			const item = element('li', 'demo-trail-item');
			item.dataset['status'] = stop.status;
			if (stop.status === 'current') item.setAttribute('aria-current', 'step');
			const text = describeStop(stop);
			const dot = element(stop.status === 'taken' ? 'button' : 'span', 'demo-trail-stop');
			if (dot instanceof HTMLButtonElement) {
				dot.type = 'button';
				dot.dataset['step'] = stop.id;
			}
			dot.title = text;
			dot.append(element('span', 'demo-trail-label', text));
			item.append(dot);
			return item;
		}));
	}

	/**
	 * Draws the lines of `pane`; `showChanges` tells whether to mark
	 * what the last step did, which at the start step, where everything
	 * is new, it does not. A line that was there before slides from its
	 * old place, and the pane, when it scrolls on its own, brings the
	 * first marked line in sight or, without marks, returns to its top.
	 *
	 * With `animated` a line that is no longer in the pane stays where
	 * it was, marked `is-removed`, until `sweep` takes it away, and the
	 * result lists, top to bottom, the lines that go and the lines
	 * whose content differs from what the pane showed, for a text
	 * effect.
	 */
	private renderPane(pane: PaneState, showChanges: boolean, animated: boolean): RevealItem[] {
		const body = this.paneBodies.get(pane.id);
		if (!body) return [];
		const kept = new Set(pane.lines.map((line) => line.id));
		const tops = new Map<string, number>();
		const before = new Map<string, string>();
		// The lines that go, listed under the id of the nearest line above them that stays; under '' when there is none.
		const gone = new Map<string, HTMLElement[]>();
		let above = '';
		for (const node of body.children) {
			const id = node instanceof HTMLElement ? node.dataset['line'] : undefined;
			if (!(node instanceof HTMLElement) || id === undefined) continue;
			this.lineNodes.delete(id);
			// A line an interrupted effect left behind is dropped.
			if (node.classList.contains('is-removed')) continue;
			tops.set(id, this.topOf(node));
			before.set(id, this.texts.get(id) ?? '');
			this.texts.delete(id);
			if (kept.has(id)) above = id;
			else if (animated) gone.set(above, [...(gone.get(above) ?? []), node]);
		}
		const items: RevealItem[] = [];
		/** Marks the elements of the lines that went from under the line `id` as going, lists them for the effect, and returns them. */
		const going = (id: string): HTMLElement[] => (gone.get(id) ?? []).map((node, index) => {
			const line = node.dataset['line'] ?? '';
			const from = before.get(line) ?? '';
			node.className = 'demo-line is-removed';
			node.removeAttribute('tabindex');
			node.textContent = from;
			this.lineNodes.set(line, node);
			items.push({ id: line, from, to: '', removed: true, joined: index > 0 });
			return node;
		});
		body.replaceChildren(...going(''), ...pane.lines.flatMap((line) => {
			const node = this.renderLine(line, pane, showChanges);
			const from = before.get(line.id) ?? '';
			if (animated && from !== line.text) items.push({ id: line.id, from, to: line.text });
			this.texts.set(line.id, line.text);
			return [node, ...going(line.id)];
		}));
		const marked = body.querySelector('.is-inserted, .is-changed, .is-removed');
		if (marked) this.reveal(body, marked);
		else if (!showChanges) body.scrollTo({ top: 0 });
		for (const line of pane.lines) {
			const node = this.lineNodes.get(line.id);
			if (node) this.slide(node, tops.get(line.id) ?? this.topOf(node));
		}
		// The links shown hold on to the elements just replaced.
		this.traced = undefined;
		this.trace();
		return items;
	}

	/** Returns the lines of `panes` still marked `is-removed`. */
	private leftovers(panes: PaneState[]): HTMLElement[] {
		return panes.flatMap((pane) => [...(this.paneBodies.get(pane.id)?.querySelectorAll<HTMLElement>('.is-removed') ?? [])]);
	}

	/** Takes `lines`, marked `is-removed`, away. */
	private sweep(lines: HTMLElement[]): void {
		if (lines.length === 0) return;
		this.settle(() => {
			for (const node of lines) {
				this.lineNodes.delete(node.dataset['line'] ?? '');
				node.remove();
			}
		});
	}

	/** Makes `change`, which adds or takes away content of the panes; every line it moves, and the note, slides to its new place from where it was seen. */
	private settle(change: () => void): void {
		const tops = new Map<HTMLElement, number>();
		for (const node of [...this.lineNodes.values(), ...(this.note ? [this.note] : [])]) tops.set(node, this.topOf(node));
		change();
		for (const [node, top] of tops) {
			if (node.isConnected) this.slide(node, top);
		}
	}

	/** Returns how far below the top of its pane's content `node` is seen at the moment, a slide in progress included. */
	private topOf(node: HTMLElement): number {
		const body = node.parentElement;
		return body ? node.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop : 0;
	}

	/** Lets `node` slide to its place from `top`, where it was seen before; a node that is where it was stays as it is. */
	private slide(node: HTMLElement, top: number): void {
		// Without the class the animation is gone, so one more slide can start.
		node.classList.remove('is-moved');
		const shift = top - this.topOf(node);
		if (Math.abs(shift) < 0.5) return;
		node.style.setProperty('--demo-shift', `${shift}px`);
		node.classList.add('is-moved');
	}

	/** Builds the element of one line; `showChanges` tells whether to mark what the last step did. */
	private renderLine(line: Line, pane: PaneState, showChanges: boolean): HTMLElement {
		const node = element('div', 'demo-line', line.text);
		node.dataset['line'] = line.id;
		if (line.marks.length > 0) node.dataset['marks'] = line.marks.join(' ');
		const hints = line.marks.flatMap((mark) => this.markLabels.get(mark) ?? []);
		if (hints.length > 0) node.title = hints.join(', ');
		if (line.from.length > 0) node.dataset['from'] = line.from.join(' ');
		if (this.links.has(line.id)) node.tabIndex = 0;
		this.lineNodes.set(line.id, node);
		if (showChanges && pane.inserted.includes(line.id)) node.classList.add('is-inserted');
		else if (showChanges && pane.changed.includes(line.id)) node.classList.add('is-changed');
		return node;
	}
}

/** Replaces the content of `root` with a description of `error`; a `ScenarioError` lists every problem it carries. */
function renderError(root: HTMLElement, error: unknown): void {
	const box = element('div', 'demo-error');
	box.setAttribute('role', 'alert');
	box.append(element('p', 'demo-error-message', error instanceof Error ? error.message : String(error)));
	if (error instanceof ScenarioError) {
		const list = element('ul', 'demo-error-issues');
		for (const issue of error.issues) {
			const path = issue.path ? ` (path: ${issue.path.join(' > ')})` : '';
			list.append(element('li', 'demo-error-issue', `${issue.where || 'document'}: ${issue.message}${path}`));
		}
		box.append(list);
	}
	root.replaceChildren(box);
}

/**
 * Loads the scenario at `url` and shows it in `root`, replacing the
 * root's content. When that fails, the root shows the reason instead
 * and the result is `undefined`. A load cancelled through
 * `options.signal` leaves the root as it is.
 */
export async function mount(root: HTMLElement, url: string | URL, options: MountOptions = {}): Promise<PresentationView | undefined> {
	try {
		const scenario = await loadScenario(url, options);
		if (options.signal?.aborted) return undefined;
		return new PresentationView(root, scenario, options);
	} catch (error) {
		if (options.signal?.aborted) return undefined;
		console.error(error);
		renderError(root, error);
		return undefined;
	}
}
