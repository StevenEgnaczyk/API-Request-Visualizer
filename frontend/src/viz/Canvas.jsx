import { useRef, useEffect } from 'react';
import { ENDPOINTS } from './config';
import { lerpWithVariance } from './geometry';

const NODE_RADIUS = 50;
const REQUEST_DOT_RADIUS = 10;
const MARGIN = 48;

/** Vertical offset: outbound lane slightly higher, return lane slightly lower (px). */
const LANE_OFFSET_Y = 12;

/** Max radius of the queue ball inside each receiver (at capacity). */
const MAX_QUEUE_BALL_RADIUS = 50;

function getNodePositions(width, height) {
  const leftX = MARGIN + NODE_RADIUS;
  const rightX = width - MARGIN - NODE_RADIUS;
  const cy = height / 2;

  const requester = { x: leftX, y: cy };
  const n = ENDPOINTS.length;
  const bandHeight = (height - 2 * MARGIN) / n;
  const endpoints = ENDPOINTS.map((_, i) => {
    const y = MARGIN + bandHeight * (i + 0.5);
    return { x: rightX, y };
  });

  return { requester, endpoints };
}

export function Canvas({ requests, setRequests, maxQueueLengthByEndpoint = {} }) {
  const canvasRef = useRef(null);
  const requestIdsToRemove = useRef(new Set());
  const staticLayerRef = useRef(null);

  function drawStaticLayer(ctx, width, height) {
    const { requester, endpoints } = getNodePositions(width, height);
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#374151';
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(requester.x, requester.y, NODE_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ENDPOINTS.forEach((ep, i) => {
      const pos = endpoints[i];
      ctx.fillStyle = '#1f2937';
      ctx.strokeStyle = ep.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, NODE_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let rafId;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      const now = Date.now();

      if (
        !staticLayerRef.current ||
        staticLayerRef.current.width !== width ||
        staticLayerRef.current.height !== height
      ) {
        staticLayerRef.current = document.createElement('canvas');
        staticLayerRef.current.width = width;
        staticLayerRef.current.height = height;
        const sCtx = staticLayerRef.current.getContext('2d');
        drawStaticLayer(sCtx, width, height);
      }

      ctx.drawImage(staticLayerRef.current, 0, 0);

      const { requester, endpoints } = getNodePositions(width, height);
      const endpointById = Object.fromEntries(
        ENDPOINTS.map((e, i) => [e.id, { ...e, x: endpoints[i].x, y: endpoints[i].y }])
      );

      // Queue count: requests currently "at" the receiver (outbound done, return not yet started).
      // In the new model return starts exactly when outbound ends, so this is 0 unless we add backend-driven queue later.
      const queueCountByEndpoint = {};
      ENDPOINTS.forEach((ep) => {
        queueCountByEndpoint[ep.id] = requests.filter((r) => {
          if (r.targetEndpointId !== ep.id) return false;
          const outboundDur = r.outboundDurationMs ?? 300;
          return r.phase === 'outbound' && (now - r.startTime) >= outboundDur && now < (r.returnStartTime ?? Infinity);
        }).length;
      });

      ENDPOINTS.forEach((ep, i) => {
        const pos = endpoints[i];
        const queueCount = queueCountByEndpoint[ep.id] ?? 0;
        const maxQueueLength = maxQueueLengthByEndpoint[ep.id] ?? null;
        const effectiveMax = maxQueueLength != null && maxQueueLength > 0 ? maxQueueLength : Infinity;
        const atOrOverCapacity = effectiveMax !== Infinity && queueCount >= effectiveMax;
        const cappedCount = effectiveMax === Infinity ? queueCount : Math.min(queueCount, effectiveMax);
        const ballRadius =
          effectiveMax !== Infinity && effectiveMax > 0
            ? (cappedCount / effectiveMax) * MAX_QUEUE_BALL_RADIUS
            : queueCount > 0
              ? MAX_QUEUE_BALL_RADIUS
              : 0;

        if (ballRadius > 0) {
          ctx.fillStyle = atOrOverCapacity ? '#ef4444' : '#374151';
          ctx.strokeStyle = atOrOverCapacity ? '#b91c1c' : '#4b5563';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, ballRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      });

      // Draw request dots and mark completed returns for removal (before queue numbers so numbers stay on top)
      requestIdsToRemove.current.clear();
      requests.forEach((req) => {
        const target = endpointById[req.targetEndpointId];
        const epColor = target?.color ?? '#888';
        let progress;
        let fromX, fromY, toX, toY;
        let fill = '#e5e7eb';
        let stroke = epColor;

        const outboundDur = req.outboundDurationMs ?? 300;
        const returnDur = req.returnDurationMs ?? 300;
        const returnStart = req.returnStartTime ?? Infinity;
        const stillFlyingOutbound = now < returnStart;

        if (stillFlyingOutbound) {
          progress = Math.min(1, (now - req.startTime) / outboundDur);
          fromX = requester.x;
          fromY = requester.y;
          toX = target?.x ?? requester.x;
          toY = target?.y ?? requester.y;
        } else {
          progress = Math.min(1, (now - returnStart) / returnDur);
          fromX = target?.x ?? requester.x;
          fromY = target?.y ?? requester.y;
          toX = requester.x;
          toY = requester.y;
          if (req.success === true) fill = '#22c55e';
          else if (req.success === false) fill = '#ef4444';
          if (progress >= 1) requestIdsToRemove.current.add(req.id);
        }

        // When outbound progress > 1, dot is at receiver (being "serviced"); draw it there
        const atServerWaiting = stillFlyingOutbound && progress >= 1;
        if (atServerWaiting) progress = 1;

        if (!stillFlyingOutbound && progress < 0) {
          // Return not started yet (shouldn't happen)
        } else {
          const pathOffset = req.pathOffset ?? 0;
          const status = stillFlyingOutbound ? 'outbound' : 'return';
          const pos = lerpWithVariance(fromX, fromY, toX, toY, progress, pathOffset, status);
          ctx.fillStyle = fill;
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, REQUEST_DOT_RADIUS, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      });

      if (requestIdsToRemove.current.size > 0) {
        setRequests((prev) => prev.filter((r) => !requestIdsToRemove.current.has(r.id)));
      }

      // Draw queue numbers above receivers so they're always visible
      const QUEUE_LABEL_OFFSET = 14;
      ENDPOINTS.forEach((ep, i) => {
        const pos = endpoints[i];
        const queueCount = queueCountByEndpoint[ep.id] ?? 0;
        if (queueCount > 0) {
          ctx.fillStyle = '#e5e7eb';
          ctx.font = 'bold 14px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(queueCount), pos.x, pos.y - NODE_RADIUS - QUEUE_LABEL_OFFSET);
        }
      });

      rafId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, [requests, setRequests, maxQueueLengthByEndpoint]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onResize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = w;
      canvas.height = h;
    };

    onResize();
    const ro = new ResizeObserver(onResize);
    ro.observe(canvas.parentElement);
    return () => ro.disconnect();
  }, []);

  return <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />;
}
