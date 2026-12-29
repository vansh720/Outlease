import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

/*
 * GETs `url` and keeps the result. Pass null to wait. `reload` refreshes in the background:
 * the old data stays on screen until the new data arrives.
 */
export const useFetch = (url) => {
  const [result, setResult] = useState({ url: null, data: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const load = async () => {
      try {
        const { data } = await api.get(url, { signal: controller.signal });
        setResult({ url, data, error: null });
      } catch (error) {
        if (axios.isCancel(error)) return;
        setResult((previous) => ({
          url,
          data: previous.url === url ? previous.data : null,
          error: error.message,
        }));
      }
    };
    load();
    return () => controller.abort();
  }, [url, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  const isCurrent = result.url === url;
  return {
    data: isCurrent ? result.data : null,
    error: isCurrent ? result.error : null,
    loading: Boolean(url) && !isCurrent,
    reload,
  };
};
