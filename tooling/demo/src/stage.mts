/**
 * The `<hhhop-stage>` custom element: a stage that shows the scenario
 * its address asks for, offers the others and lets the visitor set how
 * a presentation is shown.
 *
 *     <hhhop-stage catalogue="scenarios/index.json">Shown until the catalogue is loaded.</hhhop-stage>
 *
 * The element loads the catalogue its `catalogue` names when it enters
 * a page, and shows one scenario of it as a `<hhhop-demo>` in the stage
 * layout: the one whose id the address of the page carries in the
 * parameter `scenario`, as in `stage.html?scenario=files`, or the first
 * of the catalogue when the address names none. An id the catalogue
 * does not have is reported in place of a presentation, with the ids
 * there are. The attributes `steps` and `tutor` of the stage are handed
 * on to the presentation; `speed` is its pace until the visitor sets
 * another.
 *
 * Above the presentation stands a menu of the scenarios: the title of
 * the one shown, which opens a list of links, one per scenario of the
 * catalogue. A link carries the address of its scenario, so it can be
 * copied or opened in another tab; followed in place, it changes the
 * address and the presentation without loading the page anew, and the
 * Back button of the browser returns to the scenario before. The
 * title the presentation draws for itself is not shown: the menu says
 * it. The title of the page names the scenario shown too, in front of
 * the title the page came with.
 *
 * Beside the menu stands the button of the settings: the pace of what
 * a move shows, the size of the text of the presentation, and whether
 * moves are shown in motion, which follows the visitor's system until
 * it is set here. A setting takes effect at once, on the presentation
 * shown and on every one after it, and the browser keeps it for the
 * next visit under `hhhop.demo.settings`; `Reset` forgets them all.
 * The text size reaches the stylesheet as the custom property
 * `--demo-text` of `div.demo-stage-body`.
 *
 * The menu and the settings close on Escape and when the focus or a
 * click goes elsewhere.
 *
 * It draws into the light DOM: `div.demo-stage-bar` with the menu and
 * the settings, and `div.demo-stage-body` with the presentation or the
 * report.
 *
 * The class extends `HTMLElement`, so this module loads only in a
 * browser.
 */

import { addressOf, entryOf, loadCatalogue, requestedScenario } from './catalogue.mjs';
import { ELEMENT_NAME } from './element.mjs';
import { speedOf } from './reveal.mjs';
import { formatSettings, parseSettings, SETTINGS_KEY, SPEEDS, TEXT_SIZES } from './settings.mjs';
import type { Catalogue, CatalogueEntry, StageSettings } from './types.mjs';
import { renderError } from './view.mjs';

/** Name of the custom element. */
export const STAGE_ELEMENT_NAME = 'hhhop-stage';
/** The attributes of the stage that its presentation takes over. */
const HANDED_ON: readonly string[] = ['steps', 'tutor'];
/** Name of the menu of scenarios, for assistive technology. */
const MENU_LABEL = 'Scenarios';
/** What the menu shows in place of a title when no scenario is shown. */
const CHOOSE_LABEL = 'Choose a scenario';
/** Label of the button that opens the settings. */
const SETTINGS_LABEL = 'Settings';
/** Label of the setting of the pace. */
const SPEED_LABEL = 'Speed';
/** Label of the setting of the text size. */
const TEXT_LABEL = 'Text size';
/** Label of the setting of motion. */
const MOTION_LABEL = 'Animations';
/** Label of the button that forgets the settings. */
const RESET_LABEL = 'Reset';

/** How many stages were built so far: the source of the names of their groups of options. */
let stagesBuilt = 0;

/** Creates an element with the class `className` and, when given, the text `text`. */
function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	node.className = className;
	if (text !== undefined) node.textContent = text;
	return node;
}

/** Returns the settings the browser kept; none when it keeps nothing or may not be asked. */
function keptSettings(): StageSettings {
	try {
		return parseSettings(localStorage.getItem(SETTINGS_KEY));
	} catch {
		return {};
	}
}

/** Has the browser keep `settings` for the next visit, or nothing when there are none. A browser that may not keep anything is left alone. */
function keepSettings(settings: StageSettings): void {
	try {
		if (Object.keys(settings).length === 0) localStorage.removeItem(SETTINGS_KEY);
		else localStorage.setItem(SETTINGS_KEY, formatSettings(settings));
	} catch {
		// The settings then last as long as the page.
	}
}

/**
 * Builds one setting with a few values to choose from: a group named
 * `label` of one option per value, which shows what `caption` makes of
 * the value. The options are marked `data-setting` with `setting`.
 */
