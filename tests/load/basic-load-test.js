
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 10,
  duration: '60s',
};

const BASE_URL = 'http://localhost:5000/api/v1';

export default function () {
  const endpoints = [
    '/health',
    '/articles',
    '/resources',
    '/videos',
    '/updates',
    '/questions',
  ];

  const endpoint = endpoints[Math.floor(Math.random() * endpoints.length)];
  const response = http.get(`${BASE_URL}${endpoint}`);

  if (response.status !== 200) {
    console.log(`Failed: ${endpoint} | Status: ${response.status} | Body: ${response.body}`);
  }

  check(response, {
    'status is 200': (r) => r.status === 200,
  });

  sleep(2);
}
