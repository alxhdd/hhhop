/**
 * Tests of the explainer: every line comes back whole, every construct
 * of the first increment is explained with a section of the
 * specification that exists, and nothing else is guessed.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { explain, explainLine, SPEC_VERSION } from '../src/index.mjs';
import type { ExplainedLine, Fragment, FragmentKind, OwnerKind } from '../src/index.mjs';
import { allEntries } from '../src/texts.mjs';

/** Root of the `@hhhop/explain` package (this file runs from `dist/test`). */
const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
/** Text of the sample source. */
const SAMPLE = readFileSync(join(PACKAGE_ROOT, 'test', 'fixtures', 'sample.hhhop'), 'utf8');
/** Text of the specification the explanations are drawn from. */
const SPECIFICATION = readFileSync(join(PACKAGE_ROOT, '..', '..', 'spec', `hhhop-spec-v${SPEC_VERSION}.md`), 'utf8');

/** Returns the fragments of `line`, read as a line of `owner`, without the whitespace: each as its text, its kind and its section. */
function parts(line: string, owner?: OwnerKind): Array<[string, FragmentKind, string?]> {
	return explainLine(line, owner)
		.fragments.filter((part) => part.kind !== 'space')
		.map((part): [string, FragmentKind, string?] => (part.spec === undefined ? [part.text, part.kind] : [part.text, part.kind, part.spec]));
}

/** Returns the line of the explained sample whose text, without its indentation, is `text`. */
function sampleLine(explained: ExplainedLine[], text: string): ExplainedLine {
	const found = explained.find((line) => textOf(line.fragments).trim() === text);
	assert.ok(found, `the sample has no line "${text}"`);
	return found;
}

/** Joins the texts of `fragments`. */
function textOf(fragments: readonly Fragment[]): string {
	return fragments.map((part) => part.text).join('');
}

test('the fragments of every line of the sample give back the line', () => {
	const lines = SAMPLE.split('\n');
	const explained = explain(SAMPLE);
	assert.equal(explained.length, lines.length);
	explained.forEach((line, index) => {
		assert.equal(line.number, index + 1);
		assert.equal(textOf(line.fragments), lines[index]);
	});
});

test('nothing in the sample is left unrecognised', () => {
	for (const line of explain(SAMPLE)) {
		assert.notEqual(line.role, 'unknown', `line ${line.number}`);
		for (const part of line.fragments) assert.notEqual(part.kind, 'unknown', `line ${line.number}: "${part.text}"`);
	}
});

test('a fragment is explained exactly when it is neither whitespace nor unrecognised', () => {
	const source = `${SAMPLE}\nclass Cart\n\tstate items Item[]\n\top add(item object) -> deferred bool\n`;
	for (const line of explain(source)) {
		for (const part of line.fragments) {
			const silent = part.kind === 'space' || part.kind === 'unknown';
			assert.equal(part.explanation === undefined, silent, `line ${line.number}: "${part.text}"`);
			assert.equal(part.spec === undefined, silent, `line ${line.number}: "${part.text}"`);
			assert.notEqual(part.text, '');
		}
	}
});

test('every explanation names a section the specification has', () => {
	const entries = allEntries();
	assert.ok(entries.length > 0);
	for (const entry of entries) {
		assert.notEqual(entry.explanation.trim(), '');
		const heading = entry.spec.includes('.') ? `### ${entry.spec} ` : `## ${entry.spec}. `;
		assert.ok(SPECIFICATION.includes(`\n${heading}`), `no section ${entry.spec} in the specification`);
	}
});

test('lines of any shape come back whole', () => {
	const lines = ['', '   ', '\t\t', '\t// only a comment  ', '~', '~~ twice', 'op', 'op (', 'op add(a, b', 'struct', 'struct lower', 'type IMPL string', 'enum E float', 'enum E string a = 1,, b', 'const x integer = 1', 'const X =', 'const X integer = IMPL', 'guarantees', 'guarantees purity:', 'requires:   ', 'a b c d', '\tfn x() -> Map<string, fn(A) -> B>', 'op f(a string = ~ the user\'s (display) name, b bool) -> void', '```ts', 'x = "//"  // tail', 'żółć 🙂 ~ ¿', 'reference', 'reference lang', 'reference lang Type Script'];
	const owners: OwnerKind[] = ['root', 'type', 'struct', 'field', 'enum', 'variant', 'error', 'const', 'interface', 'class', 'op', 'requires', 'guarantees', 'effects', 'example', 'scenarios', 'scenario', 'visibility', 'concurrency', 'invariants', 'steps', 'iterate', 'match', 'call', 'unknown'];
	for (const line of lines) {
		for (const owner of owners) assert.equal(textOf(explainLine(line, owner).fragments), line, `"${line}" under ${owner}`);
	}
	const source = lines.join('\r\n');
	assert.deepEqual(explain(source).map((line) => textOf(line.fragments)), lines);
});

test('a comment and a blank line', () => {
	assert.deepEqual(explainLine('').fragments, []);
	assert.equal(explainLine('\t ').role, 'blank');
	assert.deepEqual(explainLine('\t ').fragments, [{ text: '\t ', kind: 'space' }]);
	assert.equal(explainLine('\t// a note').role, 'comment');
	assert.deepEqual(parts('// a note'), [['// a note', 'comment', '3.2']]);
	assert.deepEqual(parts('\tmax 999 // the largest', 'type'), [['max', 'constraint', '5.1'], ['999', 'value', '5.1'], ['// the largest', 'comment', '3.2']]);
	assert.deepEqual(parts('~ see https://example.com/docs'), [['~', 'sign', '3.3'], ['see https://example.com/docs', 'prose', '3.3']]);
});

test('prose says what its owner makes of it', () => {
	const prose = (owner: OwnerKind): string | undefined => explainLine('\t~ words', owner).fragments.find((part) => part.kind === 'prose')?.spec;
	assert.equal(prose('root'), '3.3');
	assert.equal(prose('type'), '5.1');
	assert.equal(prose('field'), '5.1');
	assert.equal(prose('error'), '6.1');
	assert.equal(prose('interface'), '8');
	assert.equal(prose('requires'), '12.1');
	assert.equal(prose('guarantees'), '12.2');
	assert.equal(prose('unknown'), '3.3');
	assert.equal(explainLine('~ words', 'struct').role, 'prose');
});

test('the reference lang directive', () => {
	assert.equal(explainLine('reference lang TypeScript').role, 'directive');
	assert.deepEqual(parts('reference lang TypeScript'), [['reference lang', 'keyword', '4'], ['TypeScript', 'value', '4']]);
});

test('type and its constraint lines', () => {
	const line = explainLine('type CallId string');
	assert.equal(line.role, 'type');
	assert.equal(line.opens, 'type');
	assert.deepEqual(parts('type CallId string'), [['type', 'keyword', '5.1'], ['CallId', 'name', '5'], ['string', 'type', '4']]);
	assert.deepEqual(parts('type Identifier integer | string'), [['type', 'keyword', '5.1'], ['Identifier', 'name', '5'], ['integer', 'type', '4'], ['|', 'sign', '5.2'], ['string', 'type', '4']]);
	assert.equal(explainLine('\tnonEmpty', 'type').role, 'constraint');
	assert.deepEqual(parts('\tnonEmpty', 'type'), [['nonEmpty', 'constraint', '5.1']]);
	assert.deepEqual(parts('\toneOf a, b, c', 'type'), [['oneOf', 'constraint', '5.1'], ['a, b, c', 'value', '5.1']]);
	assert.deepEqual(parts('\tsecret', 'field'), [['secret', 'constraint', '5.1']]);
	assert.deepEqual(parts('\tdivisible by the page size', 'type'), [['divisible by the page size', 'unknown']]);
	assert.deepEqual(parts('type UserData IMPL'), [['type', 'keyword', '5.1'], ['UserData', 'name', '5'], ['IMPL', 'unknown']]);
});

