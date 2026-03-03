import { useCallback, useRef, useEffect } from 'react';
import { ENDPOINTS, OUTBOUND_TRAVEL_MS, RETURN_TRAVEL_MS } from './config';
import { receiveRequest } from './mockClient';

/**
 * Hook that runs an interval: sender only emits a request (outbound). When the request
 * "arrives" at the receiver (after outbound travel), the receiver determines outcome
 * and we update the request with success and return timing.
 */
export function useRequestGenerator(setRequests, isRunning, intervalMs = 1500) {

  /* Indexes which don't re-render when the value changes */
  const requestCountRef = useRef(0);
  const intervalRef = useRef(null);

  /**
   * Decides whether or not to send a request to an endpoint based on popularity.
   * @returns {void}
   */
  const tick = useCallback(() => {
    const endpoints = ENDPOINTS;

    /* If there are no endpoints, don't send any requests */
    if (endpoints.length === 0) return;

    /* Loop through endpoints and decide whether or not to send a request based on popularity. If so, send it. */
    endpoints.forEach((endpoint) => {
      const shouldSendRequest = Math.random() < endpoint.popularity;
      if (shouldSendRequest) {
        sendRequest(setRequests, requestCountRef.current, endpoint.id);
        requestCountRef.current++;
      }
    });
  }, [
    setRequests,  // Recreate if setRequests function changes
  ]);

  /**
   * Starts the request generator. If already running, does nothing.
   * Fires an immediate tick, then repeats on teh configured interval.
   * @returns {void}
   */
  const start = useCallback(() => {
    if (intervalRef.current) return;
    tick();
    intervalRef.current = setInterval(tick, intervalMs);
  }, [
    tick,       // Recreate if tick function changes
    intervalMs  // Recreate if interval changes
  ]);

  useEffect(() => {
    /* If the request generator is not running, stop the interval */
    if (!isRunning) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }
    /* If the request generator is running, start the interval */
    tick();
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(tick, intervalMs);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isRunning, intervalMs, tick]);

  return { start, stop };
}

/**
 * Sender: add an outbound request to a target endpoint.
 * When it "arrives" (after OUTBOUND_TRAVEL_MS), the receiver will process it and return the result.
 */
function sendRequest(setRequests, id, targetEndpointId, pathOffset) {
  const now = Date.now();
  setRequests((prev) => [
    ...prev,
    {
      id,
      targetEndpointId,
      phase: 'outbound',
      startTime: now,
      returnStartTime: null,
      outboundDurationMs: OUTBOUND_TRAVEL_MS,
      returnDurationMs: RETURN_TRAVEL_MS,
      success: null,
      pathOffset,
    },
  ]);

  setTimeout(() => {
    const { success, serviceTimeMs } = receiveRequest(targetEndpointId);
    const returnStartTime = Date.now() + serviceTimeMs;
    setRequests((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, success, returnStartTime, returnDurationMs: RETURN_TRAVEL_MS } : r
      )
    );
  }, OUTBOUND_TRAVEL_MS);
}
