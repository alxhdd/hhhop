/**
 * hhhop explainer: public entry point.
 *
 * The core is browser-safe: no DOM, no Node APIs, zero runtime
 * dependencies. `explain` reads a whole source and `explainLine` one
 * line; both split a line into fragments and give each one they
 * recognise a short explanation, with the section of the
 * specification it rests on. `readSheet` reads a source for the field
 * of the page, up to its limit of lines, and `codeFromQuery` and
 * `queryForCode` carry a source in the address of a page. `figureRows`
 * breaks a line into rows that fit a width, and `wirePaths` lays the
 * wires from the fragments of a row to their notes.
 *
 * What draws on a page is apart: `./view` mounts an explainer into an
 * element, and `./element` is the `<hhhop-explain>` tag.
 */

export * from './types.mjs';
export { explainLine } from './line.mjs';
export { CODE_PARAMETER, codeFromQuery, queryForCode } from './link.mjs';
export { figureRows } from './rows.mjs';
export { caretLine, MAX_LINES, readSheet, rowAt } from './sheet.mjs';
export { explain } from './source.mjs';
export { SPEC_VERSION } from './texts.mjs';
export { wirePaths, wirePoints, wireRoom } from './wires.mjs';
