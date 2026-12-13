/**
 * The `<hhhop-explain>` custom element: an explainer written as a tag.
 *
 *     <hhhop-explain param><pre>struct Item
 *     	id ItemId</pre></hhhop-explain>
 *
 * The element shows a field of hhhop source and explains the line that
 * is pointed at. The field starts with the text between the tags, that
 * of a `<pre>` when there is one; the text stays visible as it is
 * where scripts do not run. With the attribute `param` the source may
 * come with the address of the page instead: `param` names the query
 * parameter that carries it, `code` when the attribute is empty, so
 * `?code=…` opens the field with the code of a link. The attribute is
 * read when the element enters a page. The element draws into the
 * light DOM, so the stylesheet of the page styles it.
 *
 * The class extends `HTMLElement`, so this module loads only in a
 * browser.
 */

import { CODE_PARAMETER, codeFromQuery } from './link.mjs';
import type { ExplainView } from './types.mjs';
import { mount } from './view.mjs';

/** Name of the custom element. */
export const ELEMENT_NAME = 'hhhop-explain';

/** The `<hhhop-explain>` element. */
export class HhhopExplainElement extends HTMLElement {
	/** The explainer that is shown, while the element is on a page. */
	private view: ExplainView | undefined;
	/** The source the field held when the element last left a page. */
	private kept: string | undefined;

	/** Called by the browser when the element enters a document: shows the explainer. */
	public connectedCallback(): void {
		if (this.view !== undefined) return;
		this.view = mount(this, { code: this.kept ?? this.linked() ?? this.written() });
	}

	/** Called by the browser when the element leaves its document: takes the explainer down and keeps its source. */
	public disconnectedCallback(): void {
		if (this.view === undefined) return;
		this.kept = this.view.code;
		this.view.destroy();
		this.view = undefined;
	}

	/** Returns the source the address of the page carries, when the attribute `param` asks for it and it is there. */
	private linked(): string | undefined {
		const parameter = this.getAttribute('param');
		return parameter === null ? undefined : codeFromQuery(location.search, parameter === '' ? CODE_PARAMETER : parameter);
	}

	/** Returns the source written between the tags: the text of a `<pre>` without the line end that closes it, or else the text of the element without the blank space around it. */
	private written(): string {
		const pre = this.querySelector('pre');
		return pre === null ? (this.textContent ?? '').trim() : (pre.textContent ?? '').replace(/\r?\n$/, '');
	}
}

/** Registers `<hhhop-explain>` with the browser; calling it again changes nothing. */
export function defineElement(): void {
	if (!customElements.get(ELEMENT_NAME)) customElements.define(ELEMENT_NAME, HhhopExplainElement);
}
