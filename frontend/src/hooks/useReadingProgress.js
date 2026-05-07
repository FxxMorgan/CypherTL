import { useRef, useCallback, useEffect } from "react";
import { api } from "../utils/api";

/**
 * Syncs reading progress to the backend every `intervalMs` milliseconds.
 * Also handles auto-marking as read at 100% and preloading next chapter at 60%.
 */
export function useReadingProgress({ chapterId, seriesId, nextChapterId, intervalMs = 4000 }) {
  const lastSentRef = useRef(-1);
  const timerRef = useRef(null);
  const progressRef = useRef(0);
  const pageRef = useRef(null);
  const scrollRef = useRef(null);
  const prefetchedRef = useRef(null);

  const token = typeof localStorage !== "undefined" ? localStorage.getItem("cypher_user_token") : null;

  const syncProgress = useCallback(() => {
    if (!token || !chapterId) return;
    const pct = progressRef.current;
    if (pct === lastSentRef.current) return;
    lastSentRef.current = pct;

    const payload = { progress: pct };
    if (pageRef.current != null) payload.current_page = pageRef.current;
    if (scrollRef.current != null) payload.scroll_position = scrollRef.current;

    api.put(`/chapters/${chapterId}/progress`, payload).catch(() => {});
  }, [chapterId, token]);

  // Start interval timer
  useEffect(() => {
    if (!token || !chapterId) return;
    timerRef.current = setInterval(syncProgress, intervalMs);
    return () => {
      clearInterval(timerRef.current);
      // Flush on unmount
      syncProgress();
    };
  }, [syncProgress, intervalMs, token, chapterId]);

  // Update stored values (called by the reader on scroll/page change)
  const updateProgress = useCallback((pct, currentPage = null, scrollPos = null) => {
    progressRef.current = pct;
    if (currentPage != null) pageRef.current = currentPage;
    if (scrollPos != null) scrollRef.current = scrollPos;

    // Prefetch next chapter at 60%
    if (pct >= 60 && nextChapterId && prefetchedRef.current !== nextChapterId) {
      prefetchedRef.current = nextChapterId;
      api.get(`/chapters/by-series/${seriesId}/${nextChapterId}`).catch(() => {});
    }
  }, [nextChapterId, seriesId]);

  return { updateProgress };
}
