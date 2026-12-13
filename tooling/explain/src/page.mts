/**
 * Browser entry point: registers the `<hhhop-explain>` element, so
 * every such tag of the page shows an explainer. Load it as a module
 * script.
 */

import { defineElement } from './element.mjs';

defineElement();
