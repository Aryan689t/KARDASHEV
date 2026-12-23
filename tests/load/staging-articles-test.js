import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 2,
  duration: '50s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<3000'],
  },
};

const BASE_URL = (
  __ENV.BASE_URL || 'https://kardashev-staging-api-v2.onrender.com/api/v1'
).replace(/\/+$/, '');

if (BASE_URL.toLowerCase().includes('kardashev.onrender.com')) {
  const message =
    'SAFETY ABORT: BASE_URL points to production (kardashev.onrender.com). This k6 script is restricted to staging/local targets only.';
  console.error(message);
  throw new Error(message);
}

function parseJsonSafe(body) {
  if (!body || typeof body !== 'string') {
    return null;
  }
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

export default function () {
  const response = http.get(`${BASE_URL}/articles`, {
    headers: { Accept: 'application/json' },
  });

  const parsed = parseJsonSafe(response.body);

  if (response.status !== 200) {
    console.log(
      `Failed: GET /articles | Status: ${response.status} | Body: ${String(response.body).slice(0, 300)}`
    );
  }

  check(response, {
    'status is 200': (r) => r.status === 200,
    'valid JSON response': () => parsed !== null,
    'response has success: true': () => parsed !== null && parsed.success === true,
  });

  sleep(2);
}
