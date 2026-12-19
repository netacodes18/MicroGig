// k6 load test for GET /api/jobs: Redis-cached vs uncached (MongoDB).
// Run: k6 run server/loadtest/loadtest.js   (BASE_URL env overrides target)
import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:5000';

const phase = (startTime, exec) => ({
  executor: 'ramping-vus',
  startTime,
  exec,
  startVUs: 0,
  stages: [
    { duration: '20s', target: 50 }, // ramp-up
    { duration: '60s', target: 50 }, // hold
  ],
  gracefulRampDown: '5s',
});

export const options = {
  scenarios: {
    cached: phase('0s', 'cached'),
    uncached: phase('90s', 'uncached'), // starts after cached finishes
  },
  thresholds: {
    'http_req_duration{scenario:cached}': ['p(95)<1000'],
    'http_req_duration{scenario:uncached}': ['p(95)<2000'],
    'http_req_failed': ['rate<0.01'],
  },
};

function hit(url) {
  const res = http.get(url);
  check(res, {
    'status 200': (r) => r.status === 200,
    'has jobs': (r) => r.body && r.body.length > 2,
  });
}

// Same URL every time -> Redis serves it after the first request.
export function cached() {
  hit(`${BASE}/api/jobs?limit=12&page=1`);
}

// Unique URL every time -> cache miss, so MongoDB does the work.
// (the extra param is ignored by getJobs but changes the cache key)
export function uncached() {
  hit(`${BASE}/api/jobs?limit=12&page=1&nocache=${__VU}-${__ITER}-${Date.now()}`);
}
