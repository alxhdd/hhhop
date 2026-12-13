/**
 * Parser of Hop by Hop: the form of the specification kept in
 * `spec/hop-by-hop/`, one file per hop.
 *
 * Three kinds of document are read together. `README.md` gives the
 * title, the introduction, the stages and the hops of each stage.
 * `PLAN.md` gives the sections of every hop, written or not, so an
 * address such as `§14.3` can be checked before its hop exists. The hop
 * files, `NN-title.md`, give the text.
 *
 * The parser is strict on purpose. A hop file is both a document people
 * read as markdown and the input of this generator, so it keeps to a
 * small subset and to fixed conventions; anything else ends the build
 * with a `StructureError` that names the file and the place.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseBlocks, slugOf, StructureError } from './parse.mjs';
import type {
	Block, CalloutVariant, Hop, HopBlock, HopByHopModel, HopByHopSources, HopEntry, HopFile, HopSection, Plan, PlanHop,
	Readme, ReadmeHop, ReferenceEntry, Stage,
} from './types.mjs';

/** What a `StructureError` of this parser names as its document. */
export const HOP_BY_HOP_NAME = 'spec/hop-by-hop';
/** File with the title, the introduction, the stages and their hops. */
const README_FILE = 'README.md';
/** File with the sections of every hop. */
const PLAN_FILE = 'PLAN.md';

