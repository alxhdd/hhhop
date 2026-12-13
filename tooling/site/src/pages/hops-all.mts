/**
 * Hop by Hop on one page: every written hop, one after another, for
 * searching with the browser and for print.
 *
 * The text is the same as on the hop pages, one heading level lower. An
 * address leads to its section on this page, or to the contents while
 * the section is not written.
 */

import { HOP_BY_HOP } from '../content.mjs';
import { addressResolver, hopAnchor, linkAddresses, renderHopText, renderTitle } from '../hop-html.mjs';
import { escapeAttr, escapeText } from '../html.mjs';
import { renderPage } from '../layout.mjs';
import type { Hop, HopByHopModel } from '../types.mjs';

/** Path from the one-page view to the site root. */
const ROOT = '../../';
/** Path from the one-page view to the contents. */
const CONTENTS = '../index.html';
/** Path of the one-page view from itself; sections are addressed on it. */
const SELF = 'index.html';

/** Renders the intro: back link, heading, lede and a link to every hop on the page. */
function renderIntro(model: HopByHopModel, hops: readonly Hop[]): string {
	const back = `${HOP_BY_HOP.backStart}${model.hops.length}${HOP_BY_HOP.backEnd}`;
	const links = hops.map((hop) => `<a class="chip" href="${SELF}#${hopAnchor(hop.n)}">${hop.n} ${renderTitle(hop.title)}</a>`);
	return [
		'<section class="container feature-nav">',
		`<a class="back-link" href="${CONTENTS}"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3 5 8l5 5"></path></svg>${escapeText(back)}</a>`,
		'</section>',
		'<section class="container intro">',
		`<h1>${escapeText(HOP_BY_HOP.allHeading)}</h1>`,
		`<p class="lede">${escapeText(HOP_BY_HOP.allLede)}</p>`,
		`<nav class="feature-tabs" aria-label="${escapeAttr(HOP_BY_HOP.allHopsLabel)}">`,
		...links,
		'</nav>',
		'</section>',
	].join('\n');
}

/** Renders the page that holds every written hop. */
export function renderHopsAll(model: HopByHopModel): string {
	const hops = model.hops.flatMap((entry) => (entry.written ? [entry.written] : []));
	const renderText = linkAddresses(addressResolver(model, () => SELF, CONTENTS));
	const bands = hops.map((hop) => [
		`<section class="band" id="${hopAnchor(hop.n)}">`,
		'<div class="container hop-whole">',
		`<h2><span class="hop-number">${escapeText(`${HOP_BY_HOP.hopLabel}${hop.n}`)}</span>${renderTitle(hop.title)}</h2>`,
		'<div class="hop-text">',
		renderHopText(hop, 3, renderText),
		'</div>',
		'</div>',
		'</section>',
	].join('\n'));
	return renderPage({
		title: HOP_BY_HOP.allTitle,
		description: HOP_BY_HOP.allLede,
		root: ROOT,
		section: 'hop-by-hop',
		main: [renderIntro(model, hops), ...bands].join('\n'),
		bandHeading: HOP_BY_HOP.bandHeading,
		languageSwitch: false,
	});
}
