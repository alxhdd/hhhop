/**
 * The `<hhhop-demo>` custom element: a presentation written as a tag.
 *
 *     <hhhop-demo src="scenarios/cart.json">Shown until the scenario is loaded.</hhhop-demo>
 *
 * The element loads the scenario its `src` names when it enters a page
 * and shows it in place of its own content; what stands between the
 * tags stays visible until then, and for good where scripts do not run.
 * It draws into the light DOM, so the stylesheet of the page styles it.
 * With the attribute `tutor`, read when the scenario is loaded, the
 * presentation is a tutorial: a step comes part by part, each with its
 * note. With `layout="stage"`, read then too, the presentation takes
 * the keyboard focus when it is shown, so its arrow keys work at once.
 * The attribute `speed`, read then as well, sets the pace of what a
 * move shows, as a share of the usual one: `speed="0.5"` takes twice
 * as long.
 *
 * The class extends `HTMLElement`, so this module loads only in a
 * browser.
 */

import { speedOf } from './reveal.mjs';
import { mount } from './view.mjs';

/** Name of the custom element. */
export const ELEMENT_NAME = 'hhhop-demo';

/** The `<hhhop-demo>` element. */
export class HhhopDemoElement extends HTMLElement {
	/** The attributes whose change the browser reports to `attributeChangedCallback`. */
	public static readonly observedAttributes = ['src'];

	/** Address of the scenario that is shown or being loaded. */
	private source: string | undefined;
	/** Cancels the load in progress, when there is one. */
	private loading: AbortController | undefined;

	/** Called by the browser when the element enters a document: shows the scenario. */
	public connectedCallback(): void {
		this.load();
	}

	/** Called by the browser when the element leaves its document: cancels a load in progress. */
	public disconnectedCallback(): void {
		if (!this.loading) return;
		this.loading.abort();
		this.loading = undefined;
		this.source = undefined;
	}

	/** Called by the browser when `src` changes: shows the scenario it names now. */
	public attributeChangedCallback(): void {
		if (this.isConnected) this.load();
	}

	/** Loads and shows the scenario named by `src`, unless that one is already shown or on its way. */
	private load(): void {
		const source = this.getAttribute('src') ?? undefined;
		if (source === this.source) return;
		this.loading?.abort();
		this.loading = undefined;
		this.source = source;
		if (source === undefined) return;
		const controller = new AbortController();
		this.loading = controller;
		void mount(this, source, { signal: controller.signal, tutor: this.hasAttribute('tutor'), focus: this.getAttribute('layout') === 'stage', speed: speedOf(this.getAttribute('speed')) }).finally(() => {
			if (this.loading === controller) this.loading = undefined;
		});
	}
}

/** Registers `<hhhop-demo>` with the browser; calling it again changes nothing. */
export function defineElement(): void {
	if (!customElements.get(ELEMENT_NAME)) customElements.define(ELEMENT_NAME, HhhopDemoElement);
}