test('struct and its fields', () => {
	assert.deepEqual(parts('struct ToolSpec'), [['struct', 'keyword', '5.4'], ['ToolSpec', 'name', '5']]);
	assert.equal(explainLine('struct ToolSpec').opens, 'struct');
	const field = explainLine('\tname ToolName', 'struct');
	assert.equal(field.role, 'field');
	assert.equal(field.opens, 'field');
	assert.deepEqual(parts('\tname ToolName', 'struct'), [['name', 'name', '5.4'], ['ToolName', 'type', '5']]);
	assert.deepEqual(parts('\ttags string[]?', 'struct'), [['tags', 'name', '5.4'], ['string', 'type', '4'], ['[]', 'sign', '4'], ['?', 'sign', '5.8']]);
	assert.deepEqual(parts('\tretries integer = 3', 'struct'), [['retries', 'name', '5.4'], ['integer', 'type', '4'], ['=', 'sign', '5.4'], ['3', 'value', '5.4']]);
	assert.deepEqual(parts('\texpectedVersion Version? ~ omit to skip', 'struct'), [['expectedVersion', 'name', '5.4'], ['Version', 'type', '5'], ['?', 'sign', '5.8'], ['~', 'sign', '3.3'], ['omit to skip', 'prose', '3.3']]);
	assert.deepEqual(parts('\tlimits Dict<CallId, ItemAmount>', 'struct'), [['limits', 'name', '5.4'], ['Dict', 'type', '4'], ['<', 'sign', '4'], ['CallId', 'type', '5'], [',', 'sign', '4'], ['ItemAmount', 'type', '5'], ['>', 'sign', '4']]);
	assert.deepEqual(parts('\ttype string', 'struct'), [['type', 'name', '5.4'], ['string', 'type', '4']]);
	assert.deepEqual(parts('\tname string = ~ the name of the user', 'struct'), [['name', 'name', '5.4'], ['string', 'type', '4'], ['=', 'sign', '5.4'], ['~ the name of the user', 'value', '5.4']]);
	assert.deepEqual(parts('\tamount integer = 1 ~ one unless said otherwise', 'struct'), [['amount', 'name', '5.4'], ['integer', 'type', '4'], ['=', 'sign', '5.4'], ['1 ~ one unless said otherwise', 'unknown']]);
});

test('enum, its members and its single-line form', () => {
	assert.deepEqual(parts('enum Decision string'), [['enum', 'keyword', '5.3'], ['Decision', 'name', '5'], ['string', 'type', '5.3']]);
	assert.equal(explainLine('enum Decision string').opens, 'enum');
	assert.equal(explainLine('\tallow', 'enum').role, 'member');
	assert.deepEqual(parts('\tallow', 'enum'), [['allow', 'name', '5.3']]);
	assert.deepEqual(parts('\twaiting oczekuje na uruchomienie', 'enum'), [['waiting', 'name', '5.3'], ['oczekuje na uruchomienie', 'value', '5.3']]);
	assert.notEqual(explainLine('\tallow', 'enum').fragments[1]?.explanation, explainLine('\tallow 1', 'enum').fragments[1]?.explanation);
	assert.deepEqual(parts("enum Location string gdynia = 'Gdynia, PL', london = 'London'"), [
		['enum', 'keyword', '5.3'], ['Location', 'name', '5'], ['string', 'type', '5.3'],
		['gdynia', 'name', '5.3'], ['=', 'sign', '5.3'], ["'Gdynia, PL'", 'value', '5.3'], [',', 'sign', '5.3'],
		['london', 'name', '5.3'], ['=', 'sign', '5.3'], ["'London'", 'value', '5.3'],
	]);
	assert.deepEqual(parts('enum Ratio float'), [['enum', 'keyword', '5.3'], ['Ratio', 'name', '5'], ['float', 'unknown']]);
});

test('variant and its cases', () => {
	assert.deepEqual(parts('variant Outcome'), [['variant', 'keyword', '5.12'], ['Outcome', 'name', '5']]);
	assert.equal(explainLine('variant Outcome').opens, 'variant');
	assert.equal(explainLine('\tsuccess string', 'variant').role, 'case');
	assert.deepEqual(parts('\tsuccess string', 'variant'), [['success', 'name', '5.12'], ['string', 'type', '4']]);
	assert.deepEqual(parts('\tdenied', 'variant'), [['denied', 'name', '5.12']]);
	assert.notEqual(explainLine('\tdenied', 'variant').fragments[1]?.explanation, explainLine('\tdenied string', 'variant').fragments[1]?.explanation);
});

test('the same words read by their owner', () => {
	const roleUnder = (owner: OwnerKind): string => explainLine('\tsuccess string', owner).role;
	assert.equal(roleUnder('struct'), 'field');
	assert.equal(roleUnder('enum'), 'member');
	assert.equal(roleUnder('variant'), 'case');
	assert.equal(roleUnder('error'), 'field');
	assert.equal(roleUnder('unknown'), 'unknown');
});

test('error and its payload', () => {
	assert.deepEqual(parts('error InvalidInput'), [['error', 'keyword', '6.1'], ['InvalidInput', 'name', '5']]);
	assert.equal(explainLine('error InvalidInput').opens, 'error');
	assert.deepEqual(parts('\thint string', 'error'), [['hint', 'name', '6.1'], ['string', 'type', '4']]);
});

test('const, its value and its JSON lines', () => {
	assert.deepEqual(parts('const CALL_TIMEOUT duration = 30s'), [['const', 'keyword', '5.5'], ['CALL_TIMEOUT', 'name', '5'], ['duration', 'type', '4'], ['=', 'sign', '5.5'], ['30s', 'value', '4']]);
	assert.deepEqual(parts('const MAX_AMOUNT integer = 100'), [['const', 'keyword', '5.5'], ['MAX_AMOUNT', 'name', '5'], ['integer', 'type', '4'], ['=', 'sign', '5.5'], ['100', 'value', '5.5']]);
	assert.deepEqual(parts('const WORDS string[] = ["requires", "steps"]'), [['const', 'keyword', '5.5'], ['WORDS', 'name', '5'], ['string', 'type', '4'], ['[]', 'sign', '4'], ['=', 'sign', '5.5'], ['["requires", "steps"]', 'value', '5.5']]);
	const block = explain('const DEFAULT_CONFIG Config\n\t{\n\t\t"retries": 3\n\t}\nstruct Next');
	assert.deepEqual(block.map((line) => line.role), ['const', 'value', 'value', 'value', 'struct']);
	assert.deepEqual(parts('const RETRIES integer = IMPL'), [['const', 'keyword', '5.5'], ['RETRIES', 'name', '5'], ['integer', 'type', '4'], ['=', 'sign', '5.5'], ['IMPL', 'unknown']]);
});