/** Name of a hop file. */
const HOP_FILE = /^\d{2}-.+\.md$/;
/** First line of a hop file. */
const HOP_TITLE = /^# Hop (\d+) — (.+)$/;
/** Heading of a section of a hop. */
const SECTION_HEADING = /^## (\d+)\.(\d+) (.+)$/;
/** An address in running text; the capture is the address without the section sign. */
export const ADDRESS = /§(R\d+|\d+\.\d+)/g;
/** An inline code span; addresses inside one are examples, not references. */
const CODE_SPAN = /`[^`]*`/g;
/** Languages a code fence of a hop may name. */
const FENCE_LANGUAGES: readonly string[] = ['hhhop', 'ts', 'go'];
/** Bold opening of a block quote, mapped to what the quote is. */
const CALLOUTS: Readonly<Record<string, CalloutVariant>> = { 'Ahead:': 'ahead', 'Invalid example': 'invalid' };

/** Hop line of the plan. */
const PLAN_HOP = /^\*\*Hop (\d+) — (.+)\*\*$/;
/** Section line of the plan. */
const PLAN_SECTION = /^- (\d+)\.(\d+) (.+)$/;
/** Reference line of the plan. */
const PLAN_REFERENCE = /^- (R\d+) (.+)$/;
/** A plan line's closing parenthesis, which names the source. */
const PLAN_SOURCE = /^(.*) \(([^()]*)\)$/;
/** A source that names sections of the specification. */
const SPEC_SECTIONS = /^§[\d.]+(?:, §[\d.]+)*$/;
/** Separator between a title and its description in the plan. */
const PLAN_DASH = ' — ';

/** Title line of the README. */
const README_TITLE = /^# (.+)$/;
/** Stage heading of the README. */
const README_STAGE = /^## Stage ([IVX]+) — (.+)$/;
/** Heading of the README's reference part. */
const README_REFERENCE = '## Reference';
/** Hop line of a stage, with or without a link to the hop's file. */
const README_HOP = /^- (?:\[Hop (\d+) — (.+)\]\(([^)]+)\)|Hop (\d+) — (.+))$/;
/** Line of the README's reference part. */
const README_REFERENCE_LINE = /^- (R\d+) — (.+)$/;

/** Reads the documents of Hop by Hop from their directory. */
export function readHopByHopSources(directory: string): HopByHopSources {
	const files: HopFile[] = readdirSync(directory)
		.filter((name) => HOP_FILE.test(name))
		.sort()
		.map((name) => ({ name, text: readFileSync(join(directory, name), 'utf8') }));
	return {
		readme: readFileSync(join(directory, README_FILE), 'utf8'),
		plan: readFileSync(join(directory, PLAN_FILE), 'utf8'),
		files,
	};
}

/** Splits a plan line's text into its title and the specification sections it names as the source. */
function titleAndSource(text: string): { title: string; source: string } {
	const closing = PLAN_SOURCE.exec(text);
	const body = closing ? closing[1]! : text;
	const source = closing && SPEC_SECTIONS.test(closing[2]!) ? closing[2]! : '';
	const dash = body.indexOf(PLAN_DASH);
	return { title: (dash < 0 ? body : body.slice(0, dash)).trim(), source };
}

/**
 * Parses the plan: every hop with its sections, and the parts of the
 * reference. Lines of other shapes are the plan's own prose and are
 * skipped.
 */
export function parsePlan(plan: string): Plan {
	const hops = new Map<number, PlanHop>();
	const reference: ReferenceEntry[] = [];
	let current: PlanHop | undefined;
	let currentNumber = 0;
	for (const line of plan.split('\n')) {
		const hop = PLAN_HOP.exec(line);
		const section = PLAN_SECTION.exec(line);
		const part = PLAN_REFERENCE.exec(line);
		if (hop) {
			currentNumber = Number(hop[1]);
			if (currentNumber !== hops.size + 1) {
				throw new StructureError(`${PLAN_FILE}: hop ${currentNumber} is out of order; expected hop ${hops.size + 1} here`);
			}
			current = { title: hop[2]!, sections: [] };
			hops.set(currentNumber, current);
		} else if (section) {
			const id = `${section[1]}.${section[2]}`;
			if (!current || Number(section[1]) !== currentNumber || Number(section[2]) !== current.sections.length + 1) {
				const expected = current ? `${currentNumber}.${current.sections.length + 1}` : 'a hop line first';
				throw new StructureError(`${PLAN_FILE}: section ${id} is out of order; expected ${expected}`);
			}
			current.sections.push({ id, ...titleAndSource(section[3]!) });
		} else if (part) {
			reference.push({ id: part[1]!, title: titleAndSource(part[2]!).title });
		}
	}
	if (hops.size === 0) throw new StructureError(`${PLAN_FILE}: no hop found; expected lines of the form "**Hop N — Title**"`);
	for (const [n, hop] of hops) {
		if (hop.sections.length === 0) throw new StructureError(`${PLAN_FILE}: hop ${n} "${hop.title}" has no sections`);
	}
	return { hops, reference };
}

/** Parses the lines under one stage heading: the promise, then the hops. */
function parseStage(numeral: string, title: string, lines: readonly string[], hops: ReadmeHop[]): Stage {
	const where = `${README_FILE}, stage ${numeral}`;
	const stage: Stage = { numeral, title, promise: [], hops: [] };
	const prose: string[] = [];
	for (const line of lines) {
		if (!line.startsWith('- ')) {
			prose.push(line);
			continue;
		}
		const match = README_HOP.exec(line);
		if (!match) throw new StructureError(`${where}: "${line}" is not a hop line; expected "- Hop N — Title" or "- [Hop N — Title](file.md)"`);
		const hop: ReadmeHop = { n: Number(match[1] ?? match[4]), title: (match[2] ?? match[5])!, file: match[3] ?? '' };
		if (hop.n !== hops.length + 1) throw new StructureError(`${where}: hop ${hop.n} is out of order; expected hop ${hops.length + 1} here`);
		hops.push(hop);
		stage.hops.push(hop.n);
	}
	const blocks = parseBlocks(prose, where);
	const promise = blocks[0];
	if (blocks.length !== 1 || !promise || promise.kind !== 'p') {
		throw new StructureError(`${where}: expected one paragraph, the stage's promise, before its hops`);
	}
	if (stage.hops.length === 0) throw new StructureError(`${where}: the stage has no hops`);
	stage.promise = promise.segs;
	return stage;
}

