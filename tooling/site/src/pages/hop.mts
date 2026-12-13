/**
 * Hop page: a menu of stages and hops on the left, and beside it the
 * hop's title, its text, and previous / next.
 *
 * A hop that is not written yet has no page. Where the menu names one,
 * it shows the name without a link.
 */

import { HOP_BY_HOP, SHARED } from '../content.mjs';
import { addressResolver, hopAnchor, linkAddresses, renderHopText, renderTitle, sectionAnchor, titleText } from '../hop-html.mjs';
import { escapeAttr, escapeText } from '../html.mjs';
import { renderPage } from '../layout.mjs';
import { firstSentence, plainText } from '../parse.mjs';
import type { Hop, HopByHopModel, HopEntry, Stage } from '../types.mjs';

/** Path from a hop page to the site root. */
const ROOT = '../../';
/** Path from a hop page to the contents. */
const CONTENTS = '../index.html';

/** Returns the link from one hop page to another. */
function hrefTo(hop: Hop): string {
	return `../${hop.slug}/index.html`;
}

/** Renders the hops of one stage for the menu; the current hop carries the list of its sections. */
function renderMenuHops(model: HopByHopModel, stage: Stage, current: HopEntry): string[] {
	return stage.hops.map((n) => {
		const hop = model.hops[n - 1]!;
		const label = `<span class="sec-no">${hop.n}</span> ${renderTitle(hop.title)}`;
		if (!hop.written) return `<li><span class="menu-hop menu-pending">${label}</span></li>`;
		if (hop.n !== current.n) return `<li><a class="menu-hop" href="${hrefTo(hop.written)}">${label}</a></li>`;
		const sections = hop.written.sections.map((section) => (
			`<li><a href="index.html#${sectionAnchor(section.id)}"><span class="sec-no">${escapeText(section.id)}</span> ${renderTitle(section.title)}</a></li>`
		));
		return [
			`<li><a class="menu-hop" href="${hrefTo(hop.written)}" aria-current="page">${label}</a>`,
			'<ul class="menu-sections">',
			...sections,
			'</ul>',
			'</li>',
		].join('\n');
	});
}

/**
 * Renders the menu beside a hop: a link to the contents, then every
 * stage with its hops. A stage's title leads to its first written hop,
 * or to the stage's place in the contents while none is written.
 */
function renderMenu(model: HopByHopModel, entry: HopEntry): string {
	const back = `${HOP_BY_HOP.backStart}${model.hops.length}${HOP_BY_HOP.backEnd}`;
	const stages = model.stages.map((stage, index) => {
		const first = stage.hops.map((n) => model.hops[n - 1]!).find((hop) => hop.written)?.written;
		const href = first ? hrefTo(first) : `${CONTENTS}#${hopAnchor(stage.hops[0]!)}`;
		const number = `<span class="menu-stage-number">${escapeText(`${HOP_BY_HOP.stageLabel}${stage.numeral}`)}</span>`;
		return [
			`<div class="menu-stage${index === entry.stage ? ' menu-current' : ''}">`,
			`<p class="menu-stage-title"><a href="${href}">${number}${escapeText(stage.title)}</a></p>`,
			'<ul>',
			...renderMenuHops(model, stage, entry),
			'</ul>',
			'</div>',
		].join('\n');
	});
	return [
		`<nav class="hop-menu" aria-label="${escapeAttr(HOP_BY_HOP.menuLabel)}">`,
		`<a class="back-link" href="${CONTENTS}"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3 5 8l5 5"></path></svg>${escapeText(back)}</a>`,
		...stages,
		'</nav>',
	].join('\n');
}

/** Renders the previous / next links; a neighbour that is not written yet is named without a link. */
function renderSteps(model: HopByHopModel, entry: HopEntry): string {
	const previous = model.hops[entry.n - 2];
	const next = model.hops[entry.n];
	const links: string[] = [];
	if (previous?.written) {
		links.push(`<a class="step" href="${hrefTo(previous.written)}">${escapeText(HOP_BY_HOP.previous)}${renderTitle(previous.title)}</a>`);
	}
	if (next?.written) {
		links.push(`<a class="step step-next" href="${hrefTo(next.written)}">${escapeText(HOP_BY_HOP.next)}${renderTitle(next.title)}</a>`);
	} else if (next) {
		const note = escapeText(`${SHARED.separator}${HOP_BY_HOP.pending}`);
		links.push(`<span class="step step-next step-pending">${escapeText(HOP_BY_HOP.next)}${renderTitle(next.title)}${note}</span>`);
	}
	return [`<nav class="steps" aria-label="${escapeAttr(HOP_BY_HOP.stepsLabel)}">`, ...links, '</nav>'].join('\n');
}

/** Returns the page description: the first sentence of the hop's introduction, or its title. */
function descriptionOf(hop: Hop): string {
	const first = hop.intro.find((block) => block.kind === 'p');
	return first && first.kind === 'p' ? firstSentence(plainText(first.segs)) : titleText(hop.title);
}

/** Renders the page of a written hop. */
export function renderHop(model: HopByHopModel, hop: Hop): string {
	const entry = model.hops[hop.n - 1]!;
	const stage = model.stages[entry.stage]!;
	const position = [
		`${HOP_BY_HOP.stageLabel}${stage.numeral}`,
		stage.title,
		`${HOP_BY_HOP.positionHop}${hop.n}${HOP_BY_HOP.positionOf}${model.hops.length}`,
	].join(SHARED.separator);
	const renderText = linkAddresses(addressResolver(model, hrefTo, CONTENTS));
	const main = [
		'<section class="container hop-page">',
		renderMenu(model, entry),
		'<div class="hop-main">',
		'<div class="feature-head">',
		`<p class="where">${escapeText(position)}</p>`,
		`<h1>${renderTitle(hop.title)}</h1>`,
		'</div>',
		'<div class="hop-text">',
		renderHopText(hop, 2, renderText),
		'</div>',
		renderSteps(model, entry),
		'</div>',
		'</section>',
	];
	return renderPage({
		title: `${titleText(hop.title)}${HOP_BY_HOP.titleSuffix}`,
		description: descriptionOf(hop),
		root: ROOT,
		section: 'hop-by-hop',
		main: main.join('\n'),
		bandHeading: HOP_BY_HOP.bandHeading,
		languageSwitch: false,
	});
}
