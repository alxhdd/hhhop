/**
 * Tests of loading a scenario: the request, and each way it can fail.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { LoadError, loadScenario, ScenarioError } from '../src/index.mjs';

/** Root of the `@hhhop/demo` package (this file runs from `dist/test`). */
const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
/** Text of the sample scenario. */
const SAMPLE = readFileSync(join(PACKAGE_ROOT, 'scenarios', 'sample.json'), 'utf8');
/** Address the tests ask for; nothing is fetched from it. */
const URL_OF_SAMPLE = 'https://example.test/scenarios/sample.json';

/** Returns a `fetch` that answers every request with `body` and `status`, and notes what it was asked. */
function answering(body: string, status = 200, statusText = ''): { fetch: typeof fetch; requests: Array<{ url: string; signal: AbortSignal | undefined }> } {
	const requests: Array<{ url: string; signal: AbortSignal | undefined }> = [];
	/** The stand-in for the global `fetch`. */
	const stub: typeof fetch = async (input, init) => {
		requests.push({ url: String(input), signal: init?.signal ?? undefined });
		return new Response(body, { status, statusText });
	};
	return { fetch: stub, requests };
}

test('loadScenario fetches the document and returns the checked scenario', async () => {
	const { fetch: stub, requests } = answering(SAMPLE);
	const controller = new AbortController();
	const scenario = await loadScenario(URL_OF_SAMPLE, { fetch: stub, signal: controller.signal });
	assert.equal(scenario.id, 'sample');
	assert.deepEqual(requests, [{ url: URL_OF_SAMPLE, signal: controller.signal }]);
});

test('loadScenario reports an answer that is not a success', async () => {
	const { fetch: stub } = answering('gone', 404, 'Not Found');
	await assert.rejects(loadScenario(URL_OF_SAMPLE, { fetch: stub }), (error: unknown) => {
		assert.ok(error instanceof LoadError);
		assert.equal(error.url, URL_OF_SAMPLE);
		assert.equal(error.message, `${URL_OF_SAMPLE}: the server answered 404 Not Found`);
		return true;
	});
});

test('loadScenario reports a request that fails', async () => {
	const failure = new TypeError('network down');
	/** A `fetch` that never reaches a server. */
	const stub: typeof fetch = async () => { throw failure; };
	await assert.rejects(loadScenario(URL_OF_SAMPLE, { fetch: stub }), (error: unknown) => {
		assert.ok(error instanceof LoadError);
		assert.equal(error.message, `${URL_OF_SAMPLE}: the request failed: network down`);
		assert.equal(error.cause, failure);
		return true;
	});
});

test('loadScenario reports a document that is not JSON', async () => {
	const { fetch: stub } = answering('<!doctype html>');
	await assert.rejects(loadScenario(URL_OF_SAMPLE, { fetch: stub }), (error: unknown) => {
		assert.ok(error instanceof LoadError);
		assert.match(error.message, /the document is not JSON/);
		return true;
	});
});

test('loadScenario reports a document that is JSON but not a valid scenario', async () => {
	const { fetch: stub } = answering(SAMPLE.replace('"start": "prose"', '"start": "intro"'));
	await assert.rejects(loadScenario(URL_OF_SAMPLE, { fetch: stub }), (error: unknown) => {
		assert.ok(error instanceof ScenarioError);
		assert.deepEqual(error.issues.map((issue) => issue.code), ['unknown-step']);
		return true;
	});
});
