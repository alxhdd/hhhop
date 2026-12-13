/**
 * Source in the address of a page: a link can carry the code the field
 * opens with, as a parameter of the query (`?code=…`).
 */

/** Name of the query parameter that carries the source, unless another is asked for. */
export const CODE_PARAMETER = 'code';

/**
 * Returns the source the query `query` (`location.search`, with or
 * without its `?`) carries in `parameter`, or `undefined` when the
 * parameter is absent or empty. Line ends come back as `\n`.
 */
export function codeFromQuery(query: string, parameter: string = CODE_PARAMETER): string | undefined {
	const code = new URLSearchParams(query).get(parameter);
	return code === null || code === '' ? undefined : code.replace(/\r\n?/g, '\n');
}

/**
 * Returns the query, without a `?`, that carries `code` in `parameter`:
 * what a link to the explainer puts after the `?` of its address.
 */
export function queryForCode(code: string, parameter: string = CODE_PARAMETER): string {
	return new URLSearchParams([[parameter, code]]).toString();
}
