/**
 * Types of the hhhop explainer.
 *
 * What the core gives is plain serializable data: a line of source
 * becomes a list of fragments, and joining the `text` of the fragments
 * of a line gives back the line, character for character. The types
 * of the page, `ExplainView` and `Figure`, stand at the end.
 */

/**
 * What a fragment of a line is.
 *
 * - `space`: whitespace, the indentation included; never explained.
 * - `keyword`: a word of the language, such as `struct`, `op`, `on fail` or `requires:`.
 * - `name`: a name the line declares: of a type, a field, an operation, a parameter.
 * - `type`: a type the line refers to by name, an error after `on fail` included.
 * - `sign`: a sign of the notation, such as `->`, `[]`, `?`, `|`, `=`, `(` or `~`.
 * - `value`: a value: of a constant or an enum member, a default, the arguments of a constraint.
 * - `constraint`: the name of a constraint under a type or a field.
 * - `guarantee`: the name of a named guarantee.
 * - `prose`: free prose after `~`.
 * - `comment`: a `//` comment.
 * - `unknown`: text the explainer does not recognise; never explained.
 */
export type FragmentKind =
	| 'space'
	| 'keyword'
	| 'name'
	| 'type'
	| 'sign'
	| 'value'
	| 'constraint'
	| 'guarantee'
	| 'prose'
	| 'comment'
	| 'unknown';

/** The text of one explanation and the place of the specification it rests on. */
export interface Entry {
	/** What the fragment means, in a sentence or two. */
	explanation: string;
	/** Number of the section of the specification the explanation is drawn from, e.g. `5.4`. */
	spec: string;
}

/** One stretch of a line. */
export interface Fragment {
	/** The characters of the fragment, exactly as they stand in the line. */
	text: string;
	/** What the fragment is. */
	kind: FragmentKind;
	/** What the fragment means; absent on a `space` and on an `unknown` fragment, present on every other. */
	explanation?: string;
	/** Number of the section of the specification `explanation` is drawn from; present exactly when `explanation` is. */
	spec?: string;
}

/**
 * What a line is as a whole.
 *
 * - `blank`: nothing but whitespace.
 * - `comment`: nothing but a comment.
 * - `prose`: a line that opens with `~`.
 * - `directive`: `reference lang`.
 * - `type`, `struct`, `enum`, `variant`, `error`, `const`, `interface`, `class`: the declaration its keyword names.
 * - `op`: the header of an operation: of an `op`, an `fn` or an `hlpr`.
 * - `state`: a private member of a component: a `state`, a `tool` or a `part`.
 * - `step`: a line of a body: a formal phrase of the steps vocabulary, or a step in prose; also a call of a scenario.
 * - `scenario`: the header of a scenario.
 * - `lifecycle`: a lifecycle member of a component: `init` or `deinit`.
 * - `constraint`: a constraint line under a type or a field.
 * - `field`: a field of a struct, or a payload field of an error.
 * - `member`: a member of an enum.
 * - `case`: a case of a variant.
 * - `value`: a line of the JSON value under a constant, or the value of a section in its block form.
 * - `section`: the header of a contract section, of an operation or of a component.
 * - `unknown`: a line the explainer does not recognise.
 */
export type LineRole =
	| 'blank'
	| 'comment'
	| 'prose'
	| 'directive'
	| 'type'
	| 'struct'
	| 'enum'
	| 'variant'
	| 'error'
	| 'const'
	| 'interface'
	| 'class'
	| 'op'
	| 'state'
	| 'step'
	| 'scenario'
	| 'lifecycle'
	| 'constraint'
	| 'field'
	| 'member'
	| 'case'
	| 'value'
	| 'section'
	| 'unknown';

