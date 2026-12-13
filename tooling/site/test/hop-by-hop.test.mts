/**
 * Tests of Hop by Hop: the parser's reading of the README, the plan and
 * the hop files, the conventions it enforces, and the pages rendered
 * from the model.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HOP_BY_HOP_NAME, parseHopByHop, parsePlan, readHopByHopSources } from '../src/hop-by-hop.mjs';
import { renderHop } from '../src/pages/hop.mjs';
import { renderHopsAll } from '../src/pages/hops-all.mjs';
import { renderHopsIndex } from '../src/pages/hops-index.mjs';
import { StructureError } from '../src/parse.mjs';
import type { HopByHopSources } from '../src/types.mjs';
import { LIVE_HOP_BY_HOP } from './helpers.mjs';

/** README of the small form: one stage, a written hop, a planned hop and one reference part. */
const README = [
	'# hhhop, Hop by Hop',
	'',
	'Intro of the form.',
	'',
	'More about `§1.1` addresses.',
	'',
	'## Stage I — First',
	'',
	'After it: something',
	'useful.',
	'',
	'- [Hop 1 — Alpha](01-alpha.md)',
	'- Hop 2 — Beta `kw`',
	'',
	'## Reference',
	'',
	'- R1 — Tables',
	'',
].join('\n');

/** Plan of the small form, with the prose a real plan carries around its lists. */
const PLAN = [
	'# Plan',
	'',
	'- **Not a section:** 27 files.',
	'',
	'### Etap I — Pierwszy',
	'',
	'**Hop 1 — Alpha**',
	'- 1.1 One — opis `name(x)` (§1)',
	'- 1.2 Two: `x` (§2, §3.1)',
	'',
	'**Hop 2 — Beta `kw`**',
	'- 2.1 Later — opis (tekst nowy)',
	'',
	'- R1 Tables — opis (§18)',
	'',
].join('\n');

/** The written hop of the small form. */
const ALPHA = [
	'# Hop 1 — Alpha',
	'',
	'Intro of alpha <b> & more. Second sentence.',
	'',
	'## 1.1 One',
	'',
	'Text with §1.2, with §2.1 and with §R1; `§99.9` is only an example.',
	'',
	'- first item',
	'  continued',
	'- second item (§1.1)',
	'',
	'> **Ahead:** more in §2.1.',
	'',
	'## 1.2 Two: `x`',
	'',
	'```hhhop',
	'class A   // §99.9 stays as it is',
	'```',
	'',
	'| Kind | Meaning |',
	'|---|---|',
	'| `a` | see §1.1 |',
	'',
	'> **Invalid example** — wrong.',
	'>',
	'> ```hhhop',
	'> \tprop a integer',
	'> ```',
	'',
].join('\n');

/** Returns the small form; `alpha` replaces the text of its one hop file. */
function sources(alpha: string = ALPHA): HopByHopSources {
	return { readme: README, plan: PLAN, files: [{ name: '01-alpha.md', text: alpha }] };
}

/** Asserts that parsing fails with a `StructureError` about Hop by Hop whose message matches. */
function assertRejected(input: HopByHopSources, message: RegExp): void {
	assert.throws(() => parseHopByHop(input), (error: unknown) => (
		error instanceof StructureError && error.document === HOP_BY_HOP_NAME && message.test(error.message)
	), `expected a StructureError matching ${message}`);
}

