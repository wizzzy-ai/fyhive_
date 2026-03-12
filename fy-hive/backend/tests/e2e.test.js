const request = require('supertest');
const app = require('../server');
const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const BookmarkFolder = require('../models/BookmarkFolder');
const jwt = require('jsonwebtoken');

describe('E2E: posts, reactions, comments, bookmarks', () => {
  let token; let user;

  beforeEach(async () => {
    user = new User({ username: 'tester', email: 'tester@example.com', password: 'hashed' });
    await user.save();
    token = jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET || 'your-secret-key');
  });

  test('create post, react, comment, bookmark folder and save', async () => {
    // create post
    const createRes = await request(app).post('/api/posts').set('Authorization', `Bearer ${token}`).field('text', 'hello world');
    expect(createRes.statusCode).toBe(201);
    const post = createRes.body;

    // react
    const reactRes = await request(app).post(`/api/posts/${post._id}/react`).set('Authorization', `Bearer ${token}`).send({ reaction: '👍' });
    expect(reactRes.statusCode).toBe(200);
    expect(reactRes.body.counts['👍']).toBeGreaterThanOrEqual(1);

    // comment
    const commentRes = await request(app).post(`/api/posts/${post._id}/comments`).set('Authorization', `Bearer ${token}`).send({ text: 'nice post' });
    expect(commentRes.statusCode).toBe(201);

    // create folder
    const folderRes = await request(app).post('/api/bookmarks/folders').set('Authorization', `Bearer ${token}`).send({ name: 'Read Later' });
    expect(folderRes.statusCode).toBe(201);
    const folder = folderRes.body;

    // save post to folder
    const saveRes = await request(app).post(`/api/bookmarks/folders/${folder._id}/save`).set('Authorization', `Bearer ${token}`).send({ postId: post._id });
    expect(saveRes.statusCode).toBe(200);
  });
});