/**
 * What the more-indented lines under a line belong to; it decides how
 * such a line is read, since the same words mean different things
 * under a `struct`, an `enum` and a `variant`.
 *
 * - `root`: no line above owns this one.
 * - `type`, `struct`, `enum`, `variant`, `error`, `const`, `interface`, `class`, `op`: the declaration of that keyword.
 * - `field`: a field of a struct.
 * - `requires`, `guarantees`, `effects`: the contract section of that name.
 * - `example`: the `example:` section of an operation.
 * - `scenarios`: the `example:` section of a component: its `scenario` blocks.
 * - `scenario`: the lines under a `scenario`: its calls.
 * - `visibility`, `concurrency`, `invariants`: the component section of that name.
 * - `steps`: a body: a `steps:`, `must:` or `should:` section, or the lines under an `if`, an `else`, a `case`, an `in parallel` or an `on` handler.
 * - `iterate`: the lines under an `iterate over`: its body, with the `on` handlers of a call it runs over.
 * - `match`: the lines under a `match`: its `case` lines and its `else`.
 * - `call`: the lines under a call: its `on` handlers.
 * - `unknown`: a line that owns nothing the explainer can read.
 */
export type OwnerKind =
	| 'root'
	| 'type'
	| 'struct'
	| 'field'
	| 'enum'
	| 'variant'
	| 'error'
	| 'const'
	| 'interface'
	| 'class'
	| 'op'
	| 'requires'
	| 'guarantees'
	| 'effects'
	| 'example'
	| 'scenarios'
	| 'scenario'
	| 'visibility'
	| 'concurrency'
	| 'invariants'
	| 'steps'
	| 'iterate'
	| 'match'
	| 'call'
	| 'unknown';

/** One line, explained on its own. */
export interface LineExplanation {
	/** What the line is as a whole. */
	role: LineRole;
	/** The fragments of the line, in order; their texts joined give the line. */
	fragments: Fragment[];
	/** What the more-indented lines under this one belong to. */
	opens: OwnerKind;
}

/** One line of an explained source. */
export interface ExplainedLine {
	/** Number of the line in the source, counted from 1. */
	number: number;
	/** What the line is as a whole. */
	role: LineRole;
	/** The fragments of the line, in order; their texts joined give the line. */
	fragments: Fragment[];
}

/** The parameters of an operation header, as found between its parentheses. */
export interface ParameterScan {
	/** The text of every parameter, whitespace included; joined with `,` they give the text between the parentheses. */
	segments: string[];
	/** Position of the closing parenthesis in the scanned text, or -1 when the header never closes. */
	end: number;
}

/** A source as the field shows it: the lines that are explained, and the ones past the limit. */
export interface Sheet {
	/** The explained lines, from the first line of the source up to the limit. */
	lines: ExplainedLine[];
	/** The lines past the limit, as they stand: shown, but not explained. */
	excess: string[];
}

/**
 * Where the parts of a figure stand, for the wires that join each
 * fragment of the repeated line to its note. All lengths are in the
 * same unit and from the same corner; fragments are listed left to
 * right and notes top to bottom, in the same order.
 */
export interface WireGeometry {
	/** Horizontal position at which the wire of each fragment starts. */
	anchors: number[];
	/** Vertical position at which every wire starts: just under the repeated line. */
	top: number;
	/** Vertical position at which the wire of each fragment enters its note. */
	entries: number[];
	/** Horizontal position of the right edge of the notes, where the wires end. */
	edge: number;
	/** Distance between two neighbouring wires. */
	step: number;
}

/** What `mount` takes besides the element to draw into. */
export interface MountOptions {
	/** The source the field starts with; empty when left out. */
	code?: string;
	/** How many lines are explained; `MAX_LINES` when left out. */
	limit?: number;
}

/** A mounted explainer. */
export interface ExplainView {
	/** The source that stands in the field. */
	readonly code: string;
	/** Puts `code` in the field in place of what stands there. */
	setCode(code: string): void;
	/** Takes the explainer off the page: its elements and everything that listens for it. */
	destroy(): void;
}

/** One row of a repeated line as it stands on the page: the elements its wires are laid by. */
export interface Figure {
	/** The element of the figure; the wires are laid from its corner. */
	root: HTMLElement;
	/** The list of the notes; its right edge is where the wires end. */
	list: HTMLElement;
	/** The fragments of the row, left to right. */
	parts: HTMLElement[];
	/** The notes, one for every fragment, in the same order. */
	notes: HTMLElement[];
	/** The wires, one for every fragment, in the same order. */
	wires: SVGPathElement[];
}
