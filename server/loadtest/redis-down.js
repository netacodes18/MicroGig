// Circuit-breaker test: 50 users hit the cached URL for 60s while Redis is
// stopped/started externally (see run steps). Requests must keep succeeding.
import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';

const BASE = __ENV.BASE_URL || 'http://localhost:5000';
const hits = new Counter('cache_hit');
const misses = new Counter('cache_miss');

export const options = {
  scenarios: {
    steady: { executor: 'constant-vus', vus: 50, duration: '60s' },
  },
};

export default function () {
  const res = http.get(`${BASE}/api/jobs?limit=12&page=1`);
  check(res, { 'status 200': (r) => r.status === 200 });
  if (res.headers['X-Cache'] === 'HIT') hits.add(1); else misses.add(1);
}
