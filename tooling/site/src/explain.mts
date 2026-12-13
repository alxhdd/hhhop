/**
 * The explainer: the `<hhhop-explain>` element of `@hhhop/explain` as
 * a part of the site, under `explain/`.
 *
 * The page holds a short introduction and the explainer, with a
 * sample of hhhop to start from; a link may carry other source in its
 * address, as in `explain/?code=…`. Beside the page the build writes
 * the stylesheet of the package and its compiled modules, served as
 * `.js` for the reason `demo.mts` gives. The typefaces come from the
 * stylesheet the demo page uses.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { DEMO_DIR, toServedModule } from './demo.mjs';
import { escapeAttr, escapeText } from './html.mjs';
import type { BuildOptions } from './types.mjs';

/** Output directory of the explainer, relative to the site root. */
export const EXPLAIN_DIR = 'explain';
/** Output path of the explainer page, relative to the site root. */
export const EXPLAIN_PATH = `${EXPLAIN_DIR}/index.html`;
/** Directory of the modules of the explainer, relative to its page. */
export const EXPLAIN_MODULES = 'js';
/** Name of the stylesheet of the explainer, in its package and beside its page. */
const STYLESHEET = 'explain.css';
/** Name of the module that registers the element. */
const ENTRY = 'page';

/** Texts of the explainer page. */
const TEXT = {
	title: 'hhhop explainer',
	description: 'Write or paste hhhop and point at a line: every part of the line is explained, with the section of the specification it rests on.',
	lede: 'Write or paste hhhop into the field, up to 100 lines, and point at a line: the line is repeated next to the field, with a note for each of its parts.',
};

/** The source the field starts with. */
const SAMPLE = [
	'type ItemAmount integer',
	'\tmin 1',
	'\tmax 99',
	'',
	'struct Item',
	'\tid string',
	'\tamount ItemAmount = 1',
	'\tnote string? ~ shown on the receipt',
	'',
	'error TooMuch',
	'\t~ raised when a cart line would exceed the ItemAmount maximum',
	'',
	'class ShoppingCart',
	'\tstate items Item[]',
	'',
	'\top add(item Item) -> void on fail TooMuch',
	'\t\tguarantees:',
	'\t\t\t~ the cart holds the item afterwards',
	'',
	'\top total() -> integer',
	'\t\tguarantees read-only',
].join('\n');

/** Renders the explainer page: the introduction and the element with its sample. */
export function renderExplainPage(): string {
	return [
		'<!doctype html>',
		'<html lang="en">',
		'<head>',
		'<meta charset="utf-8">',
		'<meta name="viewport" content="width=device-width, initial-scale=1">',
		`<title>${escapeText(TEXT.title)}</title>`,
		`<meta name="description" content="${escapeAttr(TEXT.description)}">`,
		`<link rel="stylesheet" href="${STYLESHEET}">`,
		`<link rel="stylesheet" href="../${DEMO_DIR}/fonts.css">`,
		`<script type="module" src="${EXPLAIN_MODULES}/${ENTRY}.js"></script>`,
		'</head>',
		'<body>',
		'<main>',
		`<h1>${escapeText(TEXT.title)}</h1>`,
		`<p>${escapeText(TEXT.lede)}</p>`,
		`<hhhop-explain param><pre>${escapeText(SAMPLE)}`,
		'</pre></hhhop-explain>',
		'</main>',
		'</body>',
		'</html>',
		'',
	].join('\n');
}

/**
 * Reads everything the explainer consists of, keyed by output path
 * relative to the site root: the page, the stylesheet of the package
 * and its modules. Throws when the package is not compiled.
 */
export function readExplain(options: Pick<BuildOptions, 'explainDir' | 'explainModulesDir'>): Map<string, string> {
	if (!existsSync(join(options.explainModulesDir, `${ENTRY}.mjs`))) {
		throw new Error(`the explainer is not compiled: ${join(options.explainModulesDir, `${ENTRY}.mjs`)} is missing (npm run build compiles it)`);
	}
	const files = new Map<string, string>();
	files.set(EXPLAIN_PATH, renderExplainPage());
	files.set(`${EXPLAIN_DIR}/${STYLESHEET}`, readFileSync(join(options.explainDir, 'public', STYLESHEET), 'utf8'));
	for (const name of readdirSync(options.explainModulesDir).sort()) {
		if (!name.endsWith('.mjs')) continue;
		files.set(`${EXPLAIN_DIR}/${EXPLAIN_MODULES}/${name.slice(0, -'.mjs'.length)}.js`, toServedModule(readFileSync(join(options.explainModulesDir, name), 'utf8')));
	}
	return files;
}