test('interface and the header of an operation', () => {
	assert.deepEqual(parts('interface ToolRegistry'), [['interface', 'keyword', '15.3'], ['ToolRegistry', 'name', '5']]);
	assert.equal(explainLine('interface ToolRegistry').opens, 'interface');
	const header = explainLine('\top describe() -> ToolSpec[]', 'interface');
	assert.equal(header.role, 'op');
	assert.equal(header.opens, 'op');
	assert.deepEqual(parts('\top describe() -> ToolSpec[]', 'interface'), [['op', 'keyword', '11.1'], ['describe', 'name', '11.1'], ['(', 'sign', '11.1'], [')', 'sign', '11.1'], ['->', 'sign', '11.1'], ['ToolSpec', 'type', '5'], ['[]', 'sign', '4']]);
	assert.deepEqual(parts('op prepare(request ToolCall, strict bool = false) -> Invocation on fail InvalidInput | InvalidBatch'), [
		['op', 'keyword', '11.1'], ['prepare', 'name', '11.1'], ['(', 'sign', '11.1'],
		['request', 'name', '11.2'], ['ToolCall', 'type', '5'], [',', 'sign', '11.2'],
		['strict', 'name', '11.2'], ['bool', 'type', '4'], ['=', 'sign', '11.2'], ['false', 'value', '11.2'],
		[')', 'sign', '11.1'], ['->', 'sign', '11.1'], ['Invocation', 'type', '5'],
		['on fail', 'keyword', '6.3'], ['InvalidInput', 'type', '6.3'], ['|', 'sign', '6.3'], ['InvalidBatch', 'type', '6.3'],
	]);
	assert.deepEqual(parts('op fill(&buffer Cell[], kept options Options, itemAmount, expectedVersion?) ~ two of the types'), [
		['op', 'keyword', '11.1'], ['fill', 'name', '11.1'], ['(', 'sign', '11.1'],
		['&', 'sign', '11.2'], ['buffer', 'name', '11.2'], ['Cell', 'type', '5'], ['[]', 'sign', '4'], [',', 'sign', '11.2'],
		['kept', 'keyword', '11.2'], ['options', 'name', '11.2'], ['Options', 'type', '5'], [',', 'sign', '11.2'],
		['itemAmount', 'name', '11.2'], [',', 'sign', '11.2'],
		['expectedVersion', 'name', '11.2'], ['?', 'sign', '11.2'],
		[')', 'sign', '11.1'], ['~', 'sign', '3.3'], ['two of the types', 'prose', '3.3'],
	]);
	const byName = explainLine('op f(itemAmount)').fragments.find((part) => part.text === 'itemAmount');
	const typed = explainLine('op f(itemAmount ItemAmount)').fragments.find((part) => part.text === 'itemAmount');
	assert.notEqual(byName?.explanation, typed?.explanation);
	assert.deepEqual(parts("op greet(name string = ~ the user's (display) name, loud bool)"), [
		['op', 'keyword', '11.1'], ['greet', 'name', '11.1'], ['(', 'sign', '11.1'],
		['name', 'name', '11.2'], ['string', 'type', '4'], ['=', 'sign', '11.2'], ["~ the user's (display) name", 'value', '11.2'], [',', 'sign', '11.2'],
		['loud', 'name', '11.2'], ['bool', 'type', '4'], [')', 'sign', '11.1'],
	]);
	assert.deepEqual(parts('op index(entries Map<Key, Value>, limit integer) -> void'), [
		['op', 'keyword', '11.1'], ['index', 'name', '11.1'], ['(', 'sign', '11.1'],
		['entries', 'name', '11.2'], ['Map', 'type', '5'], ['<', 'sign', '4'], ['Key', 'type', '5'], [',', 'sign', '4'], ['Value', 'type', '5'], ['>', 'sign', '4'], [',', 'sign', '11.2'],
		['limit', 'name', '11.2'], ['integer', 'type', '4'], [')', 'sign', '11.1'], ['->', 'sign', '11.1'], ['void', 'type', '4'],
	]);
});

test('requires and guarantees', () => {
	const requires = explainLine('\t\trequires:', 'op');
	assert.equal(requires.role, 'section');
	assert.equal(requires.opens, 'requires');
	assert.deepEqual(parts('\t\trequires:', 'op'), [['requires:', 'keyword', '12.1']]);
	assert.deepEqual(parts('requires: ~ the cart is open', 'op'), [['requires:', 'keyword', '12.1'], ['~', 'sign', '3.3'], ['the cart is open', 'prose', '12.1']]);
	assert.equal(explainLine('guarantees:', 'op').opens, 'guarantees');
	assert.deepEqual(parts('guarantees:', 'op'), [['guarantees:', 'keyword', '12.2']]);
	assert.deepEqual(parts('guarantees read-only', 'op'), [['guarantees', 'keyword', '12.2'], ['read-only', 'guarantee', '12.2']]);
	assert.equal(explainLine('guarantees read-only', 'op').opens, 'unknown');
	assert.deepEqual(parts('guarantees idempotency: ~ a second call changes nothing', 'op'), [['guarantees', 'keyword', '12.2'], ['idempotency', 'guarantee', '12.2'], [':', 'sign', '12.2'], ['~', 'sign', '3.3'], ['a second call changes nothing', 'prose', '12.2']]);
	assert.equal(explainLine('guarantees idempotency:', 'op').opens, 'guarantees');
	for (const name of ['purity', 'read-only', 'semi-purity', 'idempotency', 'cancellation', 'atomicity']) assert.equal(explainLine(`guarantees ${name}`, 'op').fragments[2]?.kind, 'guarantee', name);
	assert.deepEqual(parts('guarantees speed', 'op'), [['guarantees speed', 'unknown']]);
});

test('what is not of the first increment is not guessed', () => {
	assert.deepEqual(parts('service Billing'), [['service Billing', 'unknown']]);
	assert.deepEqual(parts('\tstate items Item[]', 'unknown'), [['state items Item[]', 'unknown']]);
	assert.deepEqual(parts('\tstate items Item[]', 'interface'), [['state items Item[]', 'unknown']]);
	assert.deepEqual(parts('\tprop build integer', 'class'), [['prop build integer', 'unknown']]);
	assert.deepEqual(parts('\treadonly version integer', 'class'), [['readonly version integer', 'unknown']]);
	assert.deepEqual(parts('\tuses: Clock', 'class'), [['uses: Clock', 'unknown']]);
	assert.deepEqual(parts('\t\temits: AddedToCart', 'op'), [['emits: AddedToCart', 'unknown']]);
	assert.deepEqual(parts('\t\tthrows: TooMuch', 'op'), [['throws: TooMuch', 'unknown']]);
	assert.deepEqual(parts('\t\t\t#ItemExists item.id exists in catalog', 'requires'), [['#ItemExists item.id exists in catalog', 'unknown']]);
	assert.deepEqual(parts('op add(item object) -> view Item[]'), [['op', 'keyword', '11.1'], ['add', 'name', '11.1'], ['(', 'sign', '11.1'], ['item', 'name', '11.2'], ['object', 'unknown'], [')', 'sign', '11.1'], ['->', 'sign', '11.1'], ['view Item[]', 'unknown']]);
	assert.deepEqual(parts('op remove(item Item) -> TBD'), [['op', 'keyword', '11.1'], ['remove', 'name', '11.1'], ['(', 'sign', '11.1'], ['item', 'name', '11.2'], ['Item', 'type', '5'], [')', 'sign', '11.1'], ['->', 'sign', '11.1'], ['TBD', 'unknown']]);
	assert.deepEqual(parts('type ParseArgFn fn(string, ItemId) -> bool'), [['type', 'keyword', '5.1'], ['ParseArgFn', 'name', '5'], ['fn(string, ItemId) -> bool', 'unknown']]);
	assert.deepEqual(parts('struct lower'), [['struct', 'keyword', '5.4'], ['lower', 'unknown']]);
});

test('lines under a line that is not recognised stay unrecognised, and the next declaration is read again', () => {
	const explained = explain('service Cart\n\top add(item Item) -> bool\n\t\t~ words\n\nstruct Item\n\tid ItemId');
	assert.deepEqual(explained.map((line) => line.role), ['unknown', 'unknown', 'prose', 'blank', 'struct', 'field']);
});

test('a comment between lines does not change what owns the lines after it', () => {
	const explained = explain('struct Item\n\tid ItemId\n// a note at the margin\n\tamount ItemAmount\n\t\t// and one deep inside\n\t\tmin 1');
	assert.deepEqual(explained.map((line) => line.role), ['struct', 'field', 'comment', 'field', 'comment', 'constraint']);
});

test('a fence of several lines is left as it stands', () => {
	const explained = explain('error E\n\t```ts\n\t// not a comment\n\t~ not prose\n\t```\n\t~ prose again');
	assert.deepEqual(explained.map((line) => line.role), ['error', 'unknown', 'unknown', 'unknown', 'unknown', 'prose']);
	assert.deepEqual(explained[2]?.fragments, [{ text: '\t', kind: 'space' }, { text: '// not a comment', kind: 'unknown' }]);
});

