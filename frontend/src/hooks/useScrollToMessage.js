import { useEffect, useRef } from 'react';

// The save button sits at the bottom of a long form and its error message at the top.
export default function useScrollToMessage(message) {
  const ref = useRef(null);
  useEffect(() => { if (message) ref.current?.scrollIntoView({ block: 'center' }); }, [message]);
  return ref;
}