function choice(label: string, setting: 'speed' | 'text', group: string, values: readonly number[], caption: (value: number) => string): HTMLFieldSetElement {
	const field = element('fieldset', 'demo-stage-field');
	const options = element('div', 'demo-stage-options');
	for (const value of values) {
		const option = element('label', 'demo-stage-option');
		const input = element('input', 'demo-stage-input');
		input.type = 'radio';
		input.name = group;
		input.value = String(value);
		input.dataset['setting'] = setting;
		option.append(input, element('span', 'demo-stage-value', caption(value)));
		options.append(option);
	}
	field.append(element('legend', 'demo-stage-legend', label), options);
	return field;
}

/** The `<hhhop-stage>` element. */
export class HhhopStageElement extends HTMLElement {
	/** Cancels the load of the catalogue in progress, when there is one. */
	private loading: AbortController | undefined;
	/** The catalogue, once it is loaded. */
	private catalogue: Catalogue | undefined;
	/** Address of the catalogue; the addresses of its scenarios are relative to it. */
	private address: URL | undefined;
	/** What the visitor has set; a setting not touched is absent. */
	private settings: StageSettings = keptSettings();
	/** The presentation on the stage, when there is one. */
	private demo: HTMLElement | undefined;
	/** Title the page came with; the title of the scenario shown stands in front of it. */
	private pageTitle: string | undefined;
	/** The menu of scenarios. */
	private readonly menu = element('details', 'demo-stage-menu');
	/** Shows the title of the scenario on the stage and opens the menu. */
	private readonly current = element('summary', 'demo-stage-current');
	/** Holds one link per scenario of the catalogue. */
	private readonly list = element('ul', 'demo-stage-scenarios');
	/** The settings. */
	private readonly panel = element('details', 'demo-stage-settings');
	/** Holds the presentation, or the report of why there is none. */
	private readonly body = element('div', 'demo-stage-body');
	/** Shows the scenario of the address the browser went back or forward to. */
	private readonly onHistory = (): void => this.present();
	/** Closes the menu and the settings when a click lands outside them. */
	private readonly onClick = (event: MouseEvent): void => {
		for (const drop of [this.menu, this.panel]) {
			if (!(event.target instanceof Node) || !drop.contains(event.target)) drop.open = false;
		}
	};

	/** Builds the parts of the stage; they enter the page once the catalogue is loaded. */
	public constructor() {
		super();
		this.menu.append(this.current, this.list);
		this.list.addEventListener('click', (event) => this.follow(event));

		stagesBuilt += 1;
		const motion = element('label', 'demo-stage-check');
		const motionInput = element('input', 'demo-stage-input');
		motionInput.type = 'checkbox';
		motionInput.dataset['setting'] = 'motion';
		motion.append(motionInput, element('span', 'demo-stage-value', MOTION_LABEL));
		const reset = element('button', 'demo-button demo-stage-reset', RESET_LABEL);
		reset.type = 'button';
		reset.addEventListener('click', () => this.adopt({}));
		const box = element('div', 'demo-stage-panel');
		box.append(
			choice(SPEED_LABEL, 'speed', `demo-stage-speed-${stagesBuilt}`, SPEEDS, (value) => `${value}×`),
			choice(TEXT_LABEL, 'text', `demo-stage-text-${stagesBuilt}`, TEXT_SIZES, (value) => `${Math.round(value * 100)}%`),
			motion,
			reset,
		);
		box.addEventListener('change', (event) => this.adjust(event));
		this.panel.append(element('summary', 'demo-stage-settings-button', SETTINGS_LABEL), box);

		for (const drop of [this.menu, this.panel]) {
			drop.addEventListener('keydown', (event) => {
				if (event.key !== 'Escape' || !drop.open) return;
				drop.open = false;
				drop.querySelector('summary')?.focus();
			});
			drop.addEventListener('focusout', (event) => {
				// A focus that goes nowhere may be a click on a link or an option, where a browser does not focus those: the click decides then.
				if (event.relatedTarget instanceof Node && !drop.contains(event.relatedTarget)) drop.open = false;
			});
		}
	}

	/** Called by the browser when the element enters a document: shows the scenario the address asks for. */
	public connectedCallback(): void {
		addEventListener('popstate', this.onHistory);
		document.addEventListener('click', this.onClick);
		void this.show();
	}

	/** Called by the browser when the element leaves its document: cancels a load in progress and stops listening to the page. */
	public disconnectedCallback(): void {
		removeEventListener('popstate', this.onHistory);
		document.removeEventListener('click', this.onClick);
		this.loading?.abort();
		this.loading = undefined;
	}

