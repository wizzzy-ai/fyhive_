const request = require('supertest');
const app = require('../server');

describe('Posts API (unauthenticated)', () => {
  test('react endpoint without token returns 401', async () => {
    const res = await request(app).post('/api/posts/12345/react').send({ reaction: '❤️' });
    expect(res.statusCode).toBe(401);
  });

  test('comments add without token returns 401', async () => {
    const res = await request(app).post('/api/posts/12345/comments').send({ text: 'hi' });
    expect(res.statusCode).toBe(401);
  });
});