test('the sample reads as its constructs', () => {
	const explained = explain(SAMPLE);
	const role = (text: string): string => sampleLine(explained, text).role;
	assert.equal(role('reference lang TypeScript'), 'directive');
	assert.equal(role('nonEmpty'), 'constraint');
	assert.equal(role('inputSchema JsonText'), 'field');
	assert.equal(role('secret'), 'constraint');
	assert.equal(role('askUser ask the user first'), 'member');
	assert.equal(role('failed ToolFailure | string'), 'case');
	assert.equal(role('hint string'), 'field');
	assert.equal(role('"retries": 3'), 'value');
	assert.equal(role('op describe() -> ToolSpec[]'), 'op');
	assert.equal(role('guarantees read-only'), 'section');
	assert.equal(role('requires:'), 'section');
	const constraint = sampleLine(explained, '~ A JSON Schema that describes the object of arguments.');
	assert.equal(constraint.fragments.find((part) => part.kind === 'prose')?.spec, '5.1');
	const described = sampleLine(explained, '~ The set of tools, fixed for the time of a run.');
	assert.equal(described.fragments.find((part) => part.kind === 'prose')?.spec, '8');
	const guaranteed = sampleLine(explained, '~ Every available name occurs exactly once.');
	assert.equal(guaranteed.fragments.find((part) => part.kind === 'prose')?.spec, '12.2');
});

test('class, its description and its state', () => {
	const header = explainLine('class ToolHarness');
	assert.equal(header.role, 'class');
	assert.equal(header.opens, 'class');
	assert.deepEqual(parts('class ToolHarness'), [['class', 'keyword', '8'], ['ToolHarness', 'name', '5']]);
	assert.deepEqual(parts('class LimitedCart extends ShoppingCart'), [['class', 'keyword', '8'], ['LimitedCart', 'name', '5'], ['extends ShoppingCart', 'unknown']]);
	assert.equal(explainLine('\t~ Holds the items.', 'class').fragments.find((part) => part.kind === 'prose')?.spec, '8');
	const state = explainLine('\tstate contents Item[]', 'class');
	assert.equal(state.role, 'state');
	assert.equal(state.opens, 'unknown');
	assert.deepEqual(parts('\tstate contents Item[]', 'class'), [['state', 'keyword', '9'], ['contents', 'name', '9'], ['Item', 'type', '5'], ['[]', 'sign', '4']]);
	assert.deepEqual(parts('\tstate cache RedisClient supplied', 'class'), [['state', 'keyword', '9'], ['cache', 'name', '9'], ['RedisClient', 'type', '5'], ['supplied', 'keyword', '9']]);
	assert.deepEqual(parts('\tstate db MySqlStore managed', 'class'), [['state', 'keyword', '9'], ['db', 'name', '9'], ['MySqlStore', 'type', '5'], ['managed', 'keyword', '9']]);
	assert.equal(explainLine('\tstate a A supplied', 'class').fragments[7]?.text, 'supplied');
	assert.notEqual(explainLine('\tstate a A supplied', 'class').fragments[7]?.explanation, explainLine('\tstate a A managed', 'class').fragments[7]?.explanation);
	assert.deepEqual(parts('\tstate phase BlinkPhase? ~ none before the first blink', 'class'), [['state', 'keyword', '9'], ['phase', 'name', '9'], ['BlinkPhase', 'type', '5'], ['?', 'sign', '5.8'], ['~', 'sign', '3.3'], ['none before the first blink', 'prose', '3.3']]);
	assert.deepEqual(parts('\tstate cache RedisClient supplied ~ shared', 'class'), [['state', 'keyword', '9'], ['cache', 'name', '9'], ['RedisClient', 'type', '5'], ['supplied', 'keyword', '9'], ['~ shared', 'unknown']]);
	assert.deepEqual(parts('\tstate contents', 'class'), [['state contents', 'unknown']]);
	assert.equal(explainLine('\top add(item Item) -> bool', 'class').role, 'op');
});

test('deferred before the return type', () => {
	assert.deepEqual(parts('op login(login string) -> deferred bool'), [['op', 'keyword', '11.1'], ['login', 'name', '11.1'], ['(', 'sign', '11.1'], ['login', 'name', '11.2'], ['string', 'type', '4'], [')', 'sign', '11.1'], ['->', 'sign', '11.1'], ['deferred', 'keyword', '14'], ['bool', 'type', '4']]);
	assert.deepEqual(parts('op run() -> deferred Report[] on fail Timeout').slice(4), [['->', 'sign', '11.1'], ['deferred', 'keyword', '14'], ['Report', 'type', '5'], ['[]', 'sign', '4'], ['on fail', 'keyword', '6.3'], ['Timeout', 'type', '6.3']]);
	assert.deepEqual(parts('op chat() -> deferred stream Chunk').slice(4), [['->', 'sign', '11.1'], ['deferred', 'keyword', '14'], ['stream Chunk', 'unknown']]);
	assert.deepEqual(parts('op odd() -> deferred').slice(4), [['->', 'sign', '11.1'], ['deferred', 'unknown']]);
});

test('steps: opens a body, in the block form and in the one-line form', () => {
	const header = explainLine('\t\tsteps:', 'op');
	assert.equal(header.role, 'section');
	assert.equal(header.opens, 'steps');
	assert.deepEqual(parts('\t\tsteps:', 'op'), [['steps:', 'keyword', '12.4']]);
	assert.deepEqual(parts('steps: return ToolRegistry.describe()', 'op'), [['steps:', 'keyword', '12.4'], ['return', 'keyword', '13'], ['ToolRegistry', 'type', '8.2'], ['.', 'sign', '13'], ['describe', 'name', '13'], ['(', 'sign', '13'], [')', 'sign', '13']]);
	assert.equal(explainLine('steps: return x', 'op').opens, 'steps');
	assert.deepEqual(explain('op f()\n\tsteps:\n\t\treturn x\n\t\t~ and nothing more').map((line) => line.role), ['op', 'section', 'step', 'prose']);
});

test('a line of a body that is no formal phrase is prose', () => {
	assert.equal(explainLine('write the batch to the log', 'steps').role, 'step');
	assert.deepEqual(parts('write the batch to the log', 'steps'), [['write the batch to the log', 'prose', '13']]);
	assert.deepEqual(parts('validate(item)', 'steps'), [['validate(item)', 'prose', '13']]);
	assert.equal(explainLine('~ write the batch to the log', 'steps').fragments.find((part) => part.kind === 'prose')?.spec, '13');
	assert.equal(explainLine('~ and count it', 'iterate').fragments.find((part) => part.kind === 'prose')?.spec, '13');
});

test('a line of a body that could be more than prose is not guessed', () => {
	for (const line of ['IMPL', '#Stored write the batch to the log', 'see SEE.Stored first', 'check ```a < b``` first', 'call the registry', 'use the cache', 'throw away the cache', 'emit a sound', 'in the end, flush', 'on InvalidInput -> fail with Other', 'case deny', 'else if not', 'fail with nothing', 'convert it', 'transition to', 'iterate over', 'super', 'call registry.describe()', 'call .execute(request']) {
		const read = explainLine(line, 'steps');
		assert.equal(read.role, 'unknown', line);
		assert.deepEqual(parts(line, 'steps'), [[line, 'unknown']], line);
		assert.equal(read.opens, 'unknown', line);
	}
	assert.deepEqual(parts('return result with error on failure', 'steps'), [['return', 'keyword', '13'], ['result with error on failure', 'unknown']]);
	assert.deepEqual(parts('throw ConnectionError when the store is away', 'steps'), [['throw', 'keyword', '6.2'], ['ConnectionError', 'type', '6.2'], ['when the store is away', 'unknown']]);
	assert.deepEqual(parts('if ```a < b```', 'steps'), [['if', 'keyword', '13'], ['```a < b```', 'unknown']]);
});

