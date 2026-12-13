/**
 * Navigation through a scenario: the path of steps taken and the state
 * it leads to. Nothing here touches the DOM.
 */

import { applyParts, replay } from './apply.mjs';
import { countLines, countMarks } from './count.mjs';
import { trailOf } from './trail.mjs';
import type { PaneState, PartRef, PlayOptions, PresentationState, Scenario, Step } from './types.mjs';

/**
 * Plays one scenario: holds the path taken and computes the state
 * shown. As a tutorial it enters a step at its first part, and
 * `proceed` shows the next one.
 */
export class Player {
	/** The scenario being played. */
	private readonly scenario: Scenario;
	/** Whether steps are taken part by part. */
	private readonly tutor: boolean;
	/** Ids of the steps taken, the start step first. */
	private path: string[];
	/** The panes after each step of `path`, in the same order; for a step shown in part, as far as it is shown. */
	private history: PaneState[][];
	/** In a tutorial: the part of the current step shown last. */
	private part: PartRef | undefined;

	/** Opens `scenario` at its start step. The scenario must come from `parseScenario`. */
	public constructor(scenario: Scenario, options: PlayOptions = {}) {
		this.scenario = scenario;
		this.tutor = options.tutor === true;
		this.path = [scenario.start];
		this.history = [replay(scenario, this.path)];
	}

	/** The state shown at the moment. */
	public get state(): PresentationState {
		const stepId = this.path[this.path.length - 1] ?? this.scenario.start;
		const step = this.step(stepId);
		// The start step is where counting begins, so its own lines are left out.
		const taken = this.history.slice(1);
		const whole = !this.part || this.part.number >= this.part.count;
		const panes = this.history[this.history.length - 1] ?? [];
		return {
			path: [...this.path],
			stepId,
			step,
			panes,
			next: whole ? step.next.map((id) => ({ id, name: this.step(id).name })) : [],
			part: this.part,
			canGoBack: this.path.length > 1,
			trail: trailOf(this.scenario, this.path),
			marks: countMarks(this.scenario, panes),
			stepCount: countLines(this.scenario, taken.slice(-1)),
			totalCount: countLines(this.scenario, taken),
		};
	}

	/**
	 * Enters the step `stepId`, which must be reachable from the current
	 * one, and returns the new state. A tutorial enters the step at its
	 * first part. While parts of the current step are still to come, no
	 * step can be reached.
	 */
	public advance(stepId: string): PresentationState {
		const current = this.state;
		if (!current.next.some((next) => next.id === stepId)) {
			throw new Error(`the step "${stepId}" cannot be reached from "${current.stepId}"`);
		}
		const taken = applyParts(this.scenario, current.panes, stepId, this.tutor ? 1 : Infinity);
		this.history.push(taken.panes);
		this.path.push(stepId);
		this.part = this.tutor ? taken.part : undefined;
		return this.state;
	}

	/** In a tutorial: shows the next part of the current step and returns the new state. Once the step is shown whole nothing changes. */
	public proceed(): PresentationState {
		const stepId = this.path[this.path.length - 1];
		const before = this.history[this.history.length - 2];
		if (this.part && this.part.number < this.part.count && stepId !== undefined && before) {
			const taken = applyParts(this.scenario, before, stepId, this.part.number + 1);
			this.history[this.history.length - 1] = taken.panes;
			this.part = taken.part;
		}
		return this.state;
	}

	/**
	 * Makes the move that leads on without a choice, the one a key
	 * makes: in a tutorial with parts of the current step still to
	 * come, the next part; otherwise the first of the steps reachable
	 * from here. Returns the new state, or `undefined` at the end of a
	 * path, where nothing changes.
	 */
	public forward(): PresentationState | undefined {
		if (this.part && this.part.number < this.part.count) return this.proceed();
		const [first] = this.state.next;
		return first ? this.advance(first.id) : undefined;
	}

	/** Leaves the current step, all its parts at once: the state becomes the one before it, shown whole. At the start step nothing changes. */
	public back(): PresentationState {
		if (this.path.length > 1) {
			this.path.pop();
			this.history.pop();
		}
		this.part = undefined;
		return this.state;
	}

	/**
	 * Returns to the step `stepId`, which must be on the path behind the
	 * current one: the steps taken after it are left, and it is shown
	 * whole.
	 */
	public backTo(stepId: string): PresentationState {
		const at = this.path.indexOf(stepId);
		if (at < 0 || at === this.path.length - 1) {
			throw new Error(`the step "${stepId}" is not on the path behind "${this.path[this.path.length - 1]}"`);
		}
		this.path = this.path.slice(0, at + 1);
		this.history = this.history.slice(0, at + 1);
		this.part = undefined;
		return this.state;
	}

	/** Returns to the start step. */
	public restart(): PresentationState {
		this.path = this.path.slice(0, 1);
		this.history = this.history.slice(0, 1);
		this.part = undefined;
		return this.state;
	}

	/** Returns the step `stepId` of the scenario. */
	private step(stepId: string): Step {
		const step = this.scenario.steps[stepId];
		if (!step) throw new Error(`there is no step "${stepId}"`);
		return step;
	}
}
