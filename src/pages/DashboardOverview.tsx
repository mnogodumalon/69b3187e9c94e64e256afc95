import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichKursVerwaltung, enrichTeilnehmerAnmeldung } from '@/lib/enrich';
import type { EnrichedKursVerwaltung } from '@/types/enriched';
import type { KursleiterVerwaltung, KursVerwaltung, TeilnehmerAnmeldung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { Skeleton } from '@/components/ui/skeleton';
import { IconAlertCircle, IconPlus, IconPencil, IconTrash, IconUsers, IconBook, IconUser, IconMapPin, IconClock, IconChevronRight, IconX, IconSearch, IconBarbell } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { KursVerwaltungDialog } from '@/components/dialogs/KursVerwaltungDialog';
import { KursleiterVerwaltungDialog } from '@/components/dialogs/KursleiterVerwaltungDialog';
import { TeilnehmerAnmeldungDialog } from '@/components/dialogs/TeilnehmerAnmeldungDialog';
import { StatCard } from '@/components/StatCard';

export default function DashboardOverview() {
  const {
    kursleiterVerwaltung, kursVerwaltung, teilnehmerAnmeldung,
    kursleiterVerwaltungMap, kursVerwaltungMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedKursVerwaltung = enrichKursVerwaltung(kursVerwaltung, { kursleiterVerwaltungMap });
  const enrichedTeilnehmerAnmeldung = enrichTeilnehmerAnmeldung(teilnehmerAnmeldung, { kursVerwaltungMap });

  // State — all hooks BEFORE early returns
  const [selectedKurs, setSelectedKurs] = useState<EnrichedKursVerwaltung | null>(null);
  const [kursDialog, setKursDialog] = useState<{ open: boolean; record?: EnrichedKursVerwaltung }>({ open: false });
  const [kursleiterDialog, setKursleiterDialog] = useState<{ open: boolean; record?: KursleiterVerwaltung }>({ open: false });
  const [tnDialog, setTnDialog] = useState<{ open: boolean; record?: TeilnehmerAnmeldung; defaultKursId?: string }>({ open: false });
  const [deleteKurs, setDeleteKurs] = useState<EnrichedKursVerwaltung | null>(null);
  const [deleteTn, setDeleteTn] = useState<TeilnehmerAnmeldung | null>(null);
  const [search, setSearch] = useState('');
  const [filterTyp, setFilterTyp] = useState<string>('alle');

  const kursTypen = useMemo(() => {
    const typen = new Set<string>();
    kursVerwaltung.forEach(k => { if (k.fields.kurstyp?.label) typen.add(k.fields.kurstyp.label); });
    return Array.from(typen).sort();
  }, [kursVerwaltung]);

  const filteredKurse = useMemo(() => {
    return enrichedKursVerwaltung.filter(k => {
      const matchSearch = !search ||
        (k.fields.kursname ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (k.fields.stadt ?? '').toLowerCase().includes(search.toLowerCase()) ||
        k.kursleiterName.toLowerCase().includes(search.toLowerCase());
      const matchTyp = filterTyp === 'alle' || k.fields.kurstyp?.label === filterTyp;
      return matchSearch && matchTyp;
    });
  }, [enrichedKursVerwaltung, search, filterTyp]);

  const selectedKursTeilnehmer = useMemo(() => {
    if (!selectedKurs) return [];
    return enrichedTeilnehmerAnmeldung.filter(tn => {
      const id = extractRecordId(tn.fields.kurs);
      return id === selectedKurs.record_id;
    });
  }, [selectedKurs, enrichedTeilnehmerAnmeldung]);

  // Computed stats
  const totalKurse = kursVerwaltung.length;
  const totalTeilnehmer = teilnehmerAnmeldung.length;
  const totalKursleiter = kursleiterVerwaltung.length;

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const schwierigkeitColor: Record<string, string> = {
    anfaenger: 'bg-green-100 text-green-800',
    fortgeschrittene: 'bg-orange-100 text-orange-800',
    alle: 'bg-blue-100 text-blue-800',
  };

  async function handleKursSubmit(fields: KursVerwaltung['fields']) {
    if (kursDialog.record) {
      await LivingAppsService.updateKursVerwaltungEntry(kursDialog.record.record_id, fields);
    } else {
      await LivingAppsService.createKursVerwaltungEntry(fields);
    }
    fetchAll();
  }

  async function handleKursleiterSubmit(fields: KursleiterVerwaltung['fields']) {
    if (kursleiterDialog.record) {
      await LivingAppsService.updateKursleiterVerwaltungEntry(kursleiterDialog.record.record_id, fields);
    } else {
      await LivingAppsService.createKursleiterVerwaltungEntry(fields);
    }
    fetchAll();
  }

  async function handleTnSubmit(fields: TeilnehmerAnmeldung['fields']) {
    if (tnDialog.record) {
      await LivingAppsService.updateTeilnehmerAnmeldungEntry(tnDialog.record.record_id, fields);
    } else {
      await LivingAppsService.createTeilnehmerAnmeldungEntry(fields);
    }
    fetchAll();
  }

  async function handleDeleteKurs() {
    if (!deleteKurs) return;
    await LivingAppsService.deleteKursVerwaltungEntry(deleteKurs.record_id);
    if (selectedKurs?.record_id === deleteKurs.record_id) setSelectedKurs(null);
    setDeleteKurs(null);
    fetchAll();
  }

  async function handleDeleteTn() {
    if (!deleteTn) return;
    await LivingAppsService.deleteTeilnehmerAnmeldungEntry(deleteTn.record_id);
    setDeleteTn(null);
    fetchAll();
  }

  return (
    <div className="space-y-6">
      {/* Header KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard
          title="Kurse"
          value={String(totalKurse)}
          description="Insgesamt aktiv"
          icon={<IconBook size={18} stroke={1.5} className="text-muted-foreground" />}
        />
        <StatCard
          title="Teilnehmer"
          value={String(totalTeilnehmer)}
          description="Anmeldungen gesamt"
          icon={<IconUsers size={18} stroke={1.5} className="text-muted-foreground" />}
        />
        <div className="col-span-2 sm:col-span-1">
          <StatCard
            title="Kursleiter"
            value={String(totalKursleiter)}
            description="Im System"
            icon={<IconUser size={18} stroke={1.5} className="text-muted-foreground" />}
          />
        </div>
      </div>

      {/* Main workspace: Course list + detail panel */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 min-h-[600px]">
        {/* Left: Course list */}
        <div className="lg:col-span-2 flex flex-col gap-3">
          {/* Search + filter bar */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 min-w-0">
              <IconSearch size={14} stroke={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
              <Input
                className="pl-8 h-9 text-sm"
                placeholder="Kurs, Ort oder Leiter suchen…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <Button
              size="sm"
              className="shrink-0"
              onClick={() => setKursDialog({ open: true })}
            >
              <IconPlus size={14} stroke={1.5} className="shrink-0" />
              <span className="hidden sm:inline ml-1">Neuer Kurs</span>
            </Button>
          </div>

          {/* Type filter pills */}
          {kursTypen.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setFilterTyp('alle')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${filterTyp === 'alle' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent'}`}
              >
                Alle
              </button>
              {kursTypen.map(typ => (
                <button
                  key={typ}
                  onClick={() => setFilterTyp(filterTyp === typ ? 'alle' : typ)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${filterTyp === typ ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent'}`}
                >
                  {typ}
                </button>
              ))}
            </div>
          )}

          {/* Course cards */}
          <div className="flex flex-col gap-2 overflow-y-auto">
            {filteredKurse.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                <IconBarbell size={40} stroke={1.5} className="text-muted-foreground opacity-40" />
                <p className="text-sm text-muted-foreground">
                  {search || filterTyp !== 'alle' ? 'Keine Kurse gefunden.' : 'Noch keine Kurse. Erstelle den ersten!'}
                </p>
                {!search && filterTyp === 'alle' && (
                  <Button size="sm" variant="outline" onClick={() => setKursDialog({ open: true })}>
                    <IconPlus size={14} stroke={1.5} className="mr-1" /> Kurs erstellen
                  </Button>
                )}
              </div>
            ) : (
              filteredKurse.map(kurs => {
                const tnCount = enrichedTeilnehmerAnmeldung.filter(tn => extractRecordId(tn.fields.kurs) === kurs.record_id).length;
                const maxTn = kurs.fields.max_teilnehmer ?? 0;
                const fillPct = maxTn > 0 ? Math.min(100, Math.round((tnCount / maxTn) * 100)) : 0;
                const isSelected = selectedKurs?.record_id === kurs.record_id;

                return (
                  <div
                    key={kurs.record_id}
                    onClick={() => setSelectedKurs(isSelected ? null : kurs)}
                    className={`rounded-2xl border p-4 cursor-pointer transition-all group overflow-hidden ${
                      isSelected
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'border-border bg-card hover:border-primary/40 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-sm truncate">{kurs.fields.kursname ?? '—'}</h3>
                          {kurs.fields.schwierigkeitsgrad && (
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${schwierigkeitColor[kurs.fields.schwierigkeitsgrad.key] ?? 'bg-muted text-muted-foreground'}`}>
                              {kurs.fields.schwierigkeitsgrad.label}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
                          {kurs.fields.kurstyp && (
                            <span className="text-xs text-muted-foreground">{kurs.fields.kurstyp.label}</span>
                          )}
                          {kurs.kursleiterName && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground min-w-0">
                              <IconUser size={11} stroke={1.5} className="shrink-0" />
                              <span className="truncate">{kurs.kursleiterName}</span>
                            </span>
                          )}
                          {(kurs.fields.stadt || kurs.fields.raum) && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground min-w-0">
                              <IconMapPin size={11} stroke={1.5} className="shrink-0" />
                              <span className="truncate">{[kurs.fields.raum, kurs.fields.stadt].filter(Boolean).join(', ')}</span>
                            </span>
                          )}
                        </div>
                        {kurs.fields.startdatum && (
                          <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                            <IconClock size={11} stroke={1.5} className="shrink-0" />
                            {formatDate(kurs.fields.startdatum)}
                            {kurs.fields.enddatum && <> – {formatDate(kurs.fields.enddatum)}</>}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <div className="flex items-center gap-1">
                          <IconUsers size={12} stroke={1.5} className="text-muted-foreground" />
                          <span className="text-xs font-medium">{tnCount}{maxTn > 0 ? `/${maxTn}` : ''}</span>
                        </div>
                        {kurs.fields.preis != null && (
                          <span className="text-xs text-muted-foreground">{formatCurrency(kurs.fields.preis)}</span>
                        )}
                        <IconChevronRight size={14} stroke={1.5} className={`text-muted-foreground transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                      </div>
                    </div>
                    {/* Capacity bar */}
                    {maxTn > 0 && (
                      <div className="mt-3">
                        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${fillPct >= 90 ? 'bg-destructive' : fillPct >= 70 ? 'bg-orange-400' : 'bg-primary'}`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Detail panel */}
        <div className="lg:col-span-3">
          {!selectedKurs ? (
            <div className="h-full min-h-[300px] rounded-2xl border border-dashed border-border flex flex-col items-center justify-center gap-3 p-8 text-center">
              <IconBook size={48} stroke={1.5} className="text-muted-foreground opacity-30" />
              <div>
                <p className="font-medium text-foreground">Kurs auswählen</p>
                <p className="text-sm text-muted-foreground mt-1">Klicke auf einen Kurs links, um Details und Teilnehmer zu sehen.</p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              {/* Kurs header */}
              <div className="p-5 border-b border-border bg-primary/5">
                <div className="flex items-start justify-between gap-3 min-w-0">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-bold truncate">{selectedKurs.fields.kursname ?? '—'}</h2>
                      {selectedKurs.fields.kurstyp && (
                        <Badge variant="secondary" className="shrink-0 text-xs">{selectedKurs.fields.kurstyp.label}</Badge>
                      )}
                    </div>
                    {selectedKurs.fields.kursbeschreibung && (
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{selectedKurs.fields.kursbeschreibung}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={() => setKursDialog({ open: true, record: selectedKurs })}
                    >
                      <IconPencil size={14} stroke={1.5} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => setDeleteKurs(selectedKurs)}
                    >
                      <IconTrash size={14} stroke={1.5} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={() => setSelectedKurs(null)}
                    >
                      <IconX size={14} stroke={1.5} />
                    </Button>
                  </div>
                </div>

                {/* Course meta grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
                  {selectedKurs.kursleiterName && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Kursleiter</span>
                      <span className="text-sm font-medium truncate">{selectedKurs.kursleiterName}</span>
                    </div>
                  )}
                  {selectedKurs.fields.startdatum && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Startdatum</span>
                      <span className="text-sm font-medium">{formatDate(selectedKurs.fields.startdatum)}</span>
                    </div>
                  )}
                  {selectedKurs.fields.enddatum && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Enddatum</span>
                      <span className="text-sm font-medium">{formatDate(selectedKurs.fields.enddatum)}</span>
                    </div>
                  )}
                  {(selectedKurs.fields.strasse || selectedKurs.fields.stadt) && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Adresse</span>
                      <span className="text-sm font-medium truncate">
                        {[selectedKurs.fields.strasse, selectedKurs.fields.hausnummer, selectedKurs.fields.postleitzahl, selectedKurs.fields.stadt]
                          .filter(Boolean).join(' ')}
                      </span>
                    </div>
                  )}
                  {selectedKurs.fields.raum && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Raum</span>
                      <span className="text-sm font-medium truncate">{selectedKurs.fields.raum}</span>
                    </div>
                  )}
                  {selectedKurs.fields.preis != null && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Preis</span>
                      <span className="text-sm font-semibold">{formatCurrency(selectedKurs.fields.preis)}</span>
                    </div>
                  )}
                  {selectedKurs.fields.schwierigkeitsgrad && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Niveau</span>
                      <span className="text-sm font-medium">{selectedKurs.fields.schwierigkeitsgrad.label}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Teilnehmer section */}
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="font-semibold text-sm">Teilnehmer</h3>
                    <Badge variant="secondary" className="text-xs">
                      {selectedKursTeilnehmer.length}
                      {selectedKurs.fields.max_teilnehmer ? `/${selectedKurs.fields.max_teilnehmer}` : ''}
                    </Badge>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setTnDialog({
                      open: true,
                      defaultKursId: selectedKurs.record_id,
                    })}
                  >
                    <IconPlus size={13} stroke={1.5} className="mr-1 shrink-0" />
                    <span>Anmelden</span>
                  </Button>
                </div>

                {selectedKursTeilnehmer.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-2 text-center">
                    <IconUsers size={32} stroke={1.5} className="text-muted-foreground opacity-30" />
                    <p className="text-sm text-muted-foreground">Noch keine Teilnehmer angemeldet.</p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setTnDialog({ open: true, defaultKursId: selectedKurs.record_id })}
                    >
                      <IconPlus size={13} stroke={1.5} className="mr-1" /> Ersten Teilnehmer anmelden
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {selectedKursTeilnehmer.map(tn => (
                      <div
                        key={tn.record_id}
                        className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-border bg-background hover:bg-accent/30 transition-colors group overflow-hidden"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            <span className="text-xs font-semibold text-primary">
                              {(tn.fields.tn_vorname?.[0] ?? '') + (tn.fields.tn_nachname?.[0] ?? '')}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                              {[tn.fields.tn_vorname, tn.fields.tn_nachname].filter(Boolean).join(' ') || '—'}
                            </p>
                            {tn.fields.tn_email && (
                              <p className="text-xs text-muted-foreground truncate">{tn.fields.tn_email}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            onClick={() => setTnDialog({ open: true, record: tn })}
                          >
                            <IconPencil size={12} stroke={1.5} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => setDeleteTn(tn)}
                          >
                            <IconTrash size={12} stroke={1.5} />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Kursleiter section */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-base">Kursleiter</h2>
          <Button size="sm" variant="outline" onClick={() => setKursleiterDialog({ open: true })}>
            <IconPlus size={13} stroke={1.5} className="mr-1 shrink-0" />
            Kursleiter hinzufügen
          </Button>
        </div>
        {kursleiterVerwaltung.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border py-10 flex flex-col items-center gap-2 text-center">
            <IconUser size={32} stroke={1.5} className="text-muted-foreground opacity-30" />
            <p className="text-sm text-muted-foreground">Noch keine Kursleiter erfasst.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {kursleiterVerwaltung.map(kl => {
              const assignedCount = enrichedKursVerwaltung.filter(k => {
                const id = extractRecordId(k.fields.kursleiter);
                return id === kl.record_id;
              }).length;
              return (
                <div
                  key={kl.record_id}
                  className="rounded-2xl border border-border bg-card p-4 group overflow-hidden"
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-3 min-w-0">
                      {kl.fields.profilbild ? (
                        <img
                          src={kl.fields.profilbild}
                          alt=""
                          className="w-10 h-10 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <span className="text-sm font-semibold text-primary">
                            {(kl.fields.vorname?.[0] ?? '') + (kl.fields.nachname?.[0] ?? '')}
                          </span>
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">
                          {[kl.fields.vorname, kl.fields.nachname].filter(Boolean).join(' ') || '—'}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">{kl.fields.email ?? ''}</p>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={() => setKursleiterDialog({ open: true, record: kl })}
                      >
                        <IconPencil size={12} stroke={1.5} />
                      </Button>
                    </div>
                  </div>
                  {kl.fields.yoga_stile && kl.fields.yoga_stile.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {kl.fields.yoga_stile.slice(0, 3).map(s => (
                        <span key={s.key} className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{s.label}</span>
                      ))}
                      {kl.fields.yoga_stile.length > 3 && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">+{kl.fields.yoga_stile.length - 3}</span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
                    <IconBook size={12} stroke={1.5} className="text-muted-foreground shrink-0" />
                    <span className="text-xs text-muted-foreground">{assignedCount} {assignedCount === 1 ? 'Kurs' : 'Kurse'} zugewiesen</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Dialogs */}
      <KursVerwaltungDialog
        open={kursDialog.open}
        onClose={() => setKursDialog({ open: false })}
        onSubmit={handleKursSubmit}
        defaultValues={kursDialog.record?.fields}
        kursleiter_verwaltungList={kursleiterVerwaltung}
        enablePhotoScan={AI_PHOTO_SCAN['KursVerwaltung']}
      />

      <KursleiterVerwaltungDialog
        open={kursleiterDialog.open}
        onClose={() => setKursleiterDialog({ open: false })}
        onSubmit={handleKursleiterSubmit}
        defaultValues={kursleiterDialog.record?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['KursleiterVerwaltung']}
      />

      <TeilnehmerAnmeldungDialog
        open={tnDialog.open}
        onClose={() => setTnDialog({ open: false })}
        onSubmit={handleTnSubmit}
        defaultValues={tnDialog.record
          ? tnDialog.record.fields
          : tnDialog.defaultKursId
            ? { kurs: createRecordUrl(APP_IDS.KURS_VERWALTUNG, tnDialog.defaultKursId) }
            : undefined}
        kurs_verwaltungList={kursVerwaltung}
        enablePhotoScan={AI_PHOTO_SCAN['TeilnehmerAnmeldung']}
      />

      <ConfirmDialog
        open={!!deleteKurs}
        title="Kurs löschen"
        description={`„${deleteKurs?.fields.kursname ?? 'Kurs'}" wirklich löschen? Alle Teilnehmer-Anmeldungen bleiben erhalten.`}
        onConfirm={handleDeleteKurs}
        onClose={() => setDeleteKurs(null)}
      />

      <ConfirmDialog
        open={!!deleteTn}
        title="Teilnehmer entfernen"
        description={`Anmeldung von ${[deleteTn?.fields.tn_vorname, deleteTn?.fields.tn_nachname].filter(Boolean).join(' ') || 'diesem Teilnehmer'} wirklich löschen?`}
        onConfirm={handleDeleteTn}
        onClose={() => setDeleteTn(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} stroke={1.5} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