test('call, with and without its word', () => {
	const call = explainLine('call .execute(request)', 'steps');
	assert.equal(call.role, 'step');
	assert.equal(call.opens, 'call');
	assert.deepEqual(parts('call .execute(request)', 'steps'), [['call', 'keyword', '13'], ['.', 'sign', '13'], ['execute', 'name', '13'], ['(', 'sign', '13'], ['request', 'value', '13'], [')', 'sign', '13']]);
	assert.deepEqual(parts('call self.audit(calls, ~ the time (now) ~)', 'steps'), [['call', 'keyword', '13'], ['self', 'keyword', '13'], ['.', 'sign', '13'], ['audit', 'name', '13'], ['(', 'sign', '13'], ['calls, ~ the time (now) ~', 'value', '13'], [')', 'sign', '13']]);
	assert.deepEqual(parts('call ToolRegistry.describe()', 'steps'), [['call', 'keyword', '13'], ['ToolRegistry', 'type', '8.2'], ['.', 'sign', '13'], ['describe', 'name', '13'], ['(', 'sign', '13'], [')', 'sign', '13']]);
	assert.deepEqual(parts('ToolRegistry.describe()', 'steps'), [['ToolRegistry', 'type', '8.2'], ['.', 'sign', '13'], ['describe', 'name', '13'], ['(', 'sign', '13'], [')', 'sign', '13']]);
	assert.deepEqual(parts('.execute(request)', 'steps'), [['.', 'sign', '13'], ['execute', 'name', '13'], ['(', 'sign', '13'], ['request', 'value', '13'], [')', 'sign', '13']]);
	assert.equal(explainLine('self.audit()', 'steps').opens, 'call');
	assert.notEqual(explainLine('.a()', 'steps').fragments[0]?.explanation, explainLine('A.a()', 'steps').fragments[1]?.explanation);
	assert.deepEqual(parts('super.remove(item)', 'steps'), [['super', 'keyword', '15.2'], ['.', 'sign', '13'], ['remove', 'name', '13'], ['(', 'sign', '13'], ['item', 'value', '13'], [')', 'sign', '13']]);
	assert.deepEqual(parts('super(...)', 'steps'), [['super', 'keyword', '15.2'], ['(', 'sign', '13'], ['...', 'value', '15.2'], [')', 'sign', '13']]);
	assert.deepEqual(parts('super(item)', 'steps'), [['super', 'keyword', '15.2'], ['(', 'sign', '13'], ['item', 'value', '13'], [')', 'sign', '13']]);
});

test('on handlers stand under a call and under a loop', () => {
	assert.deepEqual(parts('on WriteError -> log to console', 'call'), [['on', 'keyword', '6.4'], ['WriteError', 'type', '6.4'], ['->', 'sign', '13'], ['log to console', 'prose', '13']]);
	assert.deepEqual(parts('on ConnectionError -> fail with ExtraError', 'call'), [['on', 'keyword', '6.4'], ['ConnectionError', 'type', '6.4'], ['->', 'sign', '13'], ['fail with', 'keyword', '6.3'], ['ExtraError', 'type', '6.3']]);
	assert.deepEqual(parts('on error -> TBD', 'call'), [['on', 'keyword', '6.4'], ['error', 'keyword', '6.4'], ['->', 'sign', '13'], ['TBD', 'unknown']]);
	assert.deepEqual(parts('on * -> fail with *', 'call'), [['on', 'keyword', '6.4'], ['*', 'sign', '6.4'], ['->', 'sign', '13'], ['fail with', 'keyword', '6.3'], ['*', 'sign', '6.4']]);
	assert.equal(explainLine('on WriteError -> ignore', 'call').opens, 'unknown');
	assert.equal(explainLine('on WriteError', 'call').opens, 'steps');
	assert.equal(explainLine('on WriteError -> ignore', 'iterate').role, 'step');
	assert.deepEqual(parts('call .other()', 'call'), [['call .other()', 'unknown']]);
	assert.deepEqual(explain('op f()\n\tsteps:\n\t\tcall .tryToStore()\n\t\t\ton WriteError\n\t\t\t\tfail with Lost\n\t\t\ton * -> fail with *\n\t\treturn').map((line) => line.role), ['op', 'section', 'step', 'step', 'step', 'step', 'step']);
});

test('use and convert', () => {
	assert.deepEqual(parts('use Logger', 'steps'), [['use', 'keyword', '13'], ['Logger', 'type', '13']]);
	assert.deepEqual(parts('use Logger ~ for the audit trail', 'steps'), [['use', 'keyword', '13'], ['Logger', 'type', '13'], ['~', 'sign', '13'], ['for the audit trail', 'prose', '13']]);
	assert.deepEqual(parts('convert id to ItemId', 'steps'), [['convert', 'keyword', '13'], ['id', 'value', '13'], ['to', 'keyword', '13'], ['ItemId', 'type', '5']]);
	assert.deepEqual(parts('convert raw to Item[]', 'steps'), [['convert', 'keyword', '13'], ['raw', 'value', '13'], ['to', 'keyword', '13'], ['Item', 'type', '5'], ['[]', 'sign', '4']]);
});

test('if and else, with a body or with an action', () => {
	const block = explainLine('if ~ credentials valid', 'steps');
	assert.equal(block.opens, 'steps');
	assert.deepEqual(parts('if ~ credentials valid', 'steps'), [['if', 'keyword', '13'], ['~', 'sign', '3.3'], ['credentials valid', 'prose', '3.3']]);
	assert.deepEqual(parts('if increased amount > 999 -> throw TooMuch', 'steps'), [['if', 'keyword', '13'], ['increased amount > 999', 'value', '13'], ['->', 'sign', '13'], ['throw', 'keyword', '6.2'], ['TooMuch', 'type', '6.2']]);
	assert.equal(explainLine('if increased amount > 999 -> throw TooMuch', 'steps').opens, 'unknown');
	assert.deepEqual(parts('if ~ no name fits ~ -> return ~ a result of an unknown tool', 'steps'), [['if', 'keyword', '13'], ['~', 'sign', '3.3'], ['no name fits', 'prose', '3.3'], ['~', 'sign', '3.3'], ['->', 'sign', '13'], ['return', 'keyword', '13'], ['~', 'sign', '3.3'], ['a result of an unknown tool', 'prose', '3.3']]);
	assert.deepEqual(parts('if ~ prose that runs -> to the end', 'steps'), [['if', 'keyword', '13'], ['~', 'sign', '3.3'], ['prose that runs -> to the end', 'prose', '3.3']]);
	assert.deepEqual(parts('else', 'steps'), [['else', 'keyword', '13']]);
	assert.equal(explainLine('else', 'steps').opens, 'steps');
	assert.deepEqual(parts('else -> return', 'steps'), [['else', 'keyword', '13'], ['->', 'sign', '13'], ['return', 'keyword', '13']]);
	assert.deepEqual(explain('op f()\n\tsteps:\n\t\tif ~ it holds\n\t\t\tcall .a()\n\t\telse\n\t\t\tsettle the rest').map((line) => line.role), ['op', 'section', 'step', 'step', 'step', 'step']);
});

test('match, case and the else of a match', () => {
	assert.equal(explainLine('match block', 'steps').opens, 'match');
	assert.deepEqual(parts('match block', 'steps'), [['match', 'keyword', '13'], ['block', 'value', '13']]);
	assert.deepEqual(parts('match ~ the decision', 'steps'), [['match', 'keyword', '13'], ['~', 'sign', '3.3'], ['the decision', 'prose', '3.3']]);
	assert.deepEqual(parts('case text as t -> call .renderText(t)', 'match'), [['case', 'keyword', '13'], ['text', 'name', '13'], ['as', 'keyword', '13'], ['t', 'name', '13'], ['->', 'sign', '13'], ['call', 'keyword', '13'], ['.', 'sign', '13'], ['renderText', 'name', '13'], ['(', 'sign', '13'], ['t', 'value', '13'], [')', 'sign', '13']]);
	assert.deepEqual(parts('case toolUse as use', 'match'), [['case', 'keyword', '13'], ['toolUse', 'name', '13'], ['as', 'keyword', '13'], ['use', 'name', '13']]);
	assert.equal(explainLine('case toolUse as use', 'match').opens, 'steps');
	assert.deepEqual(parts('case denied', 'match'), [['case', 'keyword', '13'], ['denied', 'name', '13']]);
	assert.deepEqual(parts('else -> ~ skip the block', 'match'), [['else', 'keyword', '5.12'], ['->', 'sign', '13'], ['~', 'sign', '3.3'], ['skip the block', 'prose', '13']]);
	assert.notEqual(explainLine('else', 'match').fragments[0]?.explanation, explainLine('else', 'steps').fragments[0]?.explanation);
	assert.deepEqual(parts('call .a()', 'match'), [['call .a()', 'unknown']]);
	assert.deepEqual(explain('op f()\n\tsteps:\n\t\tmatch block\n\t\t\tcase text\n\t\t\t\tcall .a()\n\t\t\telse -> return').map((line) => line.role), ['op', 'section', 'step', 'step', 'step', 'step']);
});