/** Parses the README: title, introduction, stages with their hops, and the reference part. */
export function parseReadme(readme: string): Readme {
	const lines = readme.split('\n');
	const title = README_TITLE.exec(lines[0] ?? '');
	if (!title) throw new StructureError(`${README_FILE}: the first line must be the title, "# Title"`);

	const headings: number[] = [];
	lines.forEach((line, index) => {
		if (index > 0 && line.startsWith('#')) headings.push(index);
	});
	const firstHeading = headings[0] ?? lines.length;
	const result: Readme = {
		title: title[1]!,
		intro: parseBlocks(lines.slice(1, firstHeading), `${README_FILE}, introduction`),
		stages: [],
		hops: [],
		reference: [],
	};
	headings.forEach((at, index) => {
		const heading = lines[at]!;
		const body = lines.slice(at + 1, headings[index + 1] ?? lines.length);
		const stage = README_STAGE.exec(heading);
		if (stage) {
			result.stages.push(parseStage(stage[1]!, stage[2]!, body, result.hops));
		} else if (heading === README_REFERENCE) {
			for (const line of body) {
				if (line.trim() === '') continue;
				const part = README_REFERENCE_LINE.exec(line);
				if (!part) throw new StructureError(`${README_FILE}, reference: "${line}" is not a reference line; expected "- RN — Title"`);
				result.reference.push({ id: part[1]!, title: part[2]! });
			}
		} else {
			throw new StructureError(`${README_FILE}: unexpected heading "${heading}"; expected "## Stage N — Title" or "${README_REFERENCE}"`);
		}
	});
	if (result.stages.length === 0) throw new StructureError(`${README_FILE}: no stage found; expected headings of the form "## Stage I — Title"`);
	return result;
}

/** Checks the lines of a hop outside block quotes for markdown the subset leaves out. */
function checkLines(lines: readonly string[], where: string): void {
	let inFence = false;
	for (const line of lines) {
		if (line.startsWith('```')) inFence = !inFence;
		else if (!inFence && /^\s+- /.test(line)) throw new StructureError(`${where}: nested lists are not part of the subset: "${line.trim()}"`);
	}
}

/** Checks parsed blocks: every code fence must name a language the site can highlight. */
function checkBlocks(blocks: readonly Block[], where: string): void {
	for (const block of blocks) {
		if (block.kind === 'code' && !FENCE_LANGUAGES.includes(block.lang)) {
			const found = block.lang === '' ? 'a code fence without a language' : `a \`${block.lang}\` code fence`;
			throw new StructureError(`${where}: ${found}; expected one of ${FENCE_LANGUAGES.join(', ')}`);
		}
	}
}

/** Parses a run of lines that holds no block quote. */
function parseRun(lines: readonly string[], where: string): Block[] {
	checkLines(lines, where);
	const blocks = parseBlocks(lines, where);
	checkBlocks(blocks, where);
	return blocks;
}

/** Turns the lines of one block quote, with their `>` removed, into a callout. */
function parseCallout(lines: readonly string[], where: string): HopBlock {
	const blocks = parseRun(lines, where);
	const first = blocks[0];
	const opening = first && first.kind === 'p' && first.segs[0]?.c === 'b' ? first.segs[0].t : '';
	const variant = CALLOUTS[opening];
	if (!variant) {
		const allowed = Object.keys(CALLOUTS).map((text) => `**${text}**`).join(' or ');
		throw new StructureError(`${where}: a block quote must open with ${allowed}`);
	}
	return { kind: 'callout', variant, blocks };
}

/**
 * Parses the lines of a hop's introduction or of one section into
 * blocks. A run of lines starting with `>` is a callout with blocks of
 * its own; everything else is the subset `parseBlocks` reads.
 */
