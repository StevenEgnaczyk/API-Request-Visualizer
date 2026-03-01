# API Request Visualizer

React + Vite app that visualizes API requests flowing between a requester and mock endpoints (ant-colony style). Request dots move out to endpoints (border color = target), then return with green (success) or red (failure). All mock logic (latency, failure rate, queue) runs client-side; no backend required.

## Run

From this folder: `npm run dev` (port 5173).

## Controls

- **Start** — begins sending requests to the client-side mock at a fixed interval; dots flow out and back.
- **Stop** — stops sending new requests; in-flight dots finish their animation.
- **Speed** — slider controls how often new requests are sent (interval in ms).

Endpoints (partner-a, partner-b, partner-c) are configured in `src/viz/config.js` with latency, failure rate, and max queue length.
