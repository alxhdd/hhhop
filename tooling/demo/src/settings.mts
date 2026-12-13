/**
 * The settings of a stage: what a visitor may change about the way a
 * presentation is shown, and the form in which a browser keeps that
 * from visit to visit. Nothing here touches the DOM.
 */

import { speedOf } from './reveal.mjs';
import type { StageSettings } from './types.mjs';

/** Name under which a browser keeps the settings. */
export const SETTINGS_KEY = 'hhhop.demo.settings';
/** The paces a stage offers, as shares of the usual one. */
export const SPEEDS: readonly number[] = [0.5, 1, 1.5, 2];
/** The text sizes a stage offers, as shares of the usual one. */
export const TEXT_SIZES: readonly number[] = [0.85, 1, 1.2, 1.4];
/** Smallest text size a setting may ask for. */
export const MIN_TEXT_SIZE = 0.5;
/** Largest text size a setting may ask for. */
export const MAX_TEXT_SIZE = 3;

/**
 * Returns the text size `value` asks for, as a share of the usual one:
 * a number above zero, kept between `MIN_TEXT_SIZE` and
 * `MAX_TEXT_SIZE`. Anything else is the usual size, 1.
 */
export function textSizeOf(value: unknown): number {
	if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 1;
	return Math.min(Math.max(value, MIN_TEXT_SIZE), MAX_TEXT_SIZE);
}

/**
 * Reads the settings a browser kept as `stored`. Whatever is missing
 * or is not what a setting may be is left out, so text that is not
 * settings at all gives none.
 */
export function parseSettings(stored: string | null | undefined): StageSettings {
	let kept: unknown;
	try {
		kept = JSON.parse(stored ?? '');
	} catch {
		return {};
	}
	if (typeof kept !== 'object' || kept === null || Array.isArray(kept)) return {};
	const { speed, motion, text } = kept as Record<string, unknown>;
	const settings: StageSettings = {};
	if (typeof speed === 'number' && Number.isFinite(speed) && speed > 0) settings.speed = speedOf(speed);
	if (typeof motion === 'boolean') settings.motion = motion;
	if (typeof text === 'number' && Number.isFinite(text) && text > 0) settings.text = textSizeOf(text);
	return settings;
}

/** Returns `settings` as the text a browser keeps; `parseSettings` reads it back. */
export function formatSettings(settings: StageSettings): string {
	return JSON.stringify(settings);
}
