/**
 * Tests of the demo: the page and what it loads are written, the
 * modules of the engine are served as scripts, the scenarios are valid,
 * and the deployment lets the page work.
 */

import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';

import { buildSite } from '../src/build.mjs';
import { DEMO_DIR, DEMO_MODULES, DEMO_PATH, DEMO_SCENARIOS, readDemo, renderDemoPage, toServedModule } from '../src/demo.mjs';
import type { BuildResult } from '../src/types.mjs';
import { DEMO_MODULES_DIR, EXPLAIN_MODULES_DIR, LIVE_DEMO, LIVE_EXPLAIN, LIVE_HOP_BY_HOP, LIVE_ONBOARDING, PACKAGE_ROOT } from './helpers.mjs';

/** What these tests use of the demo engine, which the site compiles but does not type. */
interface DemoEngine {
	parseCatalogue(document: unknown): { scenarios: Array<{ id: string; title: string; src: string }> };
	parseScenario(document: unknown): { id: string; title: string };
}

/** Directory of the one build these tests share, removed at the end. */
const temporary = mkdtempSync(join(tmpdir(), 'hhhop-site-demo-'));
after(() => rmSync(temporary, { recursive: true, force: true }));

/** The site built from the repository as it is. */
const outDir = join(temporary, 'site');
const result: BuildResult = buildSite({
	onboardingPath: LIVE_ONBOARDING,
	hopByHopDir: LIVE_HOP_BY_HOP,
	outDir,
	assetsDir: join(PACKAGE_ROOT, 'assets'),
	clientScriptPath: join(PACKAGE_ROOT, 'dist', 'src', 'client', 'site.mjs'),
	demoDir: LIVE_DEMO,
	demoModulesDir: DEMO_MODULES_DIR,
	explainDir: LIVE_EXPLAIN,
	explainModulesDir: EXPLAIN_MODULES_DIR,
});

/** Reads a file of the build. */
function readBuilt(path: string): string {
	return readFileSync(join(outDir, path), 'utf8');
}

test('the build writes the demo page with its stylesheets, its modules and its scenarios', () => {
	for (const file of [DEMO_PATH, `${DEMO_DIR}/demo.css`, `${DEMO_DIR}/fonts.css`, `${DEMO_DIR}/${DEMO_MODULES}/page.js`, `${DEMO_DIR}/${DEMO_MODULES}/stage.js`, `${DEMO_DIR}/${DEMO_SCENARIOS}/index.json`]) {
		assert.ok(result.files.includes(file), file);
	}
	assert.ok(!result.files.some((file) => file.endsWith('.mjs') || file.endsWith('.d.mts')), 'no compiled module keeps its extension');
	assert.equal(readBuilt(DEMO_PATH), renderDemoPage());
	assert.equal(readBuilt(`${DEMO_DIR}/demo.css`), readFileSync(join(LIVE_DEMO, 'public', 'demo.css'), 'utf8'));
});

