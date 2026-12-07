// Auto-generated. Per-entity form-enhancements config for "Terminangebote".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["therapeutin", "behandlungsart", {"row": ["termin_beginn", "dauer"], "cols": "2fr 1fr"}, "status"],
  defaults: {
    'termin_beginn': { kind: 'today', withTime: true },
    'status': { kind: 'lookup', key: 'frei', label: 'Frei' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
