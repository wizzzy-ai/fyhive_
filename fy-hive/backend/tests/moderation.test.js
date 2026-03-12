const request = require('supertest');
const app = require('../server');
const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const Report = require('../models/Report');
const jwt = require('jsonwebtoken');

describe('Moderation API', () => {
  let userToken, adminToken, user, admin;

  beforeEach(async () => {
    user = new User({ username: 'reporter', email: 'reporter@example.com', password: 'pw' });
    await user.save();
    admin = new User({ username: 'mod', email: 'mod@example.com', password: 'pw' });
    await admin.save();
    userToken = jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET || 'your-secret-key');
    adminToken = jwt.sign({ userId: admin._id.toString(), role: 'admin' }, process.env.JWT_SECRET || 'your-secret-key');
  });

  test('report a post, admin lists and resolves with delete', async () => {
    // create a post as reporter
    const createRes = await request(app).post('/api/posts').set('Authorization', `Bearer ${userToken}`).field('text', 'content to report');
    expect(createRes.statusCode).toBe(201);
    const post = createRes.body;

    // reporter files a report
    const reportRes = await request(app).post('/api/moderation/report').set('Authorization', `Bearer ${userToken}`).send({ postId: post._id, reason: 'spam', details: 'spammy content' });
    expect(reportRes.statusCode).toBe(201);
    const reportId = reportRes.body.reportId;

    // admin fetches reports
    const listRes = await request(app).get('/api/moderation/reports').set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.statusCode).toBe(200);
    expect(Array.isArray(listRes.body)).toBe(true);
    const found = listRes.body.find(r => r._id === reportId || r.id === reportId);
    expect(found).toBeDefined();

    // admin resolves report and deletes post
    const resolveRes = await request(app).post(`/api/moderation/reports/${reportId}/resolve`).set('Authorization', `Bearer ${adminToken}`).send({ action: 'delete_post' });
    expect(resolveRes.statusCode).toBe(200);

    const postAfter = await Post.findById(post._id);
    expect(postAfter).toBeNull();
  });

  test('admin can promote and unpromote a post', async () => {
    const createRes = await request(app).post('/api/posts').set('Authorization', `Bearer ${userToken}`).field('text', 'promote me');
    expect(createRes.statusCode).toBe(201);
    const post = createRes.body;

    const promoteRes = await request(app).post(`/api/posts/${post._id}/promote`).set('Authorization', `Bearer ${adminToken}`).send({ reason: 'featured' });
    expect(promoteRes.statusCode).toBe(200);

    const p = await Post.findById(post._id);
    expect(p.promoted).toBe(true);

    const unpromoteRes = await request(app).post(`/api/posts/${post._id}/unpromote`).set('Authorization', `Bearer ${adminToken}`);
    expect(unpromoteRes.statusCode).toBe(200);
    const p2 = await Post.findById(post._id);
    expect(p2.promoted).toBe(false);
  });
});