test('iterate over and in parallel', () => {
	const loop = explainLine('iterate over lines as line', 'steps');
	assert.equal(loop.opens, 'iterate');
	assert.deepEqual(parts('iterate over lines as line', 'steps'), [['iterate over', 'keyword', '13'], ['lines', 'value', '13'], ['as', 'keyword', '13'], ['line', 'name', '13']]);
	assert.deepEqual(parts('iterate over lines', 'steps'), [['iterate over', 'keyword', '13'], ['lines', 'value', '13']]);
	assert.deepEqual(parts('iterate over Lexer.tokens(source) as token', 'steps'), [['iterate over', 'keyword', '13'], ['Lexer.tokens(source)', 'value', '13'], ['as', 'keyword', '13'], ['token', 'name', '13']]);
	assert.deepEqual(parts('iterate over items as item in parallel', 'steps'), [['iterate over', 'keyword', '13'], ['items', 'value', '13'], ['as', 'keyword', '13'], ['item', 'name', '13'], ['in parallel', 'keyword', '14.1']]);
	assert.deepEqual(parts('iterate over items in parallel', 'steps'), [['iterate over', 'keyword', '13'], ['items', 'value', '13'], ['in parallel', 'keyword', '14.1']]);
	assert.deepEqual(parts('iterate over ~ the .hhhop entries of corpus ~ as file in parallel', 'steps'), [['iterate over', 'keyword', '13'], ['~', 'sign', '3.3'], ['the .hhhop entries of corpus', 'prose', '3.3'], ['~', 'sign', '3.3'], ['as', 'keyword', '13'], ['file', 'name', '13'], ['in parallel', 'keyword', '14.1']]);
	assert.deepEqual(parts('in parallel', 'steps'), [['in parallel', 'keyword', '14.1']]);
	assert.equal(explainLine('in parallel', 'steps').opens, 'steps');
	assert.notEqual(explainLine('in parallel', 'steps').fragments[0]?.explanation, explainLine('iterate over xs in parallel', 'steps').fragments[4]?.explanation);
});

test('throw, emit, fail with, yield, return and transition to', () => {
	assert.deepEqual(parts('throw TooMuch', 'steps'), [['throw', 'keyword', '6.2'], ['TooMuch', 'type', '6.2']]);
	assert.deepEqual(parts('emit AddedToCart(item)', 'steps'), [['emit', 'keyword', '13'], ['AddedToCart', 'type', '13'], ['(', 'sign', '13'], ['item', 'value', '13'], [')', 'sign', '13']]);
	assert.deepEqual(parts('emit ScreenClear', 'steps'), [['emit', 'keyword', '13'], ['ScreenClear', 'type', '13']]);
	assert.deepEqual(parts('fail with InvalidBatch', 'steps'), [['fail with', 'keyword', '6.3'], ['InvalidBatch', 'type', '6.3']]);
	assert.deepEqual(parts('yield token', 'steps'), [['yield', 'keyword', '13'], ['token', 'value', '13']]);
	assert.deepEqual(parts('yield ~ the next chunk', 'steps'), [['yield', 'keyword', '13'], ['~', 'sign', '3.3'], ['the next chunk', 'prose', '3.3']]);
	assert.deepEqual(parts('return', 'steps'), [['return', 'keyword', '13']]);
	assert.deepEqual(parts('return true', 'steps'), [['return', 'keyword', '13'], ['true', 'value', '13']]);
	assert.deepEqual(parts('return ~ the sorted list', 'steps'), [['return', 'keyword', '13'], ['~', 'sign', '3.3'], ['the sorted list', 'prose', '3.3']]);
	assert.deepEqual(parts('return call .sorted(items)', 'steps'), [['return', 'keyword', '13'], ['call', 'keyword', '13'], ['.', 'sign', '13'], ['sorted', 'name', '13'], ['(', 'sign', '13'], ['items', 'value', '13'], [')', 'sign', '13']]);
	assert.equal(explainLine('return .sorted(items)', 'steps').opens, 'call');
	const texts = ['return', 'return true', 'return .sorted()'].map((line) => explainLine(line, 'steps').fragments[0]?.explanation);
	assert.equal(new Set(texts).size, 3);
	assert.deepEqual(parts('transition to logged in', 'steps'), [['transition to', 'keyword', '16'], ['logged in', 'value', '16']]);
});

test('fn and hlpr are headers like op, each with its own intent', () => {
	for (const word of ['op', 'fn', 'hlpr']) {
		const header = explainLine(`\t${word} validate(id ItemId) -> bool`, 'class');
		assert.equal(header.role, 'op', word);
		assert.equal(header.opens, 'op', word);
		assert.deepEqual(parts(`\t${word} validate(id ItemId) -> bool`, 'class'), [[word, 'keyword', '11.1'], ['validate', 'name', '11.1'], ['(', 'sign', '11.1'], ['id', 'name', '11.2'], ['ItemId', 'type', '5'], [')', 'sign', '11.1'], ['->', 'sign', '11.1'], ['bool', 'type', '4']]);
		assert.equal(explainLine(`${word} validate(id ItemId) -> bool`).role, 'op', word);
	}
	const intents = ['op', 'fn', 'hlpr'].map((word) => explainLine(`${word} f()`).fragments[0]?.explanation);
	assert.equal(new Set(intents).size, 3);
	assert.ok(intents.every((text) => text !== undefined));
	assert.deepEqual(parts('fn notifyUser() -> deferred bool on fail Unreachable'), [['fn', 'keyword', '11.1'], ['notifyUser', 'name', '11.1'], ['(', 'sign', '11.1'], [')', 'sign', '11.1'], ['->', 'sign', '11.1'], ['deferred', 'keyword', '14'], ['bool', 'type', '4'], ['on fail', 'keyword', '6.3'], ['Unreachable', 'type', '6.3']]);
	assert.equal(explainLine('\top add(item Item)', 'interface').role, 'op');
	assert.deepEqual(parts('\tfn validate(id ItemId) -> bool', 'interface'), [['fn validate(id ItemId) -> bool', 'unknown']]);
	assert.deepEqual(parts('\thlpr format(id ItemId) -> string', 'interface'), [['hlpr format(id ItemId) -> string', 'unknown']]);
	assert.deepEqual(parts('fnord()'), [['fnord()', 'unknown']]);
});

test('must: and should: open a body like steps:, each with its own strength', () => {
	for (const [section, line] of [['steps:', 'call .store(item)'], ['must:', 'throw TooMuch'], ['should:', 'store the item']] as const) {
		const header = explainLine(`\t\t${section}`, 'op');
		assert.equal(header.role, 'section', section);
		assert.equal(header.opens, 'steps', section);
		assert.deepEqual(parts(`\t\t${section}`, 'op'), [[section, 'keyword', '12.4']]);
		assert.deepEqual(explain(`fn f()\n\t${section}\n\t\t${line}\n\t\t~ and say so`).map((read) => read.role), ['op', 'section', 'step', 'prose'], section);
	}
	const strengths = ['steps:', 'must:', 'should:'].map((section) => explainLine(section, 'op').fragments[0]?.explanation);
	assert.equal(new Set(strengths).size, 3);
	assert.deepEqual(parts('should: do fn stuff', 'op'), [['should:', 'keyword', '12.4'], ['do fn stuff', 'prose', '13']]);
	assert.deepEqual(parts('must: throw TooMuch', 'op'), [['must:', 'keyword', '12.4'], ['throw', 'keyword', '6.2'], ['TooMuch', 'type', '6.2']]);
	assert.deepEqual(parts('mustard:', 'op'), [['mustard:', 'unknown']]);
});