export function parseHopBlocks(raw: readonly string[], where: string): HopBlock[] {
	const blocks: HopBlock[] = [];
	let run: string[] = [];
	let quote: string[] = [];
	let inFence = false;
	/** Closes the run of plain lines collected so far. */
	const closeRun = (): void => {
		blocks.push(...parseRun(run, where));
		run = [];
	};
	/** Closes the block quote collected so far. */
	const closeQuote = (): void => {
		if (quote.length > 0) blocks.push(parseCallout(quote, where));
		quote = [];
	};
	for (const line of raw) {
		if (!inFence && line.startsWith('>')) {
			closeRun();
			quote.push(line.replace(/^> ?/, ''));
			continue;
		}
		closeQuote();
		if (line.startsWith('```')) inFence = !inFence;
		run.push(line);
	}
	closeRun();
	closeQuote();
	return blocks;
}

/**
 * Parses one hop file. The name must be the hop's number and title in
 * kebab case; the first line is `# Hop N — Title`; sections are
 * `## N.M Title`, numbered from 1 without gaps; no other heading is
 * allowed.
 */
export function parseHopFile(file: HopFile): Hop {
	const lines = file.text.split('\n');
	const title = HOP_TITLE.exec(lines[0] ?? '');
	if (!title) throw new StructureError(`${file.name}: the first line must be "# Hop N — Title"`);
	const n = Number(title[1]);
	const slug = slugOf(n, title[2]!);
	if (file.name !== `${slug}.md`) {
		throw new StructureError(`${file.name}: the file of hop ${n} "${title[2]}" must be named ${slug}.md`);
	}

	const hop: Hop = { n, title: title[2]!, slug, intro: [], sections: [] };
	const drafts: { section: HopSection; raw: string[] }[] = [];
	const intro: string[] = [];
	let inFence = false;
	lines.slice(1).forEach((line, index) => {
		if (line.startsWith('```')) inFence = !inFence;
		if (!inFence && line.startsWith('#')) {
			const heading = SECTION_HEADING.exec(line);
			const expected = `${n}.${drafts.length + 1}`;
			if (!heading || `${heading[1]}.${heading[2]}` !== expected) {
				throw new StructureError(`${file.name}, line ${index + 2}: unexpected heading "${line}"; expected "## ${expected} Title"`);
			}
			drafts.push({ section: { id: expected, title: heading[3]!, source: '', blocks: [] }, raw: [] });
		} else if (drafts.length > 0) {
			drafts.at(-1)!.raw.push(line);
		} else {
			intro.push(line);
		}
	});
	if (drafts.length === 0) throw new StructureError(`${file.name}: the hop has no sections; expected "## ${n}.1 Title"`);

	hop.intro = parseHopBlocks(intro, `${file.name}, introduction`);
	for (const draft of drafts) {
		draft.section.blocks = parseHopBlocks(draft.raw, `${file.name}, section ${draft.section.id}`);
		hop.sections.push(draft.section);
	}
	return hop;
}

/** Returns the addresses used in a hop file's running text, outside code fences and inline code. */
function addressesOf(file: HopFile): string[] {
	const found: string[] = [];
	let inFence = false;
	file.text.split('\n').forEach((raw, index) => {
		const line = raw.replace(/^> ?/, '');
		if (line.startsWith('```')) {
			inFence = !inFence;
			return;
		}
		if (inFence) return;
		const text = line.replace(CODE_SPAN, '');
		const signs = text.split('§').length - 1;
		const addresses = [...text.matchAll(ADDRESS)].map((match) => match[1]!);
		if (addresses.length !== signs) {
			throw new StructureError(`${file.name}, line ${index + 1}: an address must have the form §N.M or §RN: "${text.trim()}"`);
		}
		found.push(...addresses);
	});
	return found;
}

