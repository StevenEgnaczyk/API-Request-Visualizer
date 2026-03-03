/**
 * Receiver (service) simulation: outcome is determined when a request *arrives* at the receiver.
 * In-flight is incremented on arrival and decremented when the response is "sent" (after service time).
 */

import { getServiceConfig } from './config';

const QUEUE_PENALTY_MS = 80;

const inFlightByService = Object.create(null);

function getInFlight(serviceId) {
  return inFlightByService[serviceId] ?? 0;
}

/**
 * Called when a request arrives at the receiver. The receiver decides service time and success.
 * Increments in-flight, computes latency + queue penalty and success, schedules decrement when
 * the response is sent (after serviceTimeMs), returns { success, serviceTimeMs }.
 */
export function receiveRequest(serviceId) {
  const config = getServiceConfig(serviceId);
  if (!config) {
    return { success: false, serviceTimeMs: 0 };
  }

  inFlightByService[serviceId] = getInFlight(serviceId) + 1;
  const inFlight = getInFlight(serviceId);

  const [minMs, maxMs] = Array.isArray(config.latency) ? config.latency : [config.latency, config.latency];
  const failureRate = config.failureRate ?? 0;
  const maxQueueLength = config.maxQueueLength ?? Infinity;

  let serviceTimeMs = minMs + Math.random() * (maxMs - minMs);
  if (maxQueueLength !== Infinity) {
    const overCapacity = Math.max(0, inFlight - maxQueueLength);
    serviceTimeMs += overCapacity * QUEUE_PENALTY_MS;
  }

  const success = Math.random() >= failureRate;
  const displayServiceMs = success ? serviceTimeMs : Math.min(serviceTimeMs, 4000);

  setTimeout(() => {
    if (inFlightByService[serviceId] != null && inFlightByService[serviceId] > 0) {
      inFlightByService[serviceId]--;
    }
  }, displayServiceMs);

  return { success, serviceTimeMs: displayServiceMs };
}

/**
 * Called when Reset cancels a request that was at the receiver (e.g. before it completed).
 * Decrements in-flight so the receiver's queue count stays correct.
 */
export function cancelRequestAtReceiver(serviceId) {
  if (inFlightByService[serviceId] != null && inFlightByService[serviceId] > 0) {
    inFlightByService[serviceId]--;
  }
}