test('tool and part are private members like state, each with its own role', () => {
	for (const word of ['state', 'tool', 'part']) {
		const member = explainLine(`\t${word} parser LineParser`, 'class');
		assert.equal(member.role, 'state', word);
		assert.equal(member.opens, 'unknown', word);
		assert.deepEqual(parts(`\t${word} parser LineParser`, 'class'), [[word, 'keyword', '9'], ['parser', 'name', '9'], ['LineParser', 'type', '5']]);
		assert.deepEqual(parts(`\t${word} parser LineParser`, 'interface'), [[`${word} parser LineParser`, 'unknown']]);
		assert.deepEqual(parts(`${word} parser LineParser`), [[`${word} parser LineParser`, 'unknown']]);
		assert.deepEqual(parts(`\t${word} parser`, 'class'), [[`${word} parser`, 'unknown']]);
	}
	const roles = ['state', 'tool', 'part'].map((word) => explainLine(`${word} a A`, 'class').fragments[0]?.explanation);
	assert.equal(new Set(roles).size, 3);
	assert.ok(roles.every((text) => text !== undefined));
	assert.deepEqual(parts('\ttool cache RedisClient supplied', 'class'), [['tool', 'keyword', '9'], ['cache', 'name', '9'], ['RedisClient', 'type', '5'], ['supplied', 'keyword', '9']]);
	assert.deepEqual(parts('\ttool db MySqlStore managed', 'class'), [['tool', 'keyword', '9'], ['db', 'name', '9'], ['MySqlStore', 'type', '5'], ['managed', 'keyword', '9']]);
	assert.deepEqual(parts('\tpart rules Rule[] ~ in the order of their declaration', 'class'), [['part', 'keyword', '9'], ['rules', 'name', '9'], ['Rule', 'type', '5'], ['[]', 'sign', '4'], ['~', 'sign', '3.3'], ['in the order of their declaration', 'prose', '3.3']]);
	assert.deepEqual(parts('\tpart parser LineParser follows worker', 'class'), [['part', 'keyword', '9'], ['parser', 'name', '9'], ['LineParser', 'type', '5'], ['follows worker', 'unknown']]);
	assert.deepEqual(parts('\ttoolbox()', 'class'), [['toolbox()', 'unknown']]);
});

test('effects: opens a section of prose', () => {
	const header = explainLine('\t\teffects:', 'op');
	assert.equal(header.role, 'section');
	assert.equal(header.opens, 'effects');
	assert.deepEqual(parts('\t\teffects:', 'op'), [['effects:', 'keyword', '12.3']]);
	assert.deepEqual(parts('effects: ~ writes to the audit log', 'op'), [['effects:', 'keyword', '12.3'], ['~', 'sign', '3.3'], ['writes to the audit log', 'prose', '12.3']]);
	assert.equal(explainLine('\t\t\t~ alters the contents of the cart', 'effects').fragments.find((part) => part.kind === 'prose')?.spec, '12.3');
	assert.deepEqual(parts('\t\t\talters the contents of the cart', 'effects'), [['alters the contents of the cart', 'unknown']]);
	assert.deepEqual(parts('effects: writes to the audit log', 'op'), [['effects:', 'keyword', '12.3'], ['writes to the audit log', 'unknown']]);
	assert.deepEqual(parts('effects:', 'class'), [['effects:', 'unknown']]);
	assert.deepEqual(explain('op f()\n\teffects:\n\t\t~ writes to the store\n\tsteps:\n\t\treturn').map((line) => line.role), ['op', 'section', 'prose', 'section', 'step']);
});

test('example: under an operation opens a section of prose', () => {
	const header = explainLine('\t\texample:', 'op');
	assert.equal(header.role, 'section');
	assert.equal(header.opens, 'example');
	assert.deepEqual(parts('\t\texample:', 'op'), [['example:', 'keyword', '12.5']]);
	assert.deepEqual(parts('example: ~ validateItemId(\'non-existent\') -> false', 'op'), [['example:', 'keyword', '12.5'], ['~', 'sign', '3.3'], ['validateItemId(\'non-existent\') -> false', 'prose', '12.5']]);
	assert.equal(explainLine('\t\t\t~ an empty cart gives 0', 'example').fragments.find((part) => part.kind === 'prose')?.spec, '12.5');
	assert.deepEqual(parts('\t\t\t.total() -> 0', 'example'), [['.total() -> 0', 'unknown']]);
	assert.deepEqual(parts('\t\t\tscenario Empty', 'example'), [['scenario Empty', 'unknown']]);
});

test('example: under a component opens the scenarios', () => {
	for (const owner of ['class', 'interface'] as const) {
		const header = explainLine('\texample:', owner);
		assert.equal(header.role, 'section', owner);
		assert.equal(header.opens, 'scenarios', owner);
		assert.deepEqual(parts('\texample:', owner), [['example:', 'keyword', '12.5']]);
	}
	assert.notEqual(explainLine('example:', 'class').fragments[0]?.explanation, explainLine('example:', 'op').fragments[0]?.explanation);
	assert.deepEqual(parts('example:'), [['example:', 'unknown']]);
	const scenario = explainLine('\t\tscenario RegisterThenSearch', 'scenarios');
	assert.equal(scenario.role, 'scenario');
	assert.equal(scenario.opens, 'scenario');
	assert.deepEqual(parts('\t\tscenario RegisterThenSearch', 'scenarios'), [['scenario', 'keyword', '12.5'], ['RegisterThenSearch', 'name', '12.5']]);
	for (const line of ['scenario', 'scenario Two Words', 'scenario TBD', 'scenario 1st', '.search(ds)', 'scenarios']) {
		assert.deepEqual(parts(line, 'scenarios'), [[line, 'unknown']], line);
		assert.equal(explainLine(line, 'scenarios').opens, 'unknown', line);
	}
	assert.deepEqual(parts('scenario Empty', 'class'), [['scenario Empty', 'unknown']]);
	const texts = ['scenarios', 'scenario', 'example'].map((owner) => explainLine('~ words', owner as OwnerKind).fragments.find((part) => part.kind === 'prose')?.explanation);
	assert.equal(new Set(texts).size, 3);
	assert.ok(texts.every((text) => text !== undefined));
});

