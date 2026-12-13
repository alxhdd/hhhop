/**
 * The demo: the stage of the `@hhhop/demo` engine as a part of the
 * site, under `demo/`.
 *
 * The page holds nothing but the stage, which fills the window: no
 * header, no footer, and no page of the site links to it yet. The
 * address names the scenario to show, as in `demo/?scenario=files`.
 * Beside the page the build writes what the stage loads: the
 * stylesheet of the engine, its compiled modules and the scenarios
 * with their catalogue, all taken from the engine's package as they
 * are. `assets/demo/fonts.css` gives the page the typefaces of the
 * site.
 *
 * The modules are served as `.js`: the server of the site sends that
 * extension as a script and does not know `.mjs`, and a browser
 * refuses a module that does not come as a script.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { escapeAttr, escapeText } from './html.mjs';
import type { BuildOptions } from './types.mjs';

/** Output directory of the demo, relative to the site root. */
export const DEMO_DIR = 'demo';
/** Output path of the demo page, relative to the site root. */
export const DEMO_PATH = `${DEMO_DIR}/index.html`;
/** Directory of the modules of the engine, relative to the demo page. */
export const DEMO_MODULES = 'js';
/** Directory of the scenarios, relative to the demo page. */
export const DEMO_SCENARIOS = 'scenarios';
/** Name of the stylesheet of the engine, in its package and beside the demo page. */
const STYLESHEET = 'demo.css';
/** Name of the stylesheet with the typefaces of the site, which the assets hold beside the demo page. */
const FONTS = 'fonts.css';
/** Name of the module that registers the elements of the engine. */
const ENTRY = 'page';
/** Name of the catalogue among the scenarios. */
const CATALOGUE = 'index.json';
/** An import of a sibling module in compiled code: what stands before the name, the quote, and the name without its extension. */
const SIBLING_IMPORT = /(\b(?:from|import)\s*)(['"])(\.\/[^'"]+)\.mjs\2/g;

/** Texts of the demo page. */
const TEXT = {
	title: 'hhhop demo',
	description: 'A specification in hhhop and the code that follows from it, changed step by step.',
	fallback: 'This demo needs JavaScript.',
};

/**
 * Turns a compiled module of the engine into the one the site serves:
 * every import of a sibling `.mjs` names the `.js` the build writes
 * in its place.
 */
export function toServedModule(compiled: string): string {
	return compiled.replace(SIBLING_IMPORT, '$1$2$3.js$2');
}

/** Renders the demo page: the stage and what it loads, nothing else. */
export function renderDemoPage(): string {
	return [
		'<!doctype html>',
		'<html lang="en">',
		'<head>',
		'<meta charset="utf-8">',
		'<meta name="viewport" content="width=device-width, initial-scale=1">',
		`<title>${escapeText(TEXT.title)}</title>`,
		`<meta name="description" content="${escapeAttr(TEXT.description)}">`,
		`<link rel="stylesheet" href="${STYLESHEET}">`,
		`<link rel="stylesheet" href="${FONTS}">`,
		`<script type="module" src="${DEMO_MODULES}/${ENTRY}.js"></script>`,
		'</head>',
		'<body>',
		`<hhhop-stage catalogue="${DEMO_SCENARIOS}/${CATALOGUE}" steps="list">${escapeText(TEXT.fallback)}</hhhop-stage>`,
		'</body>',
		'</html>',
		'',
	].join('\n');
}

/**
 * Reads everything the demo consists of, keyed by output path relative
 * to the site root: the page, the stylesheet of the engine, its
 * modules and its scenarios. Throws when the engine is not compiled or
 * its package has no catalogue of scenarios.
 */
export function readDemo(options: Pick<BuildOptions, 'demoDir' | 'demoModulesDir'>): Map<string, string> {
	if (!existsSync(join(options.demoModulesDir, `${ENTRY}.mjs`))) {
		throw new Error(`the demo engine is not compiled: ${join(options.demoModulesDir, `${ENTRY}.mjs`)} is missing (npm run build compiles it)`);
	}
	const scenariosDir = join(options.demoDir, 'scenarios');
	if (!existsSync(join(scenariosDir, CATALOGUE))) {
		throw new Error(`the demo has no catalogue of scenarios: ${join(scenariosDir, CATALOGUE)} is missing`);
	}
	const files = new Map<string, string>();
	files.set(DEMO_PATH, renderDemoPage());
	files.set(`${DEMO_DIR}/${STYLESHEET}`, readFileSync(join(options.demoDir, 'public', STYLESHEET), 'utf8'));
	for (const name of readdirSync(options.demoModulesDir).sort()) {
		if (!name.endsWith('.mjs')) continue;
		files.set(`${DEMO_DIR}/${DEMO_MODULES}/${name.slice(0, -'.mjs'.length)}.js`, toServedModule(readFileSync(join(options.demoModulesDir, name), 'utf8')));
	}
	for (const name of readdirSync(scenariosDir).sort()) {
		if (name.endsWith('.json')) files.set(`${DEMO_DIR}/${DEMO_SCENARIOS}/${name}`, readFileSync(join(scenariosDir, name), 'utf8'));
	}
	return files;
}
