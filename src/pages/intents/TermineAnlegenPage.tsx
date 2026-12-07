/**
 * Freie Termine anlegen — 2-Schritt-Wizard.
 * Steps: 1) Mehrere Termine erfassen (Therapeutin, Datum und Uhrzeit, Dauer, Behandlungsart) → 2) Prüfen & anlegen.
 * Reads: —. Writes: terminangebote (mehrere pro Durchlauf, Status fest „frei“).
 * Composes: IntentWizardShell, ListEntries, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { ListEntries } from '@/components/blocks/ListEntries';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { useTermineAnlegenFlow } from '@/lib/journey/flows/TermineAnlegen';
import { tx } from '@/i18n';

export default function TermineAnlegenPage() {
  const [step, setStep] = useState(1);
  const flow = useTermineAnlegenFlow({
    steps: { therapeutin: 1, termin_beginn: 1, dauer: 1, behandlungsart: 1 },
  });
  const form = flow.forms.terminangebote;

  return (
    <IntentWizardShell
      title={tx('Freie Termine anlegen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Lege mehrere freie Termine für deine Praxis in einem Rutsch an.'),
        needs: [tx('Therapeutin'), tx('Datum und Uhrzeit'), tx('Dauer'), tx('Behandlungsart')],
      }}
    >
      <WizardStep
        label={tx('Termine erfassen')}
        description={tx('Erfasse einen Termin und füge ihn hinzu — wiederhole das für jeden weiteren freien Termin.')}
      >
        <div className="space-y-4">
          <ListEntries list={flow.lists.terminangebote} addLabel={tx('Termin hinzufügen')}>
            <Bound form={form} name="therapeutin" />
            <Bound form={form} name="termin_beginn" />
            <Bound form={form} name="dauer" />
            <Bound form={form} name="behandlungsart" />
          </ListEntries>
          <StepNav
            hideBack
            onNext={() => flow.validateStep(1)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')} description={tx('Schau dir die Termine noch einmal an.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'status', label: tx('Status'), value: tx('Frei') }]}
            whatHappensNext={tx('Jeder Termin wird als freier Termin angelegt und kann danach gebucht werden.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          restartLabel={tx('Weitere Termine anlegen')}
          next={[
            { label: tx('Weitere Termine anlegen'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Buchung bestätigen oder absagen'), href: '#/intents/buchung-bearbeiten' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Die neuen Termine sind jetzt frei und können gebucht werden.')}
        />
      )}
    </IntentWizardShell>
  );
}