test('a call of a scenario and the result expected of it', () => {
	const call = explainLine('\t\t\t.registerDocument(ds, doc)', 'scenario');
	assert.equal(call.role, 'step');
	assert.equal(call.opens, 'unknown');
	assert.deepEqual(parts('\t\t\t.registerDocument(ds, doc)', 'scenario'), [['.', 'sign', '13'], ['registerDocument', 'name', '13'], ['(', 'sign', '13'], ['ds, doc', 'value', '13'], [')', 'sign', '13']]);
	assert.deepEqual(parts('.search(ds, \'hello\') -> ~ exactly one hit: doc', 'scenario'), [['.', 'sign', '13'], ['search', 'name', '13'], ['(', 'sign', '13'], ['ds, \'hello\'', 'value', '13'], [')', 'sign', '13'], ['->', 'sign', '12.5'], ['~', 'sign', '3.3'], ['exactly one hit: doc', 'prose', '12.5']]);
	assert.deepEqual(parts('.registerSearchEngine(~ an engine (indexing) ds)', 'scenario'), [['.', 'sign', '13'], ['registerSearchEngine', 'name', '13'], ['(', 'sign', '13'], ['~ an engine (indexing) ds', 'value', '13'], [')', 'sign', '13']]);
	assert.deepEqual(parts('.isEmpty() -> true', 'scenario'), [['.', 'sign', '13'], ['isEmpty', 'name', '13'], ['(', 'sign', '13'], [')', 'sign', '13'], ['->', 'sign', '12.5'], ['true', 'value', '12.5']]);
	assert.deepEqual(parts('self.isEmpty() -> true', 'scenario').slice(0, 2), [['self', 'keyword', '13'], ['.', 'sign', '13']]);
	assert.deepEqual(parts('call .isEmpty() -> true', 'scenario').slice(0, 2), [['call', 'keyword', '12.5'], ['.', 'sign', '13']]);
	assert.deepEqual(parts('.total() -> two items', 'scenario').slice(4), [['->', 'sign', '12.5'], ['two items', 'unknown']]);
	assert.deepEqual(parts('.total() -> IDK', 'scenario').slice(4), [['->', 'sign', '12.5'], ['IDK', 'unknown']]);
	assert.deepEqual(parts('.total() ->', 'scenario').slice(4), [['->', 'unknown']]);
	assert.deepEqual(parts('.total() and then some', 'scenario').slice(4), [['and then some', 'unknown']]);
	for (const line of ['Store.save(item)', 'super.total()', 'call Store.save(item)', 'call the store', '#First .total()', '.total(', 'total()', 'return', 'scenario Nested', 'write the batch to the log']) {
		assert.equal(explainLine(line, 'scenario').role, 'unknown', line);
		assert.deepEqual(parts(line, 'scenario'), [[line, 'unknown']], line);
	}
	assert.deepEqual(explain('class C\n\texample:\n\t\t~ two runs\n\t\tscenario Empty\n\t\t\t~ nothing was added\n\t\t\t.total() -> 0\n\t\tscenario One\n\t\t\t.add(item)\n\top total() -> integer').map((line) => line.role), ['class', 'section', 'prose', 'scenario', 'prose', 'step', 'scenario', 'step', 'op']);
});

test('init and deinit are lifecycle members of a class', () => {
	const init = explainLine('\tinit(limit integer, kept clock Clock)', 'class');
	assert.equal(init.role, 'lifecycle');
	assert.equal(init.opens, 'op');
	assert.deepEqual(parts('\tinit(limit integer, kept clock Clock)', 'class'), [['init', 'keyword', '10'], ['(', 'sign', '10'], ['limit', 'name', '11.2'], ['integer', 'type', '4'], [',', 'sign', '11.2'], ['kept', 'keyword', '11.2'], ['clock', 'name', '11.2'], ['Clock', 'type', '5'], [')', 'sign', '10']]);
	assert.deepEqual(parts('\tinit()', 'class'), [['init', 'keyword', '10'], ['(', 'sign', '10'], [')', 'sign', '10']]);
	const deinit = explainLine('\tdeinit()', 'class');
	assert.equal(deinit.role, 'lifecycle');
	assert.equal(deinit.opens, 'op');
	assert.deepEqual(parts('\tdeinit()', 'class'), [['deinit', 'keyword', '10'], ['(', 'sign', '10'], [')', 'sign', '10']]);
	assert.notEqual(init.fragments[1]?.explanation, deinit.fragments[1]?.explanation);
	assert.notEqual(explainLine('init()', 'class').fragments[1]?.explanation, deinit.fragments[2]?.explanation);
	assert.deepEqual(parts('\tdeinit(force bool)', 'class'), [['deinit', 'keyword', '10'], ['(', 'sign', '10'], ['force bool', 'unknown'], [')', 'sign', '10']]);
	assert.deepEqual(parts('\tinit() -> Cart', 'class'), [['init', 'keyword', '10'], ['(', 'sign', '10'], [')', 'sign', '10'], ['-> Cart', 'unknown']]);
	assert.deepEqual(parts('\tinit() on fail Broken', 'class'), [['init', 'keyword', '10'], ['(', 'sign', '10'], [')', 'sign', '10'], ['on fail Broken', 'unknown']]);
	for (const line of ['init', 'init(', 'init (a A)', 'initial()', 'deinit']) assert.deepEqual(parts(line, 'class'), [[line, 'unknown']], line);
	assert.deepEqual(parts('\tinit()', 'interface'), [['init()', 'unknown']]);
	assert.deepEqual(parts('init()'), [['init()', 'unknown']]);
	assert.deepEqual(explain('class C\n\tinit()\n\t\teffects:\n\t\t\t~ opens the store\n\t\tsteps:\n\t\t\tthrow Broken').map((line) => line.role), ['class', 'lifecycle', 'section', 'prose', 'section', 'step']);
});

test('visibility: and concurrency: take one of their values', () => {
	const sections = [['visibility', '12.12', ['public', 'internal']], ['concurrency', '12.16', ['serial', 'concurrent', 'unguarded']]] as const;
	for (const [section, spec, values] of sections) {
		for (const owner of ['class', 'interface'] as const) {
			const header = explainLine(`\t${section}:`, owner);
			assert.equal(header.role, 'section', section);
			assert.equal(header.opens, section, section);
			assert.deepEqual(parts(`\t${section}:`, owner), [[`${section}:`, 'keyword', spec]]);
		}
		for (const value of values) {
			assert.deepEqual(parts(`\t${section}: ${value}`, 'class'), [[`${section}:`, 'keyword', spec], [value, 'keyword', spec]], value);
			assert.equal(explainLine(`\t\t${value}`, section).role, 'value', value);
			assert.deepEqual(parts(`\t\t${value}`, section), [[value, 'keyword', spec]], value);
		}
		const texts = values.map((value) => explainLine(value, section).fragments[0]?.explanation);
		assert.equal(new Set(texts).size, values.length, section);
		assert.deepEqual(parts(`${section}: sometimes`, 'class'), [[`${section}:`, 'keyword', spec], ['sometimes', 'unknown']]);
		assert.deepEqual(parts(`${section}: ${values[0]} mostly`, 'class'), [[`${section}:`, 'keyword', spec], [`${values[0]} mostly`, 'unknown']]);
		assert.deepEqual(parts('sometimes', section), [['sometimes', 'unknown']]);
		assert.deepEqual(parts(`${section}: ${values[0]}`), [[`${section}: ${values[0]}`, 'unknown']]);
		assert.deepEqual(parts(`${section}: ${values[0]}`, 'op'), [[`${section}: ${values[0]}`, 'unknown']]);
	}
	assert.deepEqual(parts('serial', 'visibility'), [['serial', 'unknown']]);
	assert.deepEqual(parts('public', 'concurrency'), [['public', 'unknown']]);
	assert.equal(explainLine('~ a reader may see a batch half stored', 'concurrency').fragments.find((part) => part.kind === 'prose')?.spec, '12.16');
	assert.deepEqual(explain('class C\n\tconcurrency: concurrent\n\t\t~ a reader may see a batch half stored\n\tvisibility:\n\t\tpublic').map((line) => line.role), ['class', 'section', 'prose', 'section', 'value']);
});

test('invariants: opens a section of prose', () => {
	for (const owner of ['class', 'interface'] as const) {
		const header = explainLine('\tinvariants:', owner);
		assert.equal(header.role, 'section', owner);
		assert.equal(header.opens, 'invariants', owner);
		assert.deepEqual(parts('\tinvariants:', owner), [['invariants:', 'keyword', '12.8']]);
	}
	assert.deepEqual(parts('invariants: ~ the total is never negative', 'class'), [['invariants:', 'keyword', '12.8'], ['~', 'sign', '3.3'], ['the total is never negative', 'prose', '12.8']]);
	assert.equal(explainLine('\t\t~ no two items share an id', 'invariants').fragments.find((part) => part.kind === 'prose')?.spec, '12.8');
	assert.deepEqual(parts('\t\t#NoDuplicates no two items share an id', 'invariants'), [['#NoDuplicates no two items share an id', 'unknown']]);
	assert.deepEqual(parts('invariants:', 'op'), [['invariants:', 'unknown']]);
});
