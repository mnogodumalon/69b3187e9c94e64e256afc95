import { useState, useEffect, useMemo, useCallback } from 'react';
import type { KursVerwaltung, TeilnehmerAnmeldung, KursleiterVerwaltung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kursVerwaltung, setKursVerwaltung] = useState<KursVerwaltung[]>([]);
  const [teilnehmerAnmeldung, setTeilnehmerAnmeldung] = useState<TeilnehmerAnmeldung[]>([]);
  const [kursleiterVerwaltung, setKursleiterVerwaltung] = useState<KursleiterVerwaltung[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kursVerwaltungData, teilnehmerAnmeldungData, kursleiterVerwaltungData] = await Promise.all([
        LivingAppsService.getKursVerwaltung(),
        LivingAppsService.getTeilnehmerAnmeldung(),
        LivingAppsService.getKursleiterVerwaltung(),
      ]);
      setKursVerwaltung(kursVerwaltungData);
      setTeilnehmerAnmeldung(teilnehmerAnmeldungData);
      setKursleiterVerwaltung(kursleiterVerwaltungData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [kursVerwaltungData, teilnehmerAnmeldungData, kursleiterVerwaltungData] = await Promise.all([
          LivingAppsService.getKursVerwaltung(),
          LivingAppsService.getTeilnehmerAnmeldung(),
          LivingAppsService.getKursleiterVerwaltung(),
        ]);
        setKursVerwaltung(kursVerwaltungData);
        setTeilnehmerAnmeldung(teilnehmerAnmeldungData);
        setKursleiterVerwaltung(kursleiterVerwaltungData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const kursVerwaltungMap = useMemo(() => {
    const m = new Map<string, KursVerwaltung>();
    kursVerwaltung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kursVerwaltung]);

  const kursleiterVerwaltungMap = useMemo(() => {
    const m = new Map<string, KursleiterVerwaltung>();
    kursleiterVerwaltung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kursleiterVerwaltung]);

  return { kursVerwaltung, setKursVerwaltung, teilnehmerAnmeldung, setTeilnehmerAnmeldung, kursleiterVerwaltung, setKursleiterVerwaltung, loading, error, fetchAll, kursVerwaltungMap, kursleiterVerwaltungMap };
}