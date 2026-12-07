/**
 * useTerminBuchenPage — the workings of the public page „termin-buchen“, generated from the plan.
 *
 * Neupatienten sehen die freien Termine nach Tag gruppiert, wählen nach Behandlungsart und buchen einen Termin. Bereits vergebene Termine sind nicht mehr buchbar und werden nicht angezeigt. Wer eine ärztliche Verordnung hat, lädt ein Foto oder PDF hoch und nennt die Krankenkasse. Wer keine hat, bekommt den Hinweis, dass es dann eine Selbstzahler-Behandlung ist. Die Beschwerden sind Pflicht.
 *
 * A surface draws what this returns and nothing else: it loads no config, makes no port,
 * reads no link and sends nothing itself.
 *
 *   const page = useTerminBuchenPage();
 *   switch (page.state) { case 'open': …; case 'sent': …; case 'empty': …; … }
 *
 * States: loading · unavailable (not published, or it could not be read — `retry`) ·
 * missing-link (opened without its record, or the record is gone) · empty (nothing to answer
 * right now) · open (the visitor makes the entry) · sent (just sent — `entry.another()`).
 */
import type { JourneyRecord } from '@/lib/journey';
import { usePublicEntry, type PublicEntryView } from '@/lib/journey/usePublicEntry';
import type { EntityKey } from '@/lib/journey/rules';
import type { PublicPageBase } from '@/lib/journey/usePublicPage';
import { frameHeading, frameState, usePageFacts, usePageFrame } from '@/lib/journey/pageFrame';
import { ENTRIES } from '@/config/entries';

export const TerminBuchenSlug = 'termin-buchen';

export type TerminBuchenState = 'loading' | 'unavailable' | 'missing-link' | 'empty' | 'open' | 'sent';
export type TerminBuchenFactKey = never;

export interface TerminBuchenFact {
  key: TerminBuchenFactKey;
  /** the field's label in the structure */
  label: string;
  /** the value as text (dates and choices formatted); never empty — an empty field is no fact */
  text: string;
}

export interface TerminBuchenPage {
  state: TerminBuchenState;
  /** the link record's name, else the page's own title */
  heading: string;
  /** the page's sentence under the heading (the owner's words, Seitenverwaltung) */
  lead: string;
  /** what the page says about its link record, in the plan's order; only filled fields */
  facts: TerminBuchenFact[];
  fact(key: TerminBuchenFactKey): string;
  /** the link record, once read */
  record: JourneyRecord | null;
  /** the entry: the shown record, the visitor's input and send, what was sent, the entries so far */
  entry: PublicEntryView;
  retry(): void;
  base: PublicPageBase;
}

const FACTS: Array<{ key: TerminBuchenFactKey; label: string }> = [];
const HEAD: EntityKey | null = null;
/** the design's steps: the visitor fields each step asks — [] = one card (checked against the page before the code) */
const STEPS: string[][] = [["vorname", "nachname", "geburtsdatum"], ["telefon", "email"], ["beschwerden", "hat_verordnung", "verordnung", "krankenkasse"]];
/** the design's last step „Alles richtig?“ before the send */
const REVIEW = true;

export function useTerminBuchenPage(): TerminBuchenPage {
  // the frame (base, door, link record, facts), then the page's one section with its send
  const frame = usePageFrame(TerminBuchenSlug, HEAD);
  const { base, record } = frame;
  const entry = usePublicEntry({ port: base.port, spec: ENTRIES[TerminBuchenSlug], linkedId: base.linkedId, draftKey: TerminBuchenSlug, steps: STEPS, review: REVIEW });
  const { facts, fact } = usePageFacts(record, FACTS);
  const state: TerminBuchenState = frameState(base, frame.head)
    ?? (entry.status === 'loading' ? 'loading'
      : entry.status === 'error' ? 'unavailable'
        : entry.status === 'done' ? 'sent'
          : entry.status === 'empty' ? 'empty' : 'open');
  return {
    state,
    heading: frameHeading(base, record, null),
    lead: base.description,
    facts,
    fact,
    record,
    entry,
    retry: () => { frame.reloadHead(); entry.reload(); },
    base,
  };
}
