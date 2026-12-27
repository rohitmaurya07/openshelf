import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { runSeed } from '../src/seed/seed.js';
import { seedExpandedApplications } from '../src/seed/seedApplications.js';

let mongod;
let app;

before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  process.env.NODE_ENV = 'test';
  await mongoose.connect(mongod.getUri());
  await runSeed({ closeConnection: false });
  await seedExpandedApplications({ closeConnection: false });
  // Run both seeds a second time to verify idempotency and non-duplication
  await runSeed({ closeConnection: false });
  await seedExpandedApplications({ closeConnection: false });
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('OpenShelf End-to-End API Journeys', () => {
  let userAgent;
  let adminAgent;
  let targetAppId;
  let categoryId;
  let submissionId;
  let approvedSlug;
  let collectionSlug;

  it('serves expanded catalog, verified open-source, interesting, and rust filters without duplicates', async () => {
    const [appsRes, ossRes, rustRes, interestingRes, catRes, filesRes, pswRes, draftRes] =
      await Promise.all([
        request(app).get('/api/apps?limit=100'),
        request(app).get('/api/apps?openSource=true&licenseVerified=true&limit=100'),
        request(app).get('/api/apps?usesRust=true&limit=100'),
        request(app).get('/api/apps?interesting=true&limit=100'),
        request(app).get('/api/categories'),
        request(app).get('/api/apps/files-app'),
        request(app).get('/api/apps/pswloader'),
        request(app).get('/api/apps/scultax'),
      ]);

    assert.equal(appsRes.status, 200);
    assert.equal(appsRes.body.pagination.total, 72, 'Expected 72 published apps');
    assert.ok(appsRes.body.items[0].logo, 'Expected seeded apps to have a logo URL');

    // Open Source strictly excludes unverified & proprietary
    assert.equal(ossRes.status, 200);
    assert.ok(ossRes.body.items.every((a) => a.isOpenSource && a.licenseVerified));

    // Rust strictly includes verified Rust apps
    assert.equal(rustRes.status, 200);
    assert.ok(rustRes.body.items.length >= 16);
    assert.ok(rustRes.body.items.every((a) => a.techStack?.usesRust));

    // Interesting returns curated editorial selection
    assert.equal(interestingRes.status, 200);
    assert.ok(interestingRes.body.items.length > 0);

    // Categories expanded
    assert.equal(catRes.status, 200);
    assert.equal(catRes.body.items.length, 31);

    // Files and PSWloader are separate records, and unresolved Scultax remains unpublished (404)
    assert.equal(filesRes.status, 200);
    assert.equal(pswRes.status, 200);
    assert.notEqual(filesRes.body.item._id, pswRes.body.item._id);
    assert.equal(draftRes.status, 404);

    targetAppId = appsRes.body.items[0]._id;
    categoryId = catRes.body.items[0]._id;
  });

  it('supports search, filtering, comparison, and app details', async () => {
    const searchRes = await request(app).get('/api/apps?q=harper&openSource=true');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.items[0].slug, 'harper');

    const detailRes = await request(app).get('/api/apps/aeri');
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.item.isOpenSource, true);
    assert.equal(detailRes.body.item.license, 'GPL-3.0');

    const unverifiedRes = await request(app).get('/api/apps/bananas');
    assert.equal(unverifiedRes.status, 200);
    assert.equal(unverifiedRes.body.item.licenseVerified, false);

    const compareRes = await request(app).get('/api/apps/compare?slugs=aeri,harper');
    assert.equal(compareRes.status, 200);
    assert.equal(compareRes.body.items.length, 2);
  });

  it('registers a user, sets HttpOnly cookies, and blocks admin routes for standard users', async () => {
    userAgent = request.agent(app);

    const regRes = await userAgent.post('/api/auth/register').send({
      name: 'Test Reader',
      username: 'testreader',
      email: 'testreader@example.com',
      password: 'Password123!',
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.user.username, 'testreader');

    const meRes = await userAgent.get('/api/auth/me');
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'testreader@example.com');

    const forbiddenRes = await userAgent.get('/api/admin/dashboard');
    assert.equal(forbiddenRes.status, 403);
  });

  it('persists bookmarks and upvotes for authenticated users', async () => {
    const bmRes = await userAgent.post(`/api/apps/${targetAppId}/bookmark`);
    assert.equal(bmRes.status, 200);
    assert.equal(bmRes.body.bookmarked, true);

    const upRes = await userAgent.post(`/api/apps/${targetAppId}/upvote`);
    assert.equal(upRes.status, 200);
    assert.equal(upRes.body.upvoted, true);
    assert.equal(upRes.body.upvoteCount, 1);

    const savedRes = await userAgent.get('/api/users/me/bookmarks');
    assert.equal(savedRes.status, 200);
    assert.equal(savedRes.body.items.length, 1);
  });

  it('allows submitting a new app and prevents duplicate URL submissions', async () => {
    const subRes = await userAgent.post('/api/submissions').send({
      name: 'Helix Editor',
      tagline: 'A post-modern modal text editor written in Rust.',
      officialWebsite: 'https://helix-editor.com',
      description: 'Helix is a Kakoune/Neovim-inspired editor with built-in tree-sitter and LSP support.',
      categoryIds: [categoryId],
      pricingModel: 'Free',
      applicationType: 'Open Source',
      platforms: ['macOS', 'Linux', 'Windows', 'CLI'],
      githubUrl: 'https://github.com/helix-editor/helix',
      license: 'MPL-2.0',
      reason: 'Zero-config modal editing with first-class tree-sitter.',
    });
    assert.equal(subRes.status, 201);
    submissionId = subRes.body.item._id;

    const dupRes = await userAgent.post('/api/submissions').send({
      name: 'Helix Duplicate',
      officialWebsite: 'https://www.helix-editor.com/',
      description: 'Duplicate submission test with enough description length.',
      categoryIds: [categoryId],
      pricingModel: 'Free',
      platforms: ['Linux'],
      reason: 'Testing duplicate URL rejection.',
    });
    assert.equal(dupRes.status, 409);
  });

  it('allows admin to approve submission, verify app, and see dashboard stats', async () => {
    adminAgent = request.agent(app);
    const loginRes = await adminAgent.post('/api/auth/login').send({
      email: 'editor@openshelf.app',
      password: 'Admin1234!',
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.user.role, 'admin');

    const approveRes = await adminAgent
      .patch(`/api/admin/submissions/${submissionId}`)
      .send({ status: 'approved', moderationNotes: 'Great addition!' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.item.status, 'approved');
    assert.ok(approveRes.body.item.approvedAppId);

    const appId = approveRes.body.item.approvedAppId;
    const verifyRes = await adminAgent.post(`/api/admin/apps/${appId}/verify`).send({});
    assert.equal(verifyRes.status, 200);
    approvedSlug = verifyRes.body.item.slug;

    const publicRes = await request(app).get(`/api/apps/${approvedSlug}`);
    assert.equal(publicRes.status, 200);
    assert.equal(publicRes.body.item.name, 'Helix Editor');

    const dashRes = await adminAgent.get('/api/admin/dashboard');
    assert.equal(dashRes.status, 200);
    assert.ok(dashRes.body.stats.publishedApplications >= 51);
  });

  it('allows users to create and share collections', async () => {
    const colRes = await userAgent.post('/api/collections').send({
      title: 'My Daily Drivers',
      description: 'Tools I open every morning.',
      applications: [targetAppId],
      visibility: 'public',
    });
    assert.equal(colRes.status, 201);
    collectionSlug = colRes.body.item.slug;

    const getCol = await request(app).get(`/api/collections/${collectionSlug}`);
    assert.equal(getCol.status, 200);
    assert.equal(getCol.body.item.title, 'My Daily Drivers');
  });

  it('serves sitemap.xml and robots.txt for SEO', async () => {
    const [sitemap, robots] = await Promise.all([
      request(app).get('/sitemap.xml'),
      request(app).get('/robots.txt'),
    ]);
    assert.equal(sitemap.status, 200);
    assert.ok(sitemap.text.includes('<urlset'));
    assert.equal(robots.status, 200);
    assert.ok(robots.text.includes('Sitemap:'));
  });
});