/** Checks a written hop against the plan: same title, same sections, and every address known to the plan. */
function checkHop(hop: Hop, file: HopFile, planned: PlanHop, known: ReadonlySet<string>): void {
	if (hop.title !== planned.title) {
		throw new StructureError(`${file.name}: the title "${hop.title}" differs from the plan's "${planned.title}"`);
	}
	const written = hop.sections.map((section) => `${section.id} ${section.title}`);
	const expected = planned.sections.map((section) => `${section.id} ${section.title}`);
	expected.forEach((line, index) => {
		if (written[index] !== line) {
			throw new StructureError(`${file.name}: expected section "${line}" as in the plan, found ${written[index] ? `"${written[index]}"` : 'the end of the hop'}`);
		}
	});
	if (written.length > expected.length) {
		throw new StructureError(`${file.name}: section "${written[expected.length]}" is not in the plan`);
	}
	hop.sections.forEach((section, index) => {
		section.source = planned.sections[index]!.source;
	});
	for (const address of addressesOf(file)) {
		if (!known.has(address)) throw new StructureError(`${file.name}: the address §${address} names no section of the plan`);
	}
}

/** Writes reference parts as one line, for comparing two lists of them. */
function referenceList(parts: readonly ReferenceEntry[]): string {
	return parts.map((part) => `${part.id} ${part.title}`).join('; ');
}

/** Builds the model from the three kinds of document, checking each against the others. */
function buildModel(sources: HopByHopSources): HopByHopModel {
	const readme = parseReadme(sources.readme);
	const plan = parsePlan(sources.plan);

	if (readme.hops.length !== plan.hops.size) {
		throw new StructureError(`${README_FILE} lists ${readme.hops.length} hops, ${PLAN_FILE} lists ${plan.hops.size}`);
	}
	if (referenceList(readme.reference) !== referenceList(plan.reference)) {
		throw new StructureError(`the reference parts of ${README_FILE} differ from those of ${PLAN_FILE}`);
	}

	const known = new Set<string>(plan.reference.map((part) => part.id));
	for (const hop of plan.hops.values()) for (const section of hop.sections) known.add(section.id);

	const files = new Map(sources.files.map((file) => [file.name, file]));
	const linked = new Set(readme.hops.map((hop) => hop.file).filter((name) => name !== ''));
	for (const name of files.keys()) {
		if (!linked.has(name)) throw new StructureError(`${name}: the hop file is not linked from ${README_FILE}`);
	}

	const stageOf = new Map<number, number>();
	readme.stages.forEach((stage, index) => stage.hops.forEach((n) => stageOf.set(n, index)));
	const hops: HopEntry[] = readme.hops.map((listedHop) => {
		const plannedHop = plan.hops.get(listedHop.n)!;
		if (listedHop.title !== plannedHop.title) {
			throw new StructureError(`${README_FILE}: the title of hop ${listedHop.n}, "${listedHop.title}", differs from the plan's "${plannedHop.title}"`);
		}
		const entry: HopEntry = { n: listedHop.n, title: listedHop.title, stage: stageOf.get(listedHop.n)!, sections: plannedHop.sections };
		if (listedHop.file === '') return entry;
		const file = files.get(listedHop.file);
		if (!file) throw new StructureError(`${README_FILE}: hop ${listedHop.n} links to ${listedHop.file}, which does not exist`);
		const hop = parseHopFile(file);
		if (hop.n !== listedHop.n) throw new StructureError(`${README_FILE}: hop ${listedHop.n} links to ${file.name}, the file of hop ${hop.n}`);
		checkHop(hop, file, plannedHop, known);
		entry.written = hop;
		return entry;
	});

	return { title: readme.title, intro: readme.intro, stages: readme.stages, hops, reference: readme.reference };
}

/**
 * Parses Hop by Hop into the model the site renders. Throws
 * `StructureError`, with `document` naming the Hop by Hop directory,
 * when a document breaks the conventions or the documents disagree.
 */
export function parseHopByHop(sources: HopByHopSources): HopByHopModel {
	try {
		return buildModel(sources);
	} catch (error) {
		if (error instanceof StructureError && error.document !== HOP_BY_HOP_NAME) {
			throw new StructureError(error.message, HOP_BY_HOP_NAME);
		}
		throw error;
	}
}
