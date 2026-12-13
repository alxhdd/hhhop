/**
 * Hop by Hop contents: the form's introduction, then one band per stage
 * with its promise and its hops, and the parts of the reference.
 *
 * Every hop is listed with its sections. A written hop links to its
 * page and to each section; a hop that is not written yet is listed
 * without links and says so. Counts, titles and sections all come from
 * the model.
 */

import { HOP_BY_HOP, SHARED } from '../content.mjs';
import { hopAnchor, referenceAnchor, renderTitle, sectionAnchor } from '../hop-html.mjs';
import { escapeText, renderBlocks, renderSegs } from '../html.mjs';
import { renderPage } from '../layout.mjs';
import { plainText } from '../parse.mjs';
import type { HopByHopModel, HopEntry, Stage } from '../types.mjs';

/** Path from the contents to the site root. */
const ROOT = '../';
/** Path from the contents to the one-page view. */
const ALL = 'all/index.html';

/** Renders the form's title; the part named in the copy gets the accent colour. */
function renderHeading(title: string): string {
	const at = title.indexOf(HOP_BY_HOP.headingAccent);
	if (at < 0) return escapeText(title);
	const after = title.slice(at + HOP_BY_HOP.headingAccent.length);
	return `${escapeText(title.slice(0, at))}<span class="accent">${escapeText(HOP_BY_HOP.headingAccent)}</span>${escapeText(after)}`;
}

/** Renders the intro: eyebrow, title, the README's introduction and the progress note. */
function renderIntro(model: HopByHopModel): string {
	const written = model.hops.filter((hop) => hop.written).length;
	const lead = model.intro[0];
	const lede = lead && lead.kind === 'p' ? lead : undefined;
	const rest = model.intro.slice(lede ? 1 : 0);
	const progress = `${written}${HOP_BY_HOP.progressOf}${model.hops.length}${HOP_BY_HOP.progressEnd}`;
	return [
		'<section class="container intro">',
		`<p class="eyebrow">${escapeText(HOP_BY_HOP.eyebrow)}</p>`,
		`<h1>${renderHeading(model.title)}</h1>`,
		lede ? `<p class="lede">${renderSegs(lede.segs)}</p>` : '',
		rest.length > 0 ? `<div class="prose">\n${renderBlocks(rest)}\n</div>` : '',
		`<p class="note">${escapeText(progress)}<a href="${ALL}">${escapeText(HOP_BY_HOP.allLink)}</a></p>`,
		'</section>',
	].filter((line) => line !== '').join('\n');
}

/** Renders one hop of the contents: number, title and sections; linked when the hop is written. */
function renderHopCard(hop: HopEntry): string {
	const number = `<span class="hop-number">${escapeText(`${HOP_BY_HOP.hopLabel}${hop.n}`)}</span>`;
	const page = hop.written ? `${hop.written.slug}/index.html` : '';
	const sections = hop.sections.map((section) => {
		const text = `<span class="sec-no">${escapeText(section.id)}</span> ${renderTitle(section.title)}`;
		return page ? `<li><a href="${page}#${sectionAnchor(section.id)}">${text}</a></li>` : `<li>${text}</li>`;
	});
	const heading = page
		? `<h3><a href="${page}">${number}${renderTitle(hop.title)}</a></h3>`
		: `<h3>${number}${renderTitle(hop.title)}</h3>`;
	return [
		`<article class="hop-card${page ? '' : ' hop-card-pending'}" id="${hopAnchor(hop.n)}">`,
		heading,
		page ? '' : `<p class="pending-note">${escapeText(HOP_BY_HOP.pending)}</p>`,
		'<ul class="hop-sections">',
		...sections,
		'</ul>',
		'</article>',
	].filter((line) => line !== '').join('\n');
}

/** Renders one stage: its number, hop range, title and promise on the left, its hops on the right. */
function renderStage(model: HopByHopModel, stage: Stage): string {
	const from = stage.hops[0]!;
	const to = stage.hops.at(-1)!;
	const range = `${HOP_BY_HOP.stageLabel}${stage.numeral}${SHARED.separator}${HOP_BY_HOP.hopsRange}${from === to ? from : `${from}–${to}`}`;
	return [
		'<section class="band">',
		'<div class="container group">',
		'<div class="group-head">',
		`<p class="range">${escapeText(range)}</p>`,
		`<h2>${escapeText(stage.title)}</h2>`,
		`<p class="promise">${renderSegs(stage.promise)}</p>`,
		'</div>',
		'<div class="group-main">',
		`<div class="hop-cards">\n${stage.hops.map((n) => renderHopCard(model.hops[n - 1]!)).join('\n')}\n</div>`,
		'</div>',
		'</div>',
		'</section>',
	].join('\n');
}

/** Renders the parts of the reference; none is written yet, so none is a link. */
function renderReference(model: HopByHopModel): string {
	const parts = model.reference.map((part) => (
		`<li id="${referenceAnchor(part.id)}"><span class="sec-no">${escapeText(part.id)}</span> ${renderTitle(part.title)}</li>`
	));
	return [
		'<section class="band">',
		'<div class="container group">',
		'<div class="group-head">',
		`<h2>${escapeText(HOP_BY_HOP.referenceHeading)}</h2>`,
		`<p class="pending-note">${escapeText(HOP_BY_HOP.pending)}</p>`,
		'</div>',
		'<div class="group-main">',
		'<ul class="hop-sections">',
		...parts,
		'</ul>',
		'</div>',
		'</div>',
		'</section>',
	].join('\n');
}

/** Renders the Hop by Hop contents page. */
export function renderHopsIndex(model: HopByHopModel): string {
	const lead = model.intro[0];
	const main = [renderIntro(model), ...model.stages.map((stage) => renderStage(model, stage))];
	if (model.reference.length > 0) main.push(renderReference(model));
	return renderPage({
		title: HOP_BY_HOP.contentsTitle,
		description: lead && lead.kind === 'p' ? plainText(lead.segs) : model.title,
		root: ROOT,
		section: 'hop-by-hop',
		main: main.join('\n'),
		bandHeading: HOP_BY_HOP.bandHeading,
		languageSwitch: false,
	});
}
