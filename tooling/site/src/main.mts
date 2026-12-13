/**
 * CLI entry point of the site build.
 *
 * Usage: `npm run build` (or `node dist/src/main.mjs`).
 *
 * Reads the repository's `ONBOARDING.md`, `spec/hop-by-hop/` and the
 * demo engine in `tooling/demo/`, and writes the site to
 * `tooling/site/dist/site/`. Exits with a non-zero code and a message
 * naming the offending place when a document does not have the
 * expected structure.
 */

import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildSite } from './build.mjs';
import { StructureError } from './parse.mjs';

/** Root of the `@hhhop/site` package (this file runs from `dist/src`). */
const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
/** Root of the repository. */
const REPO_ROOT = resolve(PACKAGE_ROOT, '..', '..');

/** Runs the build with the repository's paths and reports the result. */
function main(): void {
	const outDir = join(PACKAGE_ROOT, 'dist', 'site');
	try {
		const result = buildSite({
			onboardingPath: join(REPO_ROOT, 'ONBOARDING.md'),
			hopByHopDir: join(REPO_ROOT, 'spec', 'hop-by-hop'),
			outDir,
			assetsDir: join(PACKAGE_ROOT, 'assets'),
			clientScriptPath: join(PACKAGE_ROOT, 'dist', 'src', 'client', 'site.mjs'),
			demoDir: join(REPO_ROOT, 'tooling', 'demo'),
			demoModulesDir: join(PACKAGE_ROOT, 'dist', 'demo'),
			explainDir: join(REPO_ROOT, 'tooling', 'explain'),
			explainModulesDir: join(PACKAGE_ROOT, 'dist', 'explain'),
		});
		console.log(`wrote ${result.pages.length} pages (${result.files.length} files) to ${relative(process.cwd(), outDir) || '.'}`);
	} catch (error) {
		if (!(error instanceof StructureError)) throw error;
		console.error(`${error.document} does not have the expected structure: ${error.message}`);
		process.exitCode = 1;
	}
}

main();
