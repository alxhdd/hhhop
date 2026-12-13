/**
 * Loading a document over the network: fetch it, read it as JSON and,
 * for a scenario, check it.
 */

import { parseScenario } from './scenario.mjs';
import type { LoadOptions, Scenario } from './types.mjs';

/**
 * Thrown when a document cannot be fetched or is not JSON. A document
 * that is JSON but not a valid scenario gives `ScenarioError`.
 */
export class LoadError extends Error {
	/** Address of the document. */
	public readonly url: string;

	/** Builds the error for the document at `url`; `cause` is the error underneath, when there is one. */
	public constructor(url: string, message: string, cause?: unknown) {
		super(`${url}: ${message}`, cause === undefined ? undefined : { cause });
		this.name = 'LoadError';
		this.url = url;
	}
}

/** Returns the message of a thrown value. */
function reasonOf(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

/**
 * Fetches the document at `url` and returns it as parsed JSON. Throws
 * `LoadError` when the document cannot be fetched or is not JSON.
 */
export async function fetchDocument(url: string | URL, options: LoadOptions = {}): Promise<unknown> {
	const address = String(url);
	const fetcher = options.fetch ?? fetch;
	let response: Response;
	try {
		response = await fetcher(url, options.signal ? { signal: options.signal } : undefined);
	} catch (error) {
		throw new LoadError(address, `the request failed: ${reasonOf(error)}`, error);
	}
	if (!response.ok) {
		throw new LoadError(address, `the server answered ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`);
	}
	try {
		return await response.json();
	} catch (error) {
		throw new LoadError(address, `the document is not JSON: ${reasonOf(error)}`, error);
	}
}

/**
 * Fetches the scenario document at `url` and returns it checked.
 * Throws `LoadError` when the document cannot be fetched or is not
 * JSON, and `ScenarioError` when it is not a valid scenario.
 */
export async function loadScenario(url: string | URL, options: LoadOptions = {}): Promise<Scenario> {
	return parseScenario(await fetchDocument(url, options));
}
