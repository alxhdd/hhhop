/**
 * The catalogue of a stage: the scenarios it offers, each with its id,
 * its title and the address of its document. An address of the stage
 * names the scenario to show by that id, in the parameter `scenario`.
 * Nothing here touches the DOM.
 */

import { fetchDocument } from './load.mjs';
import type { Catalogue, CatalogueEntry, CatalogueFormat, LoadOptions } from './types.mjs';

/** Format tag this version of the engine reads. */
export const CATALOGUE_FORMAT: CatalogueFormat = 'hhhop-demo-catalogue/1';
/** Name of the parameter of an address that carries the id of the scenario to show. */
export const SCENARIO_PARAMETER = 'scenario';

/** Thrown for a document that is not a valid catalogue, and for an id no scenario of a catalogue has. */
export class CatalogueError extends Error {
	/** Builds the error; `message` names the place and the problem. */
	public constructor(message: string) {
		super(message);
		this.name = 'CatalogueError';
	}
}

/** Tells whether `value` is a non-empty string. */
function isText(value: unknown): value is string {
	return typeof value === 'string' && value !== '';
}

/**
 * Checks a parsed catalogue document and returns it. Throws
 * `CatalogueError`, naming the first problem, when the document is not
 * a catalogue: it needs the format tag and at least one scenario, and
 * every scenario a non-empty `id`, `title` and `src`, the ids all
 * different.
 */
export function parseCatalogue(document: unknown): Catalogue {
	if (typeof document !== 'object' || document === null || Array.isArray(document)) {
		throw new CatalogueError('invalid catalogue: the document must be an object');
	}
	const { format, scenarios } = document as Record<string, unknown>;
	if (format !== CATALOGUE_FORMAT) throw new CatalogueError(`invalid catalogue: format: must be "${CATALOGUE_FORMAT}"`);
	if (!Array.isArray(scenarios) || scenarios.length === 0) {
		throw new CatalogueError('invalid catalogue: scenarios: must be a list of at least one scenario');
	}
	const entries: CatalogueEntry[] = [];
	scenarios.forEach((scenario: unknown, index) => {
		const where = `scenarios[${index}]`;
		if (typeof scenario !== 'object' || scenario === null || Array.isArray(scenario)) {
			throw new CatalogueError(`invalid catalogue: ${where}: must be an object`);
		}
		const { id, title, src } = scenario as Record<string, unknown>;
		if (!isText(id)) throw new CatalogueError(`invalid catalogue: ${where}.id: must be a non-empty string`);
		if (!isText(title)) throw new CatalogueError(`invalid catalogue: ${where}.title: must be a non-empty string`);
		if (!isText(src)) throw new CatalogueError(`invalid catalogue: ${where}.src: must be a non-empty string`);
		if (entries.some((entry) => entry.id === id)) throw new CatalogueError(`invalid catalogue: ${where}.id: "${id}" is the id of an earlier scenario`);
		entries.push({ id, title, src });
	});
	return { format: CATALOGUE_FORMAT, scenarios: entries };
}

/**
 * Fetches the catalogue document at `url` and returns it checked.
 * Throws `LoadError` when the document cannot be fetched or is not
 * JSON, and `CatalogueError` when it is not a valid catalogue.
 */
export async function loadCatalogue(url: string | URL, options: LoadOptions = {}): Promise<Catalogue> {
	return parseCatalogue(await fetchDocument(url, options));
}

/**
 * Returns the id of the scenario the query string `search` asks for,
 * e.g. `files` for `?scenario=files`, or `undefined` when it asks for
 * none.
 */
export function requestedScenario(search: string): string | undefined {
	return new URLSearchParams(search).get(SCENARIO_PARAMETER) || undefined;
}

/**
 * Returns the address `href` changed to ask for the scenario `id`:
 * whatever else it carries stays as it is.
 */
export function addressOf(href: string, id: string): string {
	const address = new URL(href);
	address.searchParams.set(SCENARIO_PARAMETER, id);
	return address.href;
}

/**
 * Returns the scenario of `catalogue` with the id `id`, or the first
 * one when no id is given. Throws `CatalogueError`, listing the ids
 * there are, when no scenario has that id.
 */
export function entryOf(catalogue: Catalogue, id?: string): CatalogueEntry {
	const entry = id === undefined ? catalogue.scenarios[0] : catalogue.scenarios.find((each) => each.id === id);
	if (!entry) {
		throw new CatalogueError(`there is no scenario "${id}"; the scenarios are: ${catalogue.scenarios.map((each) => each.id).join(', ')}`);
	}
	return entry;
}
