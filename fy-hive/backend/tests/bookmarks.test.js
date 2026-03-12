const request = require('supertest');
const app = require('../server');

describe('Bookmarks API (unauthenticated)', () => {
  test('GET folders without token returns 401', async () => {
    const res = await request(app).get('/api/bookmarks/folders');
    expect(res.statusCode).toBe(401);
  });
});
