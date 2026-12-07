/**
 * Buchung bestätigen oder absagen — 4-Schritt-Wizard.
 * Steps: 1) Angefragte Buchung auswählen → 2) Angaben und Verordnung prüfen → 3) Bestätigen oder absagen → 4) Prüfen & speichern.
 * Reads: buchungen, terminangebote. Writes: buchungen (buchungsstatus), terminangebote (status=frei).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IconCheck, IconPaperclip, IconPhone } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldLookup, fieldDate, fieldRef } from '@/lib/journey';
import type { JourneyRecord } from '@/lib/journey';
import { useBuchungBearbeitenFlow } from '@/lib/journey/flows/BuchungBearbeiten';
import { tx } from '@/i18n';

function whenText(r: JourneyRecord | undefined): string {
  const iso = r ? fieldDate(r, 'termin_beginn') : null;
  if (!iso) return '';
  try {
    return format(parseISO(iso), 'dd.MM.yyyy HH:mm');
  } catch {
    return iso;
  }
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
      <dt className="text-sm text-muted-foreground sm:w-44 shrink-0">{label}</dt>
      <dd className="text-sm font-medium text-foreground min-w-0 break-words">{value || '—'}</dd>
    </div>
  );
}

export default function BuchungBearbeitenPage() {
  const [step, setStep] = useState(1);
  const flow = useBuchungBearbeitenFlow({
    steps: { buchungen: 1, terminangebote: 1, buchungsstatus: 3 },
    items: {
      buchungen: (b, ctx) => ({
        id: b.id,
        title: `${fieldText(b, 'vorname')} ${fieldText(b, 'nachname')}`.trim() || tx('Ohne Namen'),
        subtitle: [ctx.ref('termin'), fieldText(b, 'telefon')].filter(Boolean).join(' · '),
      }),
      terminangebote: t => ({
        id: t.id,
        title: whenText(t) || tx('Termin'),
        subtitle: fieldLookup(t, 'therapeutin')?.label,
      }),
    },
  });

  const pickBuchung = flow.pick('buchungen');
  const pickTermin = flow.pick('terminangebote');
  const buchung = flow.targets.buchungen.record;
  const termin = flow.targets.terminangebote.record;

  const onPickBuchung = (id: string) => {
    pickBuchung.onSelect(id);
    // the slot of the booking is the second record this flow changes
    const rec = flow.picks.buchungen.recordOf(id);
    const terminId = rec ? fieldRef(rec, 'termin') : null;
    if (terminId) pickTermin.onSelect(terminId);
  };

  const hatVerordnung = buchung ? Boolean(buchung.fields.hat_verordnung) : false;
  const verordnung = buchung ? buchung.fields.verordnung : null;

  return (
    <IntentWizardShell
      title={tx('Buchung bestätigen oder absagen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Prüfe eine angefragte Buchung und bestätige oder sage sie ab.'),
        needs: [tx('Die angefragte Buchung'), tx('Ein Blick auf Angaben und Verordnung')],
      }}
    >
      <WizardStep label={tx('Buchung')} heading={tx('Angefragte Buchung auswählen')} description={tx('Wähle die Anfrage, die du bearbeiten möchtest.')}>
        <EntitySelectStep
          {...flow.picks.buchungen.select}
          selectedId={pickBuchung.selectedId}
          onSelect={onPickBuchung}
          avatar="initials"
          searchPlaceholder={tx('Name, Telefon oder Beschwerden …')}
          emptyText={tx('Zurzeit gibt es keine angefragte Buchung.')}
        />
      </WizardStep>

      <WizardStep label={tx('Angaben')} heading={tx('Angaben und Verordnung prüfen')} description={tx('Schau dir an, was die Person angegeben hat.')}>
        {buchung ? (
          <div className="space-y-4">
            <dl className="space-y-3 rounded-xl border border-border bg-muted/40 p-4">
              <Row label={tx('Name')} value={`${fieldText(buchung, 'vorname')} ${fieldText(buchung, 'nachname')}`.trim()} />
              <Row
                label={tx('Telefon')}
                value={
                  fieldText(buchung, 'telefon') ? (
                    <span className="inline-flex items-center gap-1.5">
                      <IconPhone size={14} className="shrink-0" />
                      {fieldText(buchung, 'telefon')}
                    </span>
                  ) : null
                }
              />
              <Row label={tx('Termin')} value={[whenText(termin), fieldLookup(termin ?? buchung, 'therapeutin')?.label, termin ? fieldLookup(termin, 'behandlungsart')?.label : null, termin ? fieldLookup(termin, 'dauer')?.label : null].filter(Boolean).join(' · ')} />
              <Row label={tx('Beschwerden')} value={fieldText(buchung, 'beschwerden')} />
              <Row label={tx('Krankenkasse')} value={fieldLookup(buchung, 'krankenkasse')?.label} />
              <Row
                label={tx('Ärztliche Verordnung')}
                value={
                  hatVerordnung || verordnung ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700">
                      <IconCheck size={14} className="shrink-0" />
                      {tx('Liegt vor')}
                      {verordnung ? <IconPaperclip size={14} className="shrink-0" /> : null}
                    </span>
                  ) : (
                    tx('Keine Verordnung angegeben')
                  )
                }
              />
            </dl>
            <StepNav onBack={() => setStep(1)} onNext={() => true} nextStepLabel={tx('Entscheiden')} />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        )}
      </WizardStep>

      <WizardStep label={tx('Entscheidung')} heading={tx('Bestätigen oder absagen')} description={tx('Setze den Status der Buchung.')}>
        {buchung ? (
          <div className="space-y-4">
            <Bound form={flow.forms.buchungen} name="buchungsstatus" />
            <StepNav onBack={() => setStep(2)} onNext={() => flow.validateStep(3)} nextStepLabel={tx('Prüfen')} />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        )}
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Der Status der Buchung wird gespeichert. Bei einer Absage wird der Termin wieder frei.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          actions={{ copy: false, print: false }}
          title={tx('Buchung aktualisiert')}
          next={[
            { label: tx('Weitere Buchung bearbeiten'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Freie Termine anlegen'), href: '#/intents/termine-anlegen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
