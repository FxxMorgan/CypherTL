import useSWR from "swr";
import { api } from "./api.js";

function fetcher(url) {
  return api.get(url);
}

function createSWR(key, options = {}) {
  const {
    revalidateOnFocus = false,
    revalidateIfStale = false,
    dedupInterval = 10000,
    focusThrottleInterval = 60000,
    loadingTimeout = 4000,
    errorRetryInterval = 5000,
    errorRetryCount = 3,
    ...swrOptions
  } = options;

  return useSWR(key, fetcher, {
    revalidateOnFocus,
    revalidateIfStale,
    dedupInterval,
    focusThrottleInterval,
    loadingTimeout,
    errorRetryInterval,
    errorRetryCount,
    ...swrOptions,
  });
}

export { createSWR as useAPI };
export { fetcher };

export function useHealth() {
  return createSWR("/admin/health");
}