/**
 * HTML shared by the Hop by Hop pages: anchors, addresses turned into
 * links, callouts, and the text of one hop.
 *
 * An address such as `§14.3` is plain text in the hop files. Here it
 * becomes a link: to the section when its hop is written, otherwise to
 * the hop's entry in the contents, marked as pending.
 */

import { HOP_BY_HOP } from './content.mjs';
import { escapeAttr, escapeText, renderBlock, renderSegs } from './html.mjs';
import { parseInline, plainText } from './parse.mjs';
import type { AddressResolver, Hop, HopBlock, HopByHopModel, HopEntry, TextRenderer } from './types.mjs';

/** Running text split at its addresses; the odd parts are addresses, section sign included. */
const ADDRESS_SPLIT = /(§(?:R\d+|\d+\.\d+))/;

/** Returns the id of a section's element, e.g. `s-14-3` for `14.3`. */
export function sectionAnchor(id: string): string {
	return `s-${id.replace('.', '-')}`;
}

/** Returns the id of a hop's element in the contents and on the one-page view. */
export function hopAnchor(n: number): string {
	return `hop-${n}`;
}

/** Returns the id of a reference part's element in the contents, e.g. `r3` for `R3`. */
export function referenceAnchor(id: string): string {
	return id.toLowerCase();
}

/** Renders a title that may carry inline markdown. */
export function renderTitle(title: string): string {
	return renderSegs(parseInline(title));
}

/** Returns a title without its inline markdown. */
export function titleText(title: string): string {
	return plainText(parseInline(title));
}

/**
 * Builds the resolver of one page. `hrefOfHop` gives the URL of a
 * written hop's page from the page being rendered, and `contents` the
 * URL of the contents; a pending address leads to the contents.
 */
export function addressResolver(model: HopByHopModel, hrefOfHop: (hop: Hop) => string, contents: string): AddressResolver {
	return (id) => {
		const part = model.reference.find((entry) => entry.id === id);
		if (part) {
			return { href: `${contents}#${referenceAnchor(id)}`, pending: true, label: `${id} ${titleText(part.title)}` };
		}
		const entry: HopEntry | undefined = model.hops[Number(id.split('.')[0]) - 1];
		const section = entry?.sections.find((candidate) => candidate.id === id);
		if (!entry || !section) throw new Error(`the address §${id} was not checked against the plan`);
		const label = `${id} ${titleText(section.title)}`;
		if (!entry.written) return { href: `${contents}#${hopAnchor(entry.n)}`, pending: true, label };
		return { href: `${hrefOfHop(entry.written)}#${sectionAnchor(id)}`, pending: false, label };
	};
}

/** Returns a text renderer that escapes the text and turns every address in it into a link. */
export function linkAddresses(resolve: AddressResolver): TextRenderer {
	return (text) => text.split(ADDRESS_SPLIT).map((part, index) => {
		if (index % 2 === 0) return escapeText(part);
		const target = resolve(part.slice(1));
		const pending = target.pending ? ' ref-pending' : '';
		const title = target.pending ? `${target.label} (${HOP_BY_HOP.pending})` : target.label;
		return `<a class="ref${pending}" href="${escapeAttr(target.href)}" title="${escapeAttr(title)}">${escapeText(part)}</a>`;
	}).join('');
}

/** Renders the blocks of a hop; a callout becomes an `<aside>` around its own blocks. */
export function renderHopBlocks(blocks: readonly HopBlock[], renderText: TextRenderer): string {
	return blocks.map((block) => {
		if (block.kind !== 'callout') return renderBlock(block, renderText);
		const inner = block.blocks.map((child) => renderBlock(child, renderText)).join('\n');
		return `<aside class="callout callout-${block.variant}">\n${inner}\n</aside>`;
	}).join('\n');
}

/**
 * Renders the text of one hop: its introduction, then one `<section>`
 * per section with a heading of the given level.
 */
export function renderHopText(hop: Hop, level: 2 | 3, renderText: TextRenderer): string {
	const parts: string[] = [];
	if (hop.intro.length > 0) parts.push(`<div class="prose hop-intro">\n${renderHopBlocks(hop.intro, renderText)}\n</div>`);
	for (const section of hop.sections) {
		const lines = [
			`<section class="prose hop-section" id="${sectionAnchor(section.id)}">`,
			`<h${level}><span class="sec-no">${escapeText(section.id)}</span> ${renderTitle(section.title)}</h${level}>`,
		];
		if (section.source !== '') lines.push(`<p class="source">${escapeText(HOP_BY_HOP.sourcePrefix + section.source)}</p>`);
		lines.push(renderHopBlocks(section.blocks, renderText), '</section>');
		parts.push(lines.join('\n'));
	}
	return parts.join('\n');
}
