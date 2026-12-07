import type { Buchungen, Terminangebote } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface BuchungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Buchungen;
  /** N:1-Ziel „Terminangebote": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  terminangeboteList: Terminangebote[];
  /** Klick auf die Terminangebote-Relation → overlay.push auf dessen Detail. */
  onOpenTerminangebote?: (record: Terminangebote) => void;
}

export function BuchungenDetails({
  record,
  terminangeboteList,
  onOpenTerminangebote,
}: BuchungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const terminTarget = terminangeboteList.find(r => r.record_id === extractRecordId(record.fields.termin));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('buchungen', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('buchungen', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('buchungen', 'geburtsdatum')} value={record.fields.geburtsdatum} format="date" />
        <RecordField label={fieldLabel('buchungen', 'telefon')} value={record.fields.telefon} format="text" />
        <RecordField label={fieldLabel('buchungen', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('buchungen', 'beschwerden')} value={record.fields.beschwerden} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('buchungen', 'hat_verordnung')} value={record.fields.hat_verordnung} format="bool" />
        <RecordField label={fieldLabel('buchungen', 'verordnung')} className="md:col-span-2">
          {record.fields.verordnung ? (
            <MediaThumbnail src={record.fields.verordnung as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('buchungen', 'krankenkasse')} value={record.fields.krankenkasse} format="pill" />
        <RecordField label={fieldLabel('buchungen', 'buchungsstatus')} value={record.fields.buchungsstatus} format="pill" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('buchungen', 'termin')}
          name={terminTarget ? (displayNameOf('terminangebote', terminTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={undefined}
          onClick={terminTarget && onOpenTerminangebote ? () => onOpenTerminangebote!(terminTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.BUCHUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('buchungen')} />
    </>
  );
}
