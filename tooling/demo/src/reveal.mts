/**
 * Text effects over time: lays the changed lines of a redraw out on a
 * timeline and plays them frame by frame. The module draws nothing
 * itself: it hands what every line shows to the functions it was given.
 */

import { changeOf, dissolved, erased, picked, scrambled, settleTimes, typed } from './effects.mjs';
import type { EffectKind, PlannedReveal, RevealItem, Segment } from './types.mjs';

/** Time the lines around a change take to slide apart before text appears in the room, in milliseconds; the slide of the stylesheet takes as long. */
const OPEN_DELAY = 320;
/** Time between two keystrokes, in milliseconds. */
const KEY_INTERVAL = 22;
/** The longest all the typing of one redraw may take, in milliseconds; with more to type the keys come faster. */
const TYPING_LIMIT = 2000;
/** Pause between two typed lines, and after the last one, in milliseconds. */
const LINE_PAUSE = 90;
/** Time the selection takes to cover one character of a stretch that goes, in milliseconds. */
const SELECT_CHAR = 10;
/** The longest the selection of one stretch may take, in milliseconds. */
const SELECT_LIMIT = 240;
/** Time the selection takes to cover one whole line that goes, in milliseconds. */
const SELECT_LINE = 60;
/** Time a finished selection stands before it is deleted, in milliseconds. */
const SELECT_HOLD = 220;
/** Time one line takes to settle out of random characters, in milliseconds. */
const SCRAMBLE_DURATION = 650;
/** Time between the starts of two scrambled lines, in milliseconds. */
const SCRAMBLE_STAGGER = 45;
/** The longest the last scrambled line may start after the first, in milliseconds; with more lines they start closer together. */
const STAGGER_LIMIT = 500;
/** Time a random character stays before another replaces it, in milliseconds; the speed of a presentation does not change it. */
const FLUX_INTERVAL = 45;
/** The slowest pace a presentation plays at, as a share of the usual one. */
export const MIN_SPEED = 0.1;
/** The fastest pace a presentation plays at, as a share of the usual one. */
export const MAX_SPEED = 10;

/**
 * Returns the pace `value` asks for, as a share of the usual one: a
 * number, or the text of one as an attribute holds it, brought into the
 * range from `MIN_SPEED` to `MAX_SPEED`. Anything that is not a number
 * above zero asks for the usual pace, 1.
 */
export function speedOf(value: number | string | null | undefined): number {
	const speed = typeof value === 'string' ? (value.trim() === '' ? NaN : Number(value)) : (value ?? NaN);
	if (!Number.isFinite(speed) || speed <= 0) return 1;
	return Math.min(Math.max(speed, MIN_SPEED), MAX_SPEED);
}

/**
 * Lays `items` out in time for `effect`. Scrambled lines start shortly
 * one after another. Typed lines follow one another: a stretch that
 * goes is selected and then deleted at one moment, a new one is
 * written key by key, and whole lines that go together are selected
 * one after another and deleted together. An item with nothing to
 * show is left out. `random` returns numbers from 0 up to 1.
 */
export function planReveal(effect: EffectKind, items: readonly RevealItem[], random: () => number): PlannedReveal[] {
	const changes = items
		.map((item) => ({ ...item, change: changeOf(item.from, item.to) }))
		.filter((item) => item.removed === true || item.change.old !== '' || item.change.fresh !== '');
	if (effect === 'scramble') {
		const stagger = Math.min(SCRAMBLE_STAGGER, STAGGER_LIMIT / changes.length);
		return changes.map((item, index) => {
			const start = OPEN_DELAY + index * stagger;
			return { ...item, start, cut: start, end: start + SCRAMBLE_DURATION, times: settleTimes(item.removed ? item.from : item.change.fresh, random) };
		});
	}
	const written = changes.reduce((sum, item) => sum + item.change.fresh.length, 0);
	const interval = Math.min(KEY_INTERVAL, TYPING_LIMIT / Math.max(written, 1));
	const plan: PlannedReveal[] = [];
	/** The whole lines being selected together. */
	let group: PlannedReveal[] = [];
	/** The moment the next line may begin. */
	let free = OPEN_DELAY;
	for (const item of changes) {
		if (item.removed) {
			const previous = item.joined ? group[group.length - 1] : undefined;
			const planned: PlannedReveal = { ...item, start: previous ? previous.start + SELECT_LINE : free, cut: 0, end: 0, times: [] };
			group = previous ? [...group, planned] : [planned];
			for (const member of group) member.cut = member.end = planned.start + SELECT_LINE + SELECT_HOLD;
			free = planned.end + LINE_PAUSE;
			plan.push(planned);
			continue;
		}
		group = [];
		const cut = item.change.old === '' ? free : free + Math.min(item.change.old.length * SELECT_CHAR, SELECT_LIMIT) + SELECT_HOLD;
		const planned: PlannedReveal = { ...item, start: free, cut, end: cut + item.change.fresh.length * interval, times: [] };
		free = planned.end + LINE_PAUSE;
		plan.push(planned);
	}
	return plan;
}

