/**
 * Tests of the explainer: the page and what it loads are written, the
 * modules are served as scripts, and the image has what the build needs.
 */

import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';

import { buildSite } from '../src/build.mjs';
import { EXPLAIN_DIR, EXPLAIN_MODULES, EXPLAIN_PATH, readExplain, renderExplainPage } from '../src/explain.mjs';
import type { BuildResult } from '../src/types.mjs';
import { DEMO_MODULES_DIR, EXPLAIN_MODULES_DIR, LIVE_DEMO, LIVE_EXPLAIN, LIVE_HOP_BY_HOP, LIVE_ONBOARDING, PACKAGE_ROOT } from './helpers.mjs';

/** Directory of the one build these tests share, removed at the end. */
const temporary = mkdtempSync(join(tmpdir(), 'hhhop-site-explain-'));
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

test('the build writes the explainer page with its stylesheet and its modules', () => {
	for (const file of [EXPLAIN_PATH, `${EXPLAIN_DIR}/explain.css`, `${EXPLAIN_DIR}/${EXPLAIN_MODULES}/page.js`, `${EXPLAIN_DIR}/${EXPLAIN_MODULES}/element.js`]) {
		assert.ok(result.files.includes(file), file);
	}
	assert.equal(readBuilt(EXPLAIN_PATH), renderExplainPage());
	assert.equal(readBuilt(`${EXPLAIN_DIR}/explain.css`), readFileSync(join(LIVE_EXPLAIN, 'public', 'explain.css'), 'utf8'));
});

test('the explainer page holds the element with its sample and loads only files of the build', () => {
	const html = readBuilt(EXPLAIN_PATH);
	assert.match(html, /<hhhop-explain param><pre>type ItemAmount integer\n\tmin 1\n/);
	assert.match(html, /op add\(item Item\) -&gt; void on fail TooMuch/);
	assert.ok(!/\sstyle=|\son[a-z]+="|<script>/.test(html), 'no inline style, handler or script');
	const urls = [...html.matchAll(/\s(?:href|src)="([^"]*)"/g)].map((match) => match[1]!);
	assert.equal(urls.length, 3);
	for (const url of urls) {
		assert.ok(!/^[a-z]+:|^\/|^#|^$/.test(url), `"${url}" is not a relative URL`);
		assert.ok(existsSync(resolve(dirname(join(outDir, EXPLAIN_PATH)), url)), `"${url}" does not resolve to a file`);
	}
	assert.ok(!/https?:|@import/.test(readBuilt(`${EXPLAIN_DIR}/explain.css`)));
});

test('a module of the explainer imports its siblings as the scripts the build writes', () => {
	const modules = result.files.filter((file) => file.startsWith(`${EXPLAIN_DIR}/${EXPLAIN_MODULES}/`));
	assert.ok(modules.length > 5);
	let imports = 0;
	for (const file of modules) {
		for (const match of readBuilt(file).matchAll(/^(?:import\s*|(?:import|export)\b[^'"\n]*\bfrom\s*)['"]([^'"]+)['"];?$/gm)) {
			const specifier = match[1]!;
			assert.match(specifier, /^\.\/[a-z-]+\.js$/, `${file} imports ${specifier}`);
			assert.ok(result.files.includes(`${EXPLAIN_DIR}/${EXPLAIN_MODULES}/${specifier.slice(2)}`), `${file} imports ${specifier}, which the build does not write`);
			imports++;
		}
	}
	assert.ok(imports > 5);
});

test('a build without the compiled explainer says what is missing', () => {
	assert.throws(() => readExplain({ explainDir: LIVE_EXPLAIN, explainModulesDir: join(temporary, 'nowhere') }), /the explainer is not compiled/);
});

test('the image is built with the sources and the stylesheet of the explainer in its context', () => {
	const dockerfile = readFileSync(join(PACKAGE_ROOT, 'Dockerfile'), 'utf8');
	const ignore = readFileSync(join(PACKAGE_ROOT, 'Dockerfile.dockerignore'), 'utf8');
	for (const path of ['tooling/explain/src', 'tooling/explain/public/explain.css']) {
		assert.ok(dockerfile.includes(`COPY ${path} /repo/${path}\n`), `Dockerfile must copy ${path}`);
		assert.ok(ignore.includes(`!${path}\n`), `Dockerfile.dockerignore must let ${path} into the build context`);
	}
});
