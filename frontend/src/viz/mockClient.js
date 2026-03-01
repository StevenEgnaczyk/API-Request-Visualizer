/**
 * Client-side mock "request": simulates latency, failure rate, and queue penalty.
 * No fetch; returns a promise that resolves with { success, serviceTimeMs } after delay.
 */

import { getServiceConfig } from './config';

const QUEUE_PENALTY_MS = 80;

const inFlightByService = Object.create(null);

function getInFlight(serviceId) {
  return inFlightByService[serviceId] ?? 0;
}

/**
 * Simulate a request to a mock service. Resolves with { success, serviceTimeMs }.
 * @param {string} serviceId
 * @param {string} [_path] - optional, for future path-based responses
 * @returns {Promise<{ success: boolean, serviceTimeMs: number }>}
 */
export function callMockService(serviceId, _path) {
  const config = getServiceConfig(serviceId);
  if (!config) {
    return Promise.resolve({ success: false, serviceTimeMs: 0 });
  }

  inFlightByService[serviceId] = getInFlight(serviceId) + 1;
  const inFlight = getInFlight(serviceId);

  const [minMs, maxMs] = Array.isArray(config.latency) ? config.latency : [config.latency, config.latency];
  const failureRate = config.failureRate ?? 0;
  const maxQueueLength = config.maxQueueLength ?? Infinity;

  let delayMs = minMs + Math.random() * (maxMs - minMs);
  if (maxQueueLength !== Infinity) {
    const overCapacity = Math.max(0, inFlight - maxQueueLength);
    delayMs += overCapacity * QUEUE_PENALTY_MS;
  }

  const success = Math.random() >= failureRate;

  return new Promise((resolve) => {
    setTimeout(() => {
      if (inFlightByService[serviceId] != null && inFlightByService[serviceId] > 0) {
        inFlightByService[serviceId]--;
      }
      resolve({ success, serviceTimeMs: delayMs });
    }, delayMs);
  });
}
