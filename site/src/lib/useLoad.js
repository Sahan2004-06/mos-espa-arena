// useLoad: run an async loader, track loading / error / data, and allow a reload.
import { useCallback, useEffect, useState } from "react";

export function useLoad(loader, deps = []) {
  const [state, setState] = useState({ loading: true, error: null, data: null });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(loader, deps);

  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      setState({ loading: false, error: null, data: await run() });
    } catch (error) {
      setState({ loading: false, error, data: null });
    }
  }, [run]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...state, reload };
}
