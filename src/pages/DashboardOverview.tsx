import { useMemo, useState } from 'react';
import { addDays, addMinutes, format, isAfter, isBefore, parseISO, startOfDay } from 'date-fns';
import { IconCalendarPlus, IconCheck, IconClockQuestion, IconCoin, IconCalendarEvent } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor } from '@/config/plan';
import type { EnrichedBuchungen } from '@/types/enriched';
import type { Buchungen, Terminangebote } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { lookupKey } from '@/lib/formatters';
import { dateFnsLocale, tx, appLabel } from '@/i18n';
import { countOf } from '@/config/plan';
import { gruss, namen, useClock } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { Button } from '@/components/ui/button';
import {
  ResourceTimeline,
  type ResourceEvent,
  type ResourceGroup,
} from '@/components/widgets/ResourceTimeline';

type Filter = 'all' | 'angefragt' | 'selbstzahler';

const THERAPEUTINNEN = ['therapeutin_1', 'therapeutin_2', 'therapeutin_3'];

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { terminangebote, buchungen, terminangeboteMap } = data;
  const clock = useClock();
  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type !== 'buchungen') return undefined;
      const b = top.record as EnrichedBuchungen;
      if (lookupKey(b.fields.buchungsstatus) !== 'angefragt') return undefined;
      const go = flowActionFor('buchungen', 'buchungsstatus', b.record_id, 'bestaetigt');
      return go ? { label: tx('Buchung bestätigen'), onClick: go } : undefined;
    },
  });
  const enrichedBuchungen = crud.enriched.buchungen;

  const [filter, setFilter] = useState<Filter>('all');
  const [cursor, setCursor] = useState<Date>(() => new Date());

  const terminOf = (b: Buchungen): Terminangebote | undefined => {
    const id = extractRecordId(b.fields.termin);
    return id ? terminangeboteMap.get(id) : undefined;
  };
  const patient = (b: Buchungen) => [b.fields.vorname, b.fields.nachname].filter(Boolean).join(' ') || '—';
  const isSelbstzahler = (b: Buchungen) =>
    !b.fields.hat_verordnung || lookupKey(b.fields.krankenkasse) === 'selbstzahler';
  const statusOf = (b: Buchungen) => lookupKey(b.fields.buchungsstatus) ?? 'angefragt';
  const terminStart = (b: Buchungen) => {
    const s = terminOf(b)?.fields.termin_beginn;
    return s ? parseISO(s) : null;
  };

  const aktive = useMemo(() => enrichedBuchungen.filter(b => statusOf(b) !== 'abgesagt'), [enrichedBuchungen]);
  const angefragt = useMemo(
    () => enrichedBuchungen
      .filter(b => statusOf(b) === 'angefragt')
      .sort((a, b) => (terminStart(a)?.getTime() ?? 0) - (terminStart(b)?.getTime() ?? 0)),
    [enrichedBuchungen, terminangeboteMap],
  );
  const selbstzahler = useMemo(() => aktive.filter(isSelbstzahler), [aktive]);

  // Freie Termine der kommenden 7 Tage (abgesagte Buchungen geben den Termin wieder frei → Status 'frei')
  const freie = useMemo(() => {
    const von = startOfDay(clock);
    const bis = addDays(von, 8);
    return terminangebote
      .filter(t => lookupKey(t.fields.status) === 'frei' && t.fields.termin_beginn)
      .filter(t => {
        const d = parseISO(t.fields.termin_beginn!);
        return !isBefore(d, clock) && isBefore(d, bis) && isAfter(d, von);
      })
      .sort((a, b) => a.fields.termin_beginn!.localeCompare(b.fields.termin_beginn!));
  }, [terminangebote, clock]);

  const therapeutinLabel = (key: string) =>
    terminangebote.find(t => lookupKey(t.fields.therapeutin) === key)?.fields.therapeutin?.label
    ?? data.terminangebote.find(() => false)?.fields.therapeutin?.label
    ?? key;

  const groups: ResourceGroup[] = THERAPEUTINNEN.map(key => ({
    key,
    label: terminangebote.find(t => lookupKey(t.fields.therapeutin) === key)?.fields.therapeutin?.label
      ?? therapeutinLabel(key).replace('therapeutin_', 'Therapeutin '),
  }));

  const visible = useMemo(() => {
    if (filter === 'angefragt') return angefragt;
    if (filter === 'selbstzahler') return selbstzahler;
    return aktive;
  }, [filter, angefragt, selbstzahler, aktive]);

  const events: ResourceEvent[] = visible.flatMap(b => {
    const t = terminOf(b);
    const key = t ? lookupKey(t.fields.therapeutin) : null;
    if (!t?.fields.termin_beginn || !key) return [];
    const start = parseISO(t.fields.termin_beginn);
    const minuten = lookupKey(t.fields.dauer) === 'minuten_60' ? 60 : 30;
    const status = statusOf(b);
    return [{
      id: `buchung:${b.record_id}`,
      start: t.fields.termin_beginn,
      end: format(addMinutes(start, minuten), "yyyy-MM-dd'T'HH:mm"),
      title: patient(b),
      subtitle: `${t.fields.behandlungsart?.label ?? ''}${isSelbstzahler(b) ? ' · ' + tx('Selbstzahler') : ''}`,
      tone: status === 'bestaetigt' ? 'success' : isSelbstzahler(b) ? 'primary' : 'warning',
      group: key,
    }];
  });

  const nextAngefragt = angefragt[0];
  const names = namen(angefragt.map(b => b.fields.vorname ?? patient(b)));
  const contextLine = angefragt.length > 0
    ? tx`${names} warten auf deine Bestätigung.`
    : freie.length > 0
      ? tx`Alle Anfragen sind bearbeitet — ${countOf('terminangebote', freie.length, appLabel('terminangebote'))} frei in den nächsten 7 Tagen.`
      : tx`Alle Anfragen sind bearbeitet — lege neue freie Termine an.`;

  const openBuchung = (id: string) => {
    const r = enrichedBuchungen.find(b => b.record_id === id);
    if (r) crud.buchungen.openDetail(r);
  };

  const dayLabel = (iso: string) => format(parseISO(iso), 'EEE dd.MM. HH:mm', { locale: dateFnsLocale() });
  const openFlowCreate = () => { window.location.hash = '/intents/termine-anlegen'; };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{contextLine}</p>
        </div>
        <Button onClick={openFlowCreate} className="shrink-0">
          <IconCalendarPlus size={16} className="mr-2 shrink-0" />
          {tx('Freie Termine anlegen')}
        </Button>
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Zu bestätigen')}
              value={angefragt.length}
              icon={<IconClockQuestion size={16} className="text-muted-foreground" />}
              tone={angefragt.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => (f === 'angefragt' ? 'all' : 'angefragt'))}
              active={filter === 'angefragt'}
            />
            <StatStripItem
              title={tx('Selbstzahler')}
              value={selbstzahler.length}
              icon={<IconCoin size={16} className="text-muted-foreground" />}
              onClick={() => setFilter(f => (f === 'selbstzahler' ? 'all' : 'selbstzahler'))}
              active={filter === 'selbstzahler'}
            />
            <StatStripItem
              title={tx('Freie Termine (7 Tage)')}
              value={freie.length}
              icon={<IconCalendarEvent size={16} className="text-muted-foreground" />}
              tone={freie.length === 0 ? 'warning' : 'default'}
              onClick={openFlowCreate}
            />
          </StatStrip>
        }
        primary={
          <ResourceTimeline
            axis="time"
            events={events}
            groups={groups}
            referenceDate={cursor}
            onCursorChange={setCursor}
            locale={dateFnsLocale()}
            dayStartHour={7}
            dayEndHour={20}
            onEventClick={ev => openBuchung(ev.id.split(':')[1] ?? '')}
            onEmptyClick={crud.terminangebote.canWrite ? (date, group) => {
              crud.terminangebote.openCreate({
                therapeutin: group,
                termin_beginn: format(date, "yyyy-MM-dd'T'HH:mm"),
                status: 'frei',
              });
            } : undefined}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Zu bestätigen')}
              icon={<IconClockQuestion size={16} />}
              items={angefragt.map(b => {
                const start = terminStart(b);
                const goYes = flowActionFor('buchungen', 'buchungsstatus', b.record_id, 'bestaetigt');
                const goNo = flowActionFor('buchungen', 'buchungsstatus', b.record_id, 'abgesagt');
                return {
                  id: b.record_id,
                  title: patient(b),
                  secondLine: (
                    <>
                      <span className="font-medium text-amber-600">{tx('Angefragt')}</span>
                      <span className="text-muted-foreground"> · {start ? dayLabel(format(start, "yyyy-MM-dd'T'HH:mm")) : '—'} · {b.terminName}</span>
                      {isSelbstzahler(b) && <span className="font-medium text-primary"> · {tx('Selbstzahler')}</span>}
                      {goNo && (
                        <span
                          role="button"
                          tabIndex={0}
                          className="ml-2 font-medium text-destructive underline"
                          onClick={e => { e.stopPropagation(); goNo(); }}
                          onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); goNo(); } }}
                        >
                          {tx('Absagen')}
                        </span>
                      )}
                    </>
                  ),
                  action: goYes ? { label: <><IconCheck size={14} className="inline" /> {tx('Bestätigen')}</>, onClick: goYes } : undefined,
                };
              })}
              onItemClick={openBuchung}
              empty={{
                text: freie.length > 0
                  ? tx`Keine offenen Anfragen — nächster freier Termin: ${dayLabel(freie[0].fields.termin_beginn!)}`
                  : tx('Keine offenen Anfragen.'),
              }}
            />
            <WorkList
              title={tx('Freie Termine nächste Woche')}
              icon={<IconCalendarEvent size={16} />}
              items={freie.map(t => ({
                id: t.record_id,
                title: dayLabel(t.fields.termin_beginn!),
                secondLine: (
                  <span className="text-muted-foreground">
                    {t.fields.therapeutin?.label} · {t.fields.behandlungsart?.label} · {t.fields.dauer?.label}
                  </span>
                ),
              }))}
              onItemClick={id => {
                const r = terminangebote.find(t => t.record_id === id);
                if (r) crud.terminangebote.openDetail(r);
              }}
              max={6}
              empty={{
                text: tx('Keine freien Termine in den nächsten 7 Tagen.'),
                action: { label: tx('Freie Termine anlegen'), onClick: openFlowCreate },
              }}
            />
          </>
        }
      />
      {nextAngefragt ? null : null}
      {crud.surfaces}
    </div>
  );
}
