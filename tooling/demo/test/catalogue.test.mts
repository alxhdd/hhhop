/**
 * Tests of the catalogue of a stage: reading it, finding the scenario
 * an address asks for, and the catalogue of this package.
 */

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { addressOf, CATALOGUE_FORMAT, CatalogueError, entryOf, loadCatalogue, LoadError, parseCatalogue, parseScenario, requestedScenario } from '../src/index.mjs';
import type { Catalogue } from '../src/index.mjs';

/** Directory of the scenarios of the `@hhhop/demo` package (this file runs from `dist/test`). */
const SCENARIOS = join(resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), 'scenarios');
/** Name of the catalogue in that directory. */
const CATALOGUE_FILE = 'index.json';
/** A catalogue of two scenarios. */
const TWO: Catalogue = {
	format: CATALOGUE_FORMAT,
	scenarios: [
		{ id: 'first', title: 'The first', src: 'first.json' },
		{ id: 'second', title: 'The second', src: 'deeper/second.json' },
	],
};

/** Returns a copy of `TWO` whose second scenario has `fields` in place of its own. */
function withSecond(fields: Record<string, unknown>): unknown {
	return { ...TWO, scenarios: [TWO.scenarios[0], { ...TWO.scenarios[1], ...fields }] };
}

test('parseCatalogue returns a valid catalogue', () => {
	assert.deepEqual(parseCatalogue(JSON.parse(JSON.stringify(TWO))), TWO);
});

test('parseCatalogue names the first problem of a document that is not a catalogue', () => {
	const cases: Array<[unknown, string]> = [
		[[], 'invalid catalogue: the document must be an object'],
		[{ ...TWO, format: 'hhhop-demo/1' }, `invalid catalogue: format: must be "${CATALOGUE_FORMAT}"`],
		[{ ...TWO, scenarios: [] }, 'invalid catalogue: scenarios: must be a list of at least one scenario'],
		[{ ...TWO, scenarios: ['first'] }, 'invalid catalogue: scenarios[0]: must be an object'],
		[withSecond({ id: '' }), 'invalid catalogue: scenarios[1].id: must be a non-empty string'],
		[withSecond({ title: 7 }), 'invalid catalogue: scenarios[1].title: must be a non-empty string'],
		[withSecond({ src: undefined }), 'invalid catalogue: scenarios[1].src: must be a non-empty string'],
		[withSecond({ id: 'first' }), 'invalid catalogue: scenarios[1].id: "first" is the id of an earlier scenario'],
	];
	for (const [document, message] of cases) {
		assert.throws(() => parseCatalogue(document), (error: unknown) => {
			assert.ok(error instanceof CatalogueError);
			assert.equal(error.message, message);
			return true;
		});
	}
});

test('requestedScenario reads the id of the scenario from a query string', () => {
	assert.equal(requestedScenario('?scenario=files'), 'files');
	assert.equal(requestedScenario('?lang=go&scenario=a%20b'), 'a b');
	assert.equal(requestedScenario('?scenario='), undefined);
	assert.equal(requestedScenario('?lang=go'), undefined);
	assert.equal(requestedScenario(''), undefined);
});

test('addressOf names the scenario in an address and keeps the rest of it', () => {
	assert.equal(addressOf('https://example.test/demo/', 'files'), 'https://example.test/demo/?scenario=files');
	assert.equal(addressOf('https://example.test/demo/?scenario=sample&lang=go#top', 'a b'), 'https://example.test/demo/?scenario=a+b&lang=go#top');
	assert.equal(requestedScenario(new URL(addressOf('https://example.test/demo/', 'a b')).search), 'a b');
});

test('entryOf returns the scenario asked for, and the first one when none is', () => {
	assert.equal(entryOf(TWO, 'second'), TWO.scenarios[1]);
	assert.equal(entryOf(TWO), TWO.scenarios[0]);
});

test('entryOf reports an id that no scenario has, with the ids there are', () => {
	assert.throws(() => entryOf(TWO, 'third'), (error: unknown) => {
		assert.ok(error instanceof CatalogueError);
		assert.equal(error.message, 'there is no scenario "third"; the scenarios are: first, second');
		return true;
	});
});

test('loadCatalogue fetches the document and returns the checked catalogue', async () => {
	const requests: string[] = [];
	/** A `fetch` that answers with the catalogue of two scenarios. */
	const stub: typeof fetch = async (input) => {
		requests.push(String(input));
		return new Response(JSON.stringify(TWO));
	};
	assert.deepEqual(await loadCatalogue('https://example.test/scenarios/index.json', { fetch: stub }), TWO);
	assert.deepEqual(requests, ['https://example.test/scenarios/index.json']);
});

test('loadCatalogue reports a document that cannot be fetched and one that is not a catalogue', async () => {
	/** A `fetch` that finds nothing. */
	const missing: typeof fetch = async () => new Response('gone', { status: 404, statusText: 'Not Found' });
	await assert.rejects(loadCatalogue('https://example.test/index.json', { fetch: missing }), LoadError);
	/** A `fetch` that answers with a scenario document. */
	const other: typeof fetch = async () => new Response(readFileSync(join(SCENARIOS, 'sample.json'), 'utf8'));
	await assert.rejects(loadCatalogue('https://example.test/index.json', { fetch: other }), CatalogueError);
});

test('the catalogue of the package lists every scenario of its directory, with the id and the title of each', () => {
	const catalogue = parseCatalogue(JSON.parse(readFileSync(join(SCENARIOS, CATALOGUE_FILE), 'utf8')));
	const files = readdirSync(SCENARIOS).filter((name) => name.endsWith('.json') && name !== CATALOGUE_FILE).sort();
	assert.deepEqual(catalogue.scenarios.map((entry) => entry.src).sort(), files);
	for (const entry of catalogue.scenarios) {
		const scenario = parseScenario(JSON.parse(readFileSync(join(SCENARIOS, entry.src), 'utf8')));
		assert.deepEqual({ id: entry.id, title: entry.title }, { id: scenario.id, title: scenario.title });
	}
});
