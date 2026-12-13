/**
 * Browser entry point: registers the `<hhhop-demo>` and `<hhhop-stage>`
 * elements, so every such tag of the page shows its scenario. Load it
 * as a module script.
 */

import { defineElement } from './element.mjs';
import { defineStageElement } from './stage.mjs';

defineElement();
defineStageElement();
