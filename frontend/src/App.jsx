import { useState, useCallback } from 'react';
import { Canvas } from './viz/Canvas';
import { useRequestGenerator } from './viz/useRequestGenerator';
import { getMaxQueueLengthByEndpoint } from './viz/config';

export default function App() {
  const [requests, setRequests] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  const [requestIntervalMs, setRequestIntervalMs] = useState(500);
  const [maxQueueLengthByEndpoint] = useState(() => getMaxQueueLengthByEndpoint());
  const { start, stop } = useRequestGenerator(requests, setRequests, isRunning, requestIntervalMs);

  const handleStart = useCallback(() => {
    setIsRunning(true);
    start();
  }, [start]);

  const handleStop = useCallback(() => {
    stop();
    setIsRunning(false);
  }, [stop]);

  const handleReset = useCallback(() => {
    setRequests([]);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <header style={{ padding: '12px 16px', borderBottom: '1px solid #333', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600 }}>API Request Visualizer</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label style={{ fontSize: '0.875rem', color: '#9ca3af', whiteSpace: 'nowrap' }}>
            Speed:
          </label>
          <input
            type="range"
            min={1}
            max={2000}
            step={50}
            value={requestIntervalMs}
            onChange={(e) => setRequestIntervalMs(Number(e.target.value))}
            style={{ width: 100 }}
          />
          <span style={{ fontSize: '0.875rem', color: '#d1d5db', minWidth: 52 }}>
            {requestIntervalMs} ms
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={handleStart}
            disabled={isRunning}
            style={{
              padding: '6px 12px',
              background: '#22c55e',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: isRunning ? 'default' : 'pointer',
              opacity: isRunning ? 0.6 : 1,
            }}
          >
            Start
          </button>
          <button
            type="button"
            onClick={handleStop}
            disabled={!isRunning}
            style={{
              padding: '6px 12px',
              background: '#374151',
              color: '#e5e7eb',
              border: 'none',
              borderRadius: 6,
              cursor: !isRunning ? 'default' : 'pointer',
              opacity: !isRunning ? 0.6 : 1,
            }}
          >
            Stop
          </button>
          <button
            type="button"
            onClick={handleReset}
            style={{
              padding: '6px 12px',
              background: '#7f1d1d',
              color: '#fecaca',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
            }}
          >
            Reset
          </button>
        </div>
      </header>
      <main style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: 1, minHeight: 400 }}>
          <Canvas
            requests={requests}
            setRequests={setRequests}
            maxQueueLengthByEndpoint={maxQueueLengthByEndpoint}
          />
        </div>
      </main>
    </div>
  );
}
