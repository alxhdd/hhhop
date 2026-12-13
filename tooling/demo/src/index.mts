/**
 * hhhop presentation engine — public entry point.
 *
 * The core is browser-safe: no DOM, no Node APIs, zero runtime
 * dependencies. `loadScenario` fetches a scenario document and checks
 * it, `parseScenario` checks one that is already parsed, and `Player`
 * plays the result.
 */

export * from './types.mjs';
export { applyParts, applyStep, DiffError, emptyPanes, GENERATED_ID_PREFIX, replay } from './apply.mjs';
export { countLines, countMarks } from './count.mjs';
export { linkMap } from './links.mjs';
export { LoadError, loadScenario } from './load.mjs';
export { Player } from './player.mjs';
export { MAX_STATES, parseScenario, SCENARIO_FORMAT, ScenarioError, validateScenario } from './scenario.mjs';
export { panesOn, sideOf } from './sides.mjs';
export { trailOf } from './trail.mjs';