test('the model takes stages and hops from the README, sections from the plan and text from the hop files', () => {
	const model = parseHopByHop(sources());
	assert.equal(model.title, 'hhhop, Hop by Hop');
	assert.equal(model.intro.length, 2);
	assert.deepStrictEqual(model.stages.map((stage) => [stage.numeral, stage.title, stage.hops]), [['I', 'First', [1, 2]]]);
	assert.deepStrictEqual(model.stages[0]!.promise, [{ t: 'After it: something useful.', c: '' }]);
	assert.deepStrictEqual(model.hops.map((hop) => [hop.n, hop.title, hop.stage, hop.written !== undefined]), [
		[1, 'Alpha', 0, true],
		[2, 'Beta `kw`', 0, false],
	]);
	assert.deepStrictEqual(model.hops[1]!.sections, [{ id: '2.1', title: 'Later', source: '' }]);
	assert.deepStrictEqual(model.reference, [{ id: 'R1', title: 'Tables' }]);

	const alpha = model.hops[0]!.written!;
	assert.equal(alpha.slug, '01-alpha');
	assert.deepStrictEqual(alpha.sections.map((section) => [section.id, section.title, section.source]), [
		['1.1', 'One', '§1'],
		['1.2', 'Two: `x`', '§2, §3.1'],
	]);
	assert.deepStrictEqual(alpha.sections[0]!.blocks.map((block) => block.kind), ['p', 'list', 'callout']);
	assert.deepStrictEqual(alpha.sections[1]!.blocks.map((block) => block.kind), ['code', 'table', 'callout']);
	const invalid = alpha.sections[1]!.blocks[2]!;
	assert.ok(invalid.kind === 'callout' && invalid.variant === 'invalid');
	assert.deepStrictEqual(invalid.blocks.map((block) => block.kind), ['p', 'code']);
});

test('the plan parser splits a line into title and source and skips the plan\'s own prose', () => {
	const plan = parsePlan(PLAN);
	assert.deepStrictEqual([...plan.hops.keys()], [1, 2]);
	assert.deepStrictEqual(plan.hops.get(1)!.sections[0], { id: '1.1', title: 'One', source: '§1' });
	assert.deepStrictEqual(plan.reference, [{ id: 'R1', title: 'Tables' }]);
	assert.throws(() => parsePlan(PLAN.replace('- 1.2 Two', '- 1.3 Two')), /PLAN\.md: section 1\.3 is out of order; expected 1\.2/);
	assert.throws(() => parsePlan(PLAN.replace('**Hop 2 ', '**Hop 3 ')), /PLAN\.md: hop 3 is out of order; expected hop 2 here/);
});

test('a hop file that breaks a convention is rejected with the file and the place', () => {
	const cases: [string, string, RegExp][] = [
		['with §2.1 and', 'with §9.9 and', /^01-alpha\.md: the address §9\.9 names no section of the plan$/],
		['with §2.1 and', 'with §7 and', /^01-alpha\.md, line 7: an address must have the form §N\.M or §RN/],
		['```hhhop\nclass A', '```\nclass A', /^01-alpha\.md, section 1\.2: a code fence without a language; expected one of hhhop, ts, go$/],
		['```hhhop\nclass A', '```php\nclass A', /section 1\.2: a `php` code fence/],
		['  continued', '  - nested', /^01-alpha\.md, section 1\.1: nested lists are not part of the subset: "- nested"$/],
		['> **Ahead:** more', '> More', /section 1\.1: a block quote must open with \*\*Ahead:\*\* or \*\*Invalid example\*\*$/],
		['## 1.2 Two: `x`', '### Deeper', /^01-alpha\.md, line 15: unexpected heading "### Deeper"; expected "## 1\.2 Title"$/],
		['## 1.2 Two: `x`', '## 1.3 Two: `x`', /unexpected heading "## 1\.3 Two: `x`"; expected "## 1\.2 Title"$/],
		['## 1.2 Two: `x`', '## 1.2 Second', /^01-alpha\.md: expected section "1\.2 Two: `x`" as in the plan, found "1\.2 Second"$/],
		['# Hop 1 — Alpha', '# Hop 1 — Alfa', /^01-alpha\.md: the file of hop 1 "Alfa" must be named 01-alfa\.md$/],
		['# Hop 1 — Alpha', '# Alpha', /^01-alpha\.md: the first line must be "# Hop N — Title"$/],
	];
	for (const [from, to, message] of cases) {
		assert.ok(ALPHA.includes(from), `the fixture no longer contains "${from}"`);
		assertRejected(sources(ALPHA.replace(from, to)), message);
	}
	assertRejected(sources(`${ALPHA}\n## 1.3 Extra\n\nText.\n`), /^01-alpha\.md: section "1\.3 Extra" is not in the plan$/);
	assertRejected(sources(ALPHA.slice(0, ALPHA.indexOf('## 1.2'))), /expected section "1\.2 Two: `x`" as in the plan, found the end of the hop$/);
});

