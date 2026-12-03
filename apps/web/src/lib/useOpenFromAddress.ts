import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Opens a page's form when the address asks for it with `?new=<what>` (as the command palette
 * does), then removes the request from the address so Back and reloads do not open it again.
 */
export function useOpenFromAddress(what: string, open: () => void, ready = true) {
  const [params, setParams] = useSearchParams();
  const done = useRef(false);
  const requested = params.get('new') === what;
  useEffect(() => {
    if (!requested || !ready || done.current) return;
    done.current = true;
    open();
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('new');
        return next;
      },
      { replace: true },
    );
  }, [requested, ready, open, setParams]);
}