/** Plays one text effect on a set of lines. */
export class Reveal {
	/** The effect played. */
	private readonly effect: EffectKind;
	/** The lines and their times. */
	private readonly plan: PlannedReveal[];
	/** Shows what a line has at the moment. */
	private readonly show: (id: string, segments: Segment[]) => void;
	/** Takes away whole lines a typed pane has deleted. */
	private readonly drop: (ids: string[]) => void;
	/** Called once the effect is over. */
	private readonly done: () => void;
	/** How fast the effect plays, as a share of the pace the plan is laid out for. */
	private readonly speed: number;
	/** For every line of the plan, a key of what it showed last, so a line is redrawn only when that changes. */
	private readonly shown: string[] = [];
	/** The moment the effect started, on the clock of `performance.now`. */
	private started = 0;
	/** The frame asked for, while the effect runs. */
	private request: number | undefined;

	/**
	 * Prepares `effect` for `items`. `show` is called with the id of a
	 * line and what the line shows whenever that changes, `drop` with
	 * the ids of whole lines the moment a typed pane deletes them, and
	 * `done` once when the effect is over; a stopped effect never
	 * calls it. The effect plays at `speed`, a share of its usual pace
	 * (see `speedOf`).
	 */
	public constructor(effect: EffectKind, items: readonly RevealItem[], show: (id: string, segments: Segment[]) => void, drop: (ids: string[]) => void, done: () => void, speed = 1) {
		this.effect = effect;
		this.plan = planReveal(effect, items, Math.random);
		this.show = show;
		this.drop = drop;
		this.done = done;
		this.speed = speedOf(speed);
	}

	/** Starts the effect: the lines show their first state at once. With nothing to play the effect is over at once. */
	public start(): void {
		if (this.plan.length === 0) {
			this.done();
			return;
		}
		this.started = performance.now();
		this.draw(0);
		this.request = requestAnimationFrame((now) => this.step(now));
	}

	/** Stops the effect where it is; the lines keep what they show. */
	public stop(): void {
		if (this.request !== undefined) cancelAnimationFrame(this.request);
		this.request = undefined;
	}

	/** Draws the frame of the moment `now` and asks for the next one, or ends the effect. The time of the plan passes `speed` times as fast as the time of the clock. */
	private step(now: number): void {
		const elapsed = (now - this.started) * this.speed;
		this.draw(elapsed);
		const end = (this.plan[this.plan.length - 1]?.end ?? 0) + (this.effect === 'type' ? LINE_PAUSE : 0);
		if (elapsed < end) {
			this.request = requestAnimationFrame((next) => this.step(next));
			return;
		}
		this.request = undefined;
		this.done();
	}

	/** Shows every line as it is `elapsed` milliseconds into the effect. */
	private draw(elapsed: number): void {
		// The caret stands in the last line whose turn has come, and before that in the first.
		const current = Math.max(0, this.plan.filter((item) => elapsed >= item.start).length - 1);
		const dropped: string[] = [];
		this.plan.forEach((item, index) => {
			if (this.shown[index] === 'dropped') return;
			if (this.effect === 'type' && item.removed && elapsed >= item.end) {
				this.shown[index] = 'dropped';
				dropped.push(item.id);
				return;
			}
			const [key, segments] = this.effect === 'type' ? this.typedAt(item, elapsed, index === current) : this.scrambledAt(item, elapsed);
			if (key === this.shown[index]) return;
			this.shown[index] = key;
			this.show(item.id, segments());
		});
		if (dropped.length > 0) this.drop(dropped);
	}

	/** Returns a key of what a typed line shows `elapsed` milliseconds into the effect, and a function that builds it. */
	private typedAt(item: PlannedReveal, elapsed: number, caret: boolean): [string, () => Segment[]] {
		const mark = caret ? '|' : '';
		if (item.removed) {
			const selected = elapsed >= item.start;
			return [`${selected ? 'selected' : 'before'}${mark}`, () => erased(item.from, selected, caret)];
		}
		const { old, fresh } = item.change;
		if (old !== '' && elapsed < item.cut) {
			const selected = Math.min(Math.max(Math.ceil(((elapsed - item.start) / (item.cut - SELECT_HOLD - item.start)) * old.length), 0), old.length);
			return [`selected ${selected}${mark}`, () => picked(item.change, selected, caret)];
		}
		const written = item.end > item.cut ? Math.min(Math.max(Math.floor(((elapsed - item.cut) / (item.end - item.cut)) * fresh.length), 0), fresh.length) : 0;
		return [`written ${written}${mark}`, () => typed(item.change, written, caret)];
	}

	/** Returns a key of what a scrambled line shows `elapsed` milliseconds into the effect, and a function that builds it. */
	private scrambledAt(item: PlannedReveal, elapsed: number): [string, () => Segment[]] {
		// A line that has gone keeps its room until the view takes it away.
		if (elapsed >= item.end) return ['after', () => [item.removed ? { kind: 'pending', text: item.from } : { kind: 'text', text: item.to }]];
		// Until its turn a new line takes its room unseen and any other shows what it had.
		if (elapsed < item.start) return ['before', () => [item.from === '' ? { kind: 'pending', text: item.to } : { kind: 'text', text: item.from }]];
		const progress = (elapsed - item.start) / (item.end - item.start);
		return [`flux ${Math.floor(elapsed / this.speed / FLUX_INTERVAL)}`, () => (item.removed ? dissolved(item.from, item.times, progress, Math.random) : scrambled(item.change, item.times, progress, Math.random))];
	}
}
