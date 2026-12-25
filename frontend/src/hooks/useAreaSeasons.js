import { useCallback, useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { loadAllPages, OPTIONS_PAGE_SIZE } from '../utils/loadAllPages';
import { useLedgerRequestScope } from './useLedgerRequestScope';

const NO_SEASONS = [];

/** Every season of an area that a record can be linked to: { status, seasons, reload }. */
export function useAreaSeasons(areaId, enabled = true) {
  const target = enabled && areaId ? String(areaId) : '';
  const scope = useLedgerRequestScope('season-options:' + target);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ key: '' });
  const key = scope.key + '|' + attempt;

  useEffect(() => {
    if (!target) return;
    const request = scope.begin('seasons');
    const getPage = async page => (await apiClient.get(`/cultivation-areas/${target}/seasons`, {
      params: { page, limit: OPTIONS_PAGE_SIZE },
    })).data?.data;
    const fetchAreaSeasons = async () => {
      try {
        const seasons = await loadAllPages(getPage, () => scope.current(request));
        if (seasons && scope.current(request)) setResult({ key, status: 'ready', seasons });
      } catch {
        if (scope.current(request)) setResult({ key, status: 'error', seasons: NO_SEASONS });
      }
    };
    void fetchAreaSeasons();
  }, [target, scope, key]);

  const reload = useCallback(() => setAttempt(value => value + 1), []);
  if (!target) return { status: 'idle', seasons: NO_SEASONS, reload };
  // A result that belongs to another area, session or attempt is never shown.
  if (result.key !== key) return { status: 'loading', seasons: NO_SEASONS, reload };
  return { status: result.status, seasons: result.seasons, reload };
}
