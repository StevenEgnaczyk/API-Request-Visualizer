import { useCallback, useRef, useEffect } from 'react';
import { ENDPOINTS, DEFAULT_PATH, OUTBOUND_TRAVEL_MS, RETURN_TRAVEL_MS } from './config';
import { callMockService } from './mockClient';

let nextId = 0;

/**
 * Hook that runs an interval: picks an endpoint, calls the client-side mock service.
 * A request is only added to the viz once the mock resolves, so we know
 * service time and success/failure. The visualization then plays back
 * outbound + return with those known durations for a smooth animation.
 */
export function useRequestGenerator(requests, setRequests, isRunning, intervalMs = 1500) {
  const endpointIndex = useRef(0);
  const intervalRef = useRef(null);

  const tick = useCallback(() => {
    const endpoints = ENDPOINTS;
    if (endpoints.length === 0) return;
    const index = endpointIndex.current % endpoints.length;
    endpointIndex.current += 1;
    const endpoint = endpoints[index];
    const id = `req-${nextId++}`;
    const pathOffset = (Math.random() - 0.5) * 2;

    callMockService(endpoint.id, DEFAULT_PATH).then((result) => {
      addVisualizationRequest(setRequests, id, endpoint.id, pathOffset, result.serviceTimeMs, result.success);
    });
  }, [setRequests]);

  const start = useCallback(() => {
    if (intervalRef.current) return;
    tick();
    intervalRef.current = setInterval(tick, intervalMs);
  }, [tick, intervalMs]);

  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }
    if (!intervalRef.current) return;
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(tick, intervalMs);
  }, [isRunning, intervalMs, tick]);

  return { start, stop };
}

/**
 * Add a single request to the viz only after we know the outcome.
 * Travel time (outbound and return) is fixed so the animation is watchable.
 * The only variable is service time: how long the request was "at" the server (from mock).
 */
function addVisualizationRequest(setRequests, id, targetEndpointId, pathOffset, serviceTimeMs, success) {
  const now = Date.now();
  const outboundDurationMs = OUTBOUND_TRAVEL_MS;
  const displayServiceMs = success
    ? serviceTimeMs
    : Math.min(serviceTimeMs, 4000); // cap failed so animation doesn't hang
  const returnStartTime = now + outboundDurationMs + displayServiceMs;
  const returnDurationMs = RETURN_TRAVEL_MS;

  setRequests((prev) => [
    ...prev,
    {
      id,
      targetEndpointId,
      phase: 'outbound',
      startTime: now,
      returnStartTime,
      outboundDurationMs,
      returnDurationMs,
      success,
      pathOffset,
    },
  ]);
}