test('the README, the plan and the hop files must agree', () => {
	const base = sources();
	assertRejected({ ...base, readme: README.replace('Hop 2 — Beta `kw`', 'Hop 2 — Beta') }, /^README\.md: the title of hop 2, "Beta", differs from the plan's "Beta `kw`"$/);
	assertRejected({ ...base, readme: README.replace('- Hop 2 — Beta `kw`\n', '') }, /^README\.md lists 1 hops, PLAN\.md lists 2$/);
	assertRejected({ ...base, readme: README.replace('[Hop 1 — Alpha](01-alpha.md)', 'Hop 1 — Alpha') }, /^01-alpha\.md: the hop file is not linked from README\.md$/);
	assertRejected({ ...base, files: [] }, /^README\.md: hop 1 links to 01-alpha\.md, which does not exist$/);
	assertRejected({ ...base, readme: README.replace('- R1 — Tables', '- R1 — Index') }, /the reference parts of README\.md differ from those of PLAN\.md/);
	assertRejected({ ...base, readme: README.replace('After it: something\nuseful.\n', '') }, /^README\.md, stage I: expected one paragraph, the stage's promise, before its hops$/);
	assertRejected({ ...base, readme: README.replace('## Reference', '## Appendix') }, /^README\.md: unexpected heading "## Appendix"/);
});

test('a hop page links every address: to the section when written, to the contents while pending', () => {
	const model = parseHopByHop(sources());
	const html = renderHop(model, model.hops[0]!.written!);
	assert.ok(html.includes('<a class="ref" href="../01-alpha/index.html#s-1-2" title="1.2 Two: x">§1.2</a>'));
	assert.ok(html.includes('<a class="ref ref-pending" href="../index.html#hop-2" title="2.1 Later (not written yet)">§2.1</a>'));
	assert.ok(html.includes('<a class="ref ref-pending" href="../index.html#r1" title="R1 Tables (not written yet)">§R1</a>'));
	assert.ok(html.includes('<li>second item (<a class="ref" href="../01-alpha/index.html#s-1-1" title="1.1 One">§1.1</a>)</li>'));
	assert.ok(html.includes('<td>see <a class="ref" href="../01-alpha/index.html#s-1-1" title="1.1 One">§1.1</a></td>'));
	assert.ok(html.includes('<code>§99.9</code> is only an example.'));
	assert.ok(html.includes('// §99.9 stays as it is'));
	assert.equal(html.match(/class="ref[ "]/g)?.length, 6);
});

test('a hop page carries the menu of stages and hops, the hop\'s sections, sources and callouts', () => {
	const model = parseHopByHop(sources());
	const html = renderHop(model, model.hops[0]!.written!);
	assert.match(html, /<title>Alpha · Hop by Hop · hhhop<\/title>/);
	assert.match(html, /<meta name="description" content="Intro of alpha &lt;b&gt; &amp; more\.">/);
	assert.ok(html.includes('<p>Intro of alpha &lt;b&gt; &amp; more. Second sentence.</p>'));
	assert.ok(html.includes('All 2 hops</a>'));
	assert.ok(html.includes('<nav class="hop-menu" aria-label="Stages and hops">'));
	assert.ok(html.includes('<div class="menu-stage menu-current">\n<p class="menu-stage-title"><a href="../01-alpha/index.html"><span class="menu-stage-number">Stage I</span>First</a></p>'));
	assert.ok(html.includes('<li><a class="menu-hop" href="../01-alpha/index.html" aria-current="page"><span class="sec-no">1</span> Alpha</a>\n<ul class="menu-sections">'));
	assert.ok(html.includes('<li><a href="index.html#s-1-2"><span class="sec-no">1.2</span> Two: <code>x</code></a></li>\n</ul>\n</li>'));
	assert.ok(html.includes('<li><span class="menu-hop menu-pending"><span class="sec-no">2</span> Beta <code>kw</code></span></li>'));
	assert.ok(html.indexOf('<nav class="hop-menu"') < html.indexOf('<h1>'), 'the menu comes before the text');
	assert.ok(html.includes('<p class="where">Stage I · First · hop 1 of 2</p>'));
	assert.ok(html.includes('<section class="prose hop-section" id="s-1-2">\n<h2><span class="sec-no">1.2</span> Two: <code>x</code></h2>\n<p class="source">spec v1.2 §2, §3.1</p>'));
	assert.ok(html.includes('<aside class="callout callout-ahead">\n<p><strong>Ahead:</strong> more in '));
	assert.ok(html.includes('<aside class="callout callout-invalid">\n<p><strong>Invalid example</strong> — wrong.</p>\n<figure class="panel panel-spec">'));
	assert.ok(html.includes('<span class="step step-next step-pending">Next: Beta <code>kw</code> · not written yet</span>'));
	assert.ok(!html.includes('Previous: '));
});

test('the contents list every hop with its sections and link only the written ones', () => {
	const html = renderHopsIndex(parseHopByHop(sources()));
	assert.ok(html.includes('<h1>hhhop, <span class="accent">Hop by Hop</span></h1>'));
	assert.ok(html.includes('<p class="lede">Intro of the form.</p>'));
	assert.ok(html.includes('More about <code>§1.1</code> addresses.'));
	assert.ok(html.includes('<p class="note">1 of 2 hops are written. <a href="all/index.html">'));
	assert.ok(html.includes('<p class="range">Stage I · hops 1–2</p>\n<h2>First</h2>\n<p class="promise">After it: something useful.</p>'));
	assert.ok(html.includes('<article class="hop-card" id="hop-1">\n<h3><a href="01-alpha/index.html"><span class="hop-number">Hop 1</span>Alpha</a></h3>'));
	assert.ok(html.includes('<li><a href="01-alpha/index.html#s-1-1"><span class="sec-no">1.1</span> One</a></li>'));
	assert.ok(html.includes('<article class="hop-card hop-card-pending" id="hop-2">\n<h3><span class="hop-number">Hop 2</span>Beta <code>kw</code></h3>\n<p class="pending-note">not written yet</p>'));
	assert.ok(html.includes('<li><span class="sec-no">2.1</span> Later</li>'));
	assert.ok(html.includes('<li id="r1"><span class="sec-no">R1</span> Tables</li>'));
});

test('the one-page view holds every written hop and addresses its own sections', () => {
	const html = renderHopsAll(parseHopByHop(sources()));
	assert.ok(html.includes('<section class="band" id="hop-1">'));
	assert.ok(html.includes('<h3><span class="sec-no">1.1</span> One</h3>'));
	assert.ok(html.includes('<a class="ref" href="index.html#s-1-2" title="1.2 Two: x">§1.2</a>'));
	assert.ok(html.includes('<a class="ref ref-pending" href="../index.html#hop-2" title="2.1 Later (not written yet)">§2.1</a>'));
	assert.ok(html.includes('<a class="chip" href="index.html#hop-1">1 Alpha</a>'));
});

test('the repository\'s Hop by Hop directory parses, and every written hop follows the plan', () => {
	const live = readHopByHopSources(LIVE_HOP_BY_HOP);
	assert.ok(live.files.length > 0);
	const model = parseHopByHop(live);
	assert.equal(model.hops.filter((hop) => hop.written).length, live.files.length);
	model.hops.forEach((hop, index) => assert.equal(hop.n, index + 1));
	assert.deepStrictEqual(model.stages.flatMap((stage) => stage.hops), model.hops.map((hop) => hop.n));
});