test('the demo page holds the stage alone and loads only files of the build', () => {
	const html = readBuilt(DEMO_PATH);
	assert.match(html, /^<!doctype html>\n<html lang="en">/);
	assert.match(html, /<title>[^<]+<\/title>/);
	assert.match(html, /<meta name="description" content="[^"]+">/);
	assert.match(html, /<body>\n<hhhop-stage catalogue="scenarios\/index\.json" steps="list">[^<]+<\/hhhop-stage>\n<\/body>/);
	assert.ok(!/\sstyle=|\son[a-z]+="|<script>/.test(html), 'no inline style, handler or script');
	const urls = [...html.matchAll(/\s(?:href|src|catalogue)="([^"]*)"/g)].map((match) => match[1]!);
	assert.equal(urls.length, 4);
	for (const url of urls) {
		assert.ok(!/^[a-z]+:|^\/|^#|^$/.test(url), `"${url}" is not a relative URL`);
		assert.ok(existsSync(resolve(dirname(join(outDir, DEMO_PATH)), url)), `"${url}" does not resolve to a file`);
	}
	for (const match of readBuilt(`${DEMO_DIR}/fonts.css`).matchAll(/url\(([^)]+)\)/g)) {
		assert.ok(existsSync(resolve(join(outDir, DEMO_DIR), match[1]!)), `fonts.css: ${match[1]} does not resolve`);
	}
	for (const file of [`${DEMO_DIR}/demo.css`, `${DEMO_DIR}/fonts.css`]) assert.ok(!/https?:|@import/.test(readBuilt(file)), file);
});

test('every page of the site links to the demo, which is not a page of the generator', () => {
	assert.ok(!result.pages.includes(DEMO_PATH));
	for (const page of result.pages) assert.match(readBuilt(page), /<a href="(?:\.\.\/)*(?:\.\/)?demo\/index\.html">Demo<\/a>/, page);
});

test('a module of the engine imports its siblings as the scripts the build writes', () => {
	assert.equal(
		toServedModule("import { a } from './a.mjs';\nimport './b.mjs';\nexport { c } from \"./c.mjs\";\nconst text = 'page.mjs';\n"),
		"import { a } from './a.js';\nimport './b.js';\nexport { c } from \"./c.js\";\nconst text = 'page.mjs';\n",
	);
	const modules = result.files.filter((file) => file.startsWith(`${DEMO_DIR}/${DEMO_MODULES}/`));
	assert.ok(modules.length > 5);
	let imports = 0;
	for (const file of modules) {
		for (const match of readBuilt(file).matchAll(/^(?:import\s*|(?:import|export)\b[^'"\n]*\bfrom\s*)['"]([^'"]+)['"];?$/gm)) {
			const specifier = match[1]!;
			assert.match(specifier, /^\.\/[a-z-]+\.js$/, `${file} imports ${specifier}`);
			assert.ok(result.files.includes(`${DEMO_DIR}/${DEMO_MODULES}/${specifier.slice(2)}`), `${file} imports ${specifier}, which the build does not write`);
			imports++;
		}
	}
	assert.ok(imports > 10);
});

test('the catalogue of the demo is valid and names valid scenarios of the build', async () => {
	const engine = await import(pathToFileURL(join(DEMO_MODULES_DIR, 'index.mjs')).href) as DemoEngine;
	const catalogue = engine.parseCatalogue(JSON.parse(readBuilt(`${DEMO_DIR}/${DEMO_SCENARIOS}/index.json`)));
	for (const entry of catalogue.scenarios) {
		const file = `${DEMO_DIR}/${DEMO_SCENARIOS}/${entry.src}`;
		assert.ok(result.files.includes(file), file);
		const scenario = engine.parseScenario(JSON.parse(readBuilt(file)));
		assert.deepEqual({ id: scenario.id, title: scenario.title }, { id: entry.id, title: entry.title });
	}
});

test('a build without the compiled engine or without a catalogue says what is missing', () => {
	assert.throws(() => readDemo({ demoDir: LIVE_DEMO, demoModulesDir: join(temporary, 'nowhere') }), /the demo engine is not compiled/);
	assert.throws(() => readDemo({ demoDir: join(temporary, 'nowhere'), demoModulesDir: DEMO_MODULES_DIR }), /the demo has no catalogue of scenarios/);
});

test('the Content-Security-Policy of the deployment lets the demo fetch its scenarios', () => {
	assert.match(readFileSync(join(PACKAGE_ROOT, 'nginx', 'default.conf'), 'utf8'), /add_header Content-Security-Policy "[^"]*; connect-src 'self';[^"]*" always;/);
});

test('the image is built with the sources, the stylesheet and the scenarios of the demo engine in its context', () => {
	const dockerfile = readFileSync(join(PACKAGE_ROOT, 'Dockerfile'), 'utf8');
	const ignore = readFileSync(join(PACKAGE_ROOT, 'Dockerfile.dockerignore'), 'utf8');
	for (const path of ['tooling/demo/src', 'tooling/demo/public/demo.css', 'tooling/demo/scenarios']) {
		assert.ok(dockerfile.includes(`COPY ${path} /repo/${path}\n`), `Dockerfile must copy ${path}`);
		assert.ok(ignore.includes(`!${path}\n`), `Dockerfile.dockerignore must let ${path} into the build context`);
	}
});
