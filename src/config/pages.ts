/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "termin-buchen": {
    "slug": "termin-buchen",
    "shape": "entry",
    "frame": {
      "link": null
    },
    "sources": [
      {
        "role": "subject",
        "entity": "terminangebote",
        "parentRef": null,
        "mode": "all",
        "conditions": [
          {
            "field": "status",
            "value": "frei"
          }
        ],
        "maxRecords": null,
        "title": "termin_beginn",
        "body": [
          "therapeutin",
          "dauer",
          "behandlungsart"
        ],
        "scopedByDoor": false
      }
    ],
    "creates": [
      {
        "role": "main",
        "entity": "buchungen",
        "fields": [
          {
            "key": "vorname",
            "required": true
          },
          {
            "key": "nachname",
            "required": true
          },
          {
            "key": "geburtsdatum",
            "required": true
          },
          {
            "key": "telefon",
            "required": true
          },
          {
            "key": "email",
            "required": true
          },
          {
            "key": "beschwerden",
            "required": true
          },
          {
            "key": "hat_verordnung",
            "required": false
          },
          {
            "key": "verordnung",
            "required": false,
            "when": {
              "field": "hat_verordnung",
              "values": [
                "true"
              ],
              "op": "in"
            }
          },
          {
            "key": "krankenkasse",
            "required": false,
            "when": {
              "field": "hat_verordnung",
              "values": [
                "true"
              ],
              "op": "in"
            }
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": null,
        "shownRef": "termin"
      }
    ],
    "selections": [
      {
        "kind": "one",
        "field": "termin",
        "source": "terminangebote"
      }
    ],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {
      "terminangebote": [
        "status"
      ],
      "buchungen": [
        "buchungsstatus"
      ]
    },
    "choices": [
      {
        "id": "slot",
        "on": {
          "part": "main",
          "field": "termin"
        },
        "source": {
          "kind": "shown"
        },
        "taken": {
          "entity": "buchungen",
          "per": null,
          "keys": [
            "termin"
          ],
          "free": {
            "statusField": "buchungsstatus",
            "freeKeys": [
              "abgesagt"
            ]
          },
          "skip": null
        },
        "max": {
          "each": 1,
          "stock": null,
          "perSend": null
        }
      }
    ]
  }
};