	/** Loads the catalogue, unless it is loaded already, and shows the stage, or the reason why it cannot. */
	private async show(): Promise<void> {
		const source = this.getAttribute('catalogue');
		if (source === null || this.catalogue) return;
		this.loading?.abort();
		const controller = new AbortController();
		this.loading = controller;
		try {
			const address = new URL(source, document.baseURI);
			const catalogue = await loadCatalogue(address, { signal: controller.signal });
			if (controller.signal.aborted) return;
			this.catalogue = catalogue;
			this.address = address;
			const nav = element('nav', 'demo-stage-nav');
			nav.setAttribute('aria-label', MENU_LABEL);
			nav.append(this.menu);
			const bar = element('div', 'demo-stage-bar');
			bar.append(nav, this.panel);
			this.replaceChildren(bar, this.body);
			this.present();
		} catch (error) {
			if (controller.signal.aborted) return;
			console.error(error);
			this.replaceChildren(this.body);
			renderError(this.body, error);
		} finally {
			if (this.loading === controller) this.loading = undefined;
		}
	}

	/** Shows the scenario the address asks for, or the reason why it cannot, and brings the menu in step. */
	private present(): void {
		if (!this.catalogue || !this.address) return;
		let shown: CatalogueEntry | undefined;
		this.demo = undefined;
		try {
			shown = entryOf(this.catalogue, requestedScenario(location.search));
			const demo = document.createElement(ELEMENT_NAME);
			demo.setAttribute('src', new URL(shown.src, this.address).href);
			demo.setAttribute('layout', 'stage');
			for (const name of HANDED_ON) {
				const value = this.getAttribute(name);
				if (value !== null) demo.setAttribute(name, value);
			}
			this.demo = demo;
			// The presentation reads its attributes when it enters the page.
			this.apply();
			this.body.replaceChildren(demo);
		} catch (error) {
			console.error(error);
			renderError(this.body, error);
			this.apply();
		}
		this.menu.open = false;
		this.current.textContent = shown?.title ?? CHOOSE_LABEL;
		this.pageTitle ??= document.title;
		document.title = shown ? `${shown.title} · ${this.pageTitle}` : this.pageTitle;
		this.list.replaceChildren(...this.catalogue.scenarios.map((entry) => {
			const link = element('a', 'demo-stage-scenario', entry.title);
			link.href = addressOf(location.href, entry.id);
			if (entry === shown) link.setAttribute('aria-current', 'page');
			const item = document.createElement('li');
			item.append(link);
			return item;
		}));
	}

	/**
	 * Follows a link of the menu in place: the address changes and the
	 * scenario with it, and the page stays. A click that asks the
	 * browser for more, such as another tab, is left to the browser.
	 */
	private follow(event: MouseEvent): void {
		const link = event.target instanceof Element ? event.target.closest('a') : null;
		if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		if (link.href !== location.href) history.pushState(null, '', link.href);
		// The presentation takes the focus only when nothing else has it.
		if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
		this.present();
	}

	/** Takes over the setting the visitor has just changed in the panel. */
	private adjust(event: Event): void {
		const input = event.target;
		if (!(input instanceof HTMLInputElement)) return;
		const setting = input.dataset['setting'];
		if (setting === 'motion') this.adopt({ ...this.settings, motion: input.checked });
		else if (setting === 'speed') this.adopt({ ...this.settings, speed: Number(input.value) });
		else if (setting === 'text') this.adopt({ ...this.settings, text: Number(input.value) });
	}

	/** Makes `settings` the settings of the stage: the browser keeps them and the presentation follows them. */
	private adopt(settings: StageSettings): void {
		this.settings = settings;
		keepSettings(settings);
		this.apply();
	}

	/**
	 * Brings the presentation and the panel in line with the settings.
	 * A setting the visitor has not touched has its usual value: the
	 * pace is the one the attribute `speed` names, the text has its
	 * usual size, and motion follows the visitor's system.
	 */
	private apply(): void {
		const speed = this.settings.speed ?? speedOf(this.getAttribute('speed'));
		const text = this.settings.text ?? 1;
		const motion = this.settings.motion;
		this.body.style.setProperty('--demo-text', String(text));
		if (this.demo) {
			this.demo.setAttribute('speed', String(speed));
			if (motion === undefined) this.demo.removeAttribute('motion');
			else this.demo.setAttribute('motion', motion ? 'on' : 'off');
		}
		for (const input of this.panel.querySelectorAll('input')) {
			const setting = input.dataset['setting'];
			if (setting === 'motion') input.checked = motion ?? !matchMedia('(prefers-reduced-motion: reduce)').matches;
			else input.checked = Number(input.value) === (setting === 'speed' ? speed : text);
		}
	}
}

/** Registers `<hhhop-stage>` with the browser; calling it again changes nothing. */
export function defineStageElement(): void {
	if (!customElements.get(STAGE_ELEMENT_NAME)) customElements.define(STAGE_ELEMENT_NAME, HhhopStageElement);
}
