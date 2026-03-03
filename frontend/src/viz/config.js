/**
 * Single source of config for mock services and viz.
 * Each endpoint has:
 * id
 * label
 * color (viz)
 * latency (mock behavior)
 * failureRate (mock behavior)
 * maxQueueLength (mock behavior)
 * popularity (percent chance of being selected each tick)
 */
export const ENDPOINTS = [
  { id: 'partner-a', label: 'partner-a', color: '#6ee7b7', latency: [100, 200], failureRate: 0, maxQueueLength: 5, popularity: 0.50 },
  { id: 'partner-b', label: 'partner-b', color: '#93c5fd', latency: [200, 400], failureRate: 0.1, maxQueueLength: 5, popularity: 0.30 },
  { id: 'partner-c', label: 'partner-c', color: '#f9a8d4', latency: [500, 1000], failureRate: 0.05, maxQueueLength: 5, popularity: 0.20 },
];

/** Path to call per endpoint (used by mock client). */
export const DEFAULT_PATH = '/health';

/** Fixed travel time (ms) for the dot to go from requester to receiver. */
export const OUTBOUND_TRAVEL_MS = 1000;

/** Fixed travel time (ms) for the dot to return from receiver to requester. */
export const RETURN_TRAVEL_MS = 1000;

/** Service config by id for mock client lookup. */
const serviceById = Object.fromEntries(ENDPOINTS.map((e) => [e.id, e]));

export function getServiceConfig(serviceId) {
  return serviceById[serviceId] ?? null;
}

/** Return { [serviceId]: maxQueueLength } for Canvas queue display. */
export function getMaxQueueLengthByEndpoint() {
  return Object.fromEntries(
    ENDPOINTS.map((e) => [e.id, e.maxQueueLength != null ? e.maxQueueLength : null])
  );
}
