/**
 * The build: ONBOARDING.md, the Hop by Hop directory and the demo
 * engine in, a directory of plain files out.
 *
 * One call reads the documents, parses them, renders every page in
 * memory, reads the demo and only then replaces the output directory,
 * so a document with a broken structure never leaves a partial site
 * behind. The build is deterministic, needs no network access and
 * writes nothing outside its output directory.
 */

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { readDemo } from './demo.mjs';
import { readExplain } from './explain.mjs';
import { parseHopByHop, readHopByHopSources } from './hop-by-hop.mjs';
import { FEATURES_INDEX_PATH, featurePath, hopPath, HOPS_ALL_PATH, HOPS_INDEX_PATH, LANDING_PATH, SCRIPT_PATH, STYLESHEET_PATH } from './layout.mjs';
import { renderFeature } from './pages/feature.mjs';
import { renderFeaturesIndex } from './pages/features-index.mjs';
import { renderHop } from './pages/hop.mjs';
import { renderHopsAll } from './pages/hops-all.mjs';
import { renderHopsIndex } from './pages/hops-index.mjs';
import { renderLanding } from './pages/landing.mjs';
import { parseOnboarding } from './parse.mjs';
import type { BuildOptions, BuildResult, HopByHopModel, SiteModel } from './types.mjs';

/** The empty export `tsc` appends to a module without imports or exports. */
const EMPTY_EXPORT = /^export \{\};?\s*$/m;
/** Any module syntax left in the browser script; it must run as a classic script. */
const MODULE_SYNTAX = /^\s*(?:import|export)\b/m;

/** Renders every page of the site, keyed by output path relative to the site root. */
export function renderSite(model: SiteModel, hopByHop: HopByHopModel): Map<string, string> {
	const pages = new Map<string, string>();
	pages.set(LANDING_PATH, renderLanding(model));
	pages.set(FEATURES_INDEX_PATH, renderFeaturesIndex(model));
	model.features.forEach((feature, index) => pages.set(featurePath(feature), renderFeature(model, index)));
	pages.set(HOPS_INDEX_PATH, renderHopsIndex(hopByHop));
	pages.set(HOPS_ALL_PATH, renderHopsAll(hopByHop));
	for (const entry of hopByHop.hops) {
		if (entry.written) pages.set(hopPath(entry.written), renderHop(hopByHop, entry.written));
	}
	return pages;
}

/**
 * Turns the compiled browser module into a classic script, so it loads
 * with `defer` from `file://` as well: drops the empty export `tsc`
 * appends and wraps the code in a function scope.
 */
export function toClassicScript(compiled: string): string {
	const code = compiled.replace(EMPTY_EXPORT, '').trim();
	if (MODULE_SYNTAX.test(code)) {
		throw new Error('the browser script must not import or export anything: it is loaded as a classic script');
	}
	return `(function () {\n'use strict';\n${code}\n})();\n`;
}

/**
 * Empties the output directory. Refuses a non-empty directory that does
 * not look like a previous build, so a wrong path cannot delete
 * unrelated files.
 */
function resetOutputDirectory(outDir: string): void {
	if (existsSync(outDir)) {
		const previousBuild = existsSync(join(outDir, LANDING_PATH)) && existsSync(join(outDir, STYLESHEET_PATH));
		if (readdirSync(outDir).length > 0 && !previousBuild) {
			throw new Error(`refusing to replace ${outDir}: it is not empty and does not look like a previous build of the site`);
		}
		rmSync(outDir, { recursive: true, force: true });
	}
	mkdirSync(outDir, { recursive: true });
}

/** Lists the files under `directory`, as sorted paths relative to it. */
function listFiles(directory: string): string[] {
	return readdirSync(directory, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => join(entry.parentPath, entry.name).slice(directory.length + 1).replaceAll('\\', '/'))
		.sort();
}

/**
 * Builds the site. Throws `StructureError` when ONBOARDING.md or a
 * document of Hop by Hop does not have the expected structure; in that
 * case the output directory is left as it was.
 */
export function buildSite(options: BuildOptions): BuildResult {
	const model = parseOnboarding(readFileSync(options.onboardingPath, 'utf8'));
	const hopByHop = parseHopByHop(readHopByHopSources(options.hopByHopDir));
	const pages = renderSite(model, hopByHop);
	const script = toClassicScript(readFileSync(options.clientScriptPath, 'utf8'));
	const demo = readDemo(options);
	const explain = readExplain(options);

	resetOutputDirectory(options.outDir);
	cpSync(options.assetsDir, options.outDir, { recursive: true });
	writeFileSync(join(options.outDir, SCRIPT_PATH), script);
	for (const [path, text] of [...pages, ...demo, ...explain]) {
		const target = join(options.outDir, path);
		mkdirSync(dirname(target), { recursive: true });
		writeFileSync(target, text);
	}
	return { pages: [...pages.keys()], files: listFiles(options.outDir) };
}
