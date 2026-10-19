import { useLayoutEffect, useMemo, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { authStorage } from '../utils/authStorage';

// One scope per mounted view/resource/session; request channels have independent sequences.
export function useLedgerRequestScope(resource = '') {
 const { sessionRevision } = useAuth();
 const key = String(sessionRevision) + '|' + resource;
 const ref = useRef({ mounted: false, generation: 0, sequences: {}, busy: {}, timers: new Set(), key });
 useLayoutEffect(() => {
  const state = ref.current; state.key = key; state.mounted = true; state.generation++; state.sequences = {}; state.busy = {};
  return () => { state.mounted = false; state.generation++; state.busy = {}; for (const timer of state.timers) clearTimeout(timer); state.timers.clear(); };
 }, [key]);
 const api = useMemo(() => {
  const capture = () => ({ key: ref.current.key, generation: ref.current.generation, token: authStorage.getToken(), revision: authStorage.getRevision() });
  const current = ticket => !!ticket && ref.current.mounted && ticket.key === ref.current.key && ticket.generation === ref.current.generation && ticket.token === authStorage.getToken() && ticket.revision === authStorage.getRevision() && (!ticket.channel || ref.current.sequences[ticket.channel] === ticket.sequence);
  const begin = (channel, lock = false) => {
   const state = ref.current; if (lock && state.busy[channel]) return null;
   const ticket = { ...capture(), channel, sequence: (state.sequences[channel] || 0) + 1 };
   state.sequences[channel] = ticket.sequence; if (lock) state.busy[channel] = true; return ticket;
  };
  return { capture, current, begin, claim: channel => begin(channel, true), release: ticket => { if (current(ticket)) ref.current.busy[ticket.channel] = false; }, delay: (ticket, fn, ms) => { const timer = setTimeout(() => { ref.current.timers.delete(timer); if (current(ticket)) fn(); }, ms); ref.current.timers.add(timer); return timer; } };
 }, []);
 return useMemo(() => ({ ...api, key, sessionRevision }), [api, key, sessionRevision]);
}
