import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { SAMPLES } from '../src/services/samples.js';

let mongod, app;
beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  process.env.JWT_SECRET = 'test-secret';
  await connectDB(process.env.MONGODB_URI);
  app = createApp();
});
afterAll(async () => { await disconnectDB(); await mongoose.disconnect(); if (mongod) await mongod.stop(); });

const register = (email) => request(app).post('/api/auth/register').send({ name: 'Student B', email, password: 'Password123!' });
const login = (email) => request(app).post('/api/auth/login').send({ email, password: 'Password123!' });
const cookieOf = (r) => r.headers['set-cookie'][0].split(';')[0];
const uploadJob = (cookie, name = 'Employee check') => request(app).post('/api/reconciliations')
  .set('Cookie', cookie).field('name', name)
  .attach('fileA', Buffer.from(SAMPLES[0].datasetA), 'employees_hr.csv')
  .attach('fileB', Buffer.from(SAMPLES[0].datasetB), 'employees_payroll.csv');

describe('ReconcileIQ API integration', () => {
  it('health, auth, password change and logout', async () => {
    expect((await request(app).get('/api/health')).body.service).toBe('reconcileiq');
    await register('auth@riq.com');
    const loginRes = await login('auth@riq.com');
    const cookie = cookieOf(loginRes);
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).body.user.email).toBe('auth@riq.com');
    expect((await request(app).patch('/api/auth/password').set('Cookie', cookie).send({ currentPassword: 'bad', newPassword: 'NewPass123!' })).status).toBe(400);
    expect((await request(app).patch('/api/auth/password').set('Cookie', cookie).send({ currentPassword: 'Password123!', newPassword: 'NewPass123!' })).status).toBe(200);
    expect((await request(app).post('/api/auth/logout').set('Cookie', cookie)).status).toBe(200);
  });

  it('rejects unauthorized access and cross-account reports', async () => {
    expect((await request(app).get('/api/reconciliations')).status).toBe(401);
    await register('iso@riq.com');
    const cookie = cookieOf(await login('iso@riq.com'));
    const job = await uploadJob(cookie, 'Private job');
    expect(job.status).toBe(201);
    await register('iso2@riq.com');
    const otherCookie = cookieOf(await login('iso2@riq.com'));
    expect((await request(app).get(`/api/reconciliations/${job.body.job._id}`).set('Cookie', otherCookie)).status).toBe(404);
    expect((await request(app).delete(`/api/reconciliations/${job.body.job._id}`).set('Cookie', otherCookie)).status).toBe(404);
  });

  it('rejects invalid uploads', async () => {
    await register('files@riq.com');
    const cookie = cookieOf(await login('files@riq.com'));
    const badType = await request(app).post('/api/reconciliations').set('Cookie', cookie)
      .attach('fileA', Buffer.from('ID,Name\n1,A\n'), 'book.xlsx')
      .attach('fileB', Buffer.from('ID,Name\n1,A\n'), 'b.csv');
    expect(badType.status).toBe(400);
    const empty = await request(app).post('/api/reconciliations').set('Cookie', cookie)
      .attach('fileA', Buffer.from(''), 'a.csv').attach('fileB', Buffer.from('ID\n1\n'), 'b.csv');
    expect(empty.status).toBe(400);
  });

  it('runs full workflow: upload, run, results, discrepancies, history, exports, dashboard, delete', async () => {
    await register('flow@riq.com');
    const cookie = cookieOf(await login('flow@riq.com'));
    const created = await uploadJob(cookie);
    expect(created.status).toBe(201);
    expect(created.body.previews.A.rows.length).toBeGreaterThan(0);
    const id = created.body.job._id;

    const run = await request(app).post(`/api/reconciliations/${id}/run`).set('Cookie', cookie).send({
      mapping: SAMPLES[0].mappingHints, uniqueField: 'Employee ID',
      compareFields: ['Employee Name', 'Department', 'Salary'], options: { trim: true, caseInsensitive: true },
    });
    expect(run.status).toBe(200);
    expect(run.body.summary.matched).toBeGreaterThan(0);
    expect(run.body.summary.fieldMismatch).toBeGreaterThan(0);
    expect(run.body.summary.duplicateIdentifiers).toBe(1);

    const results = await request(app).get(`/api/reconciliations/${id}/results?category=field_mismatch`).set('Cookie', cookie);
    expect(results.status).toBe(200);
    expect(results.body.items.length).toBeGreaterThan(0);

    const discrepancies = await request(app).get(`/api/reconciliations/${id}/discrepancies?status=open`).set('Cookie', cookie);
    expect(discrepancies.body.items.length).toBeGreaterThan(0);
    const d = discrepancies.body.items[0];
    expect(d.originalResultSnapshot).toBeTruthy();

    const patched = await request(app).patch(`/api/discrepancies/${d._id}`).set('Cookie', cookie)
      .send({ status: 'resolved', notes: 'Confirmed with HR', resolutionReason: 'Payroll corrected' });
    expect(patched.status).toBe(200);
    expect(patched.body.status).toBe('resolved');
    const history = await request(app).get(`/api/discrepancies/${d._id}/history`).set('Cookie', cookie);
    expect(history.body.logs.length).toBe(1);
    expect(history.body.originalResultSnapshot).toBeTruthy();

    const summary = await request(app).get(`/api/reconciliations/${id}/summary`).set('Cookie', cookie);
    expect(summary.body.discrepancyStatuses.find((s) => s._id === 'resolved').count).toBeGreaterThan(0);

    const fullCsv = await request(app).get(`/api/reconciliations/${id}/export?type=full`).set('Cookie', cookie);
    expect(fullCsv.status).toBe(200);
    expect(fullCsv.text).toContain('identifier,category');
    const summaryJson = await request(app).get(`/api/reconciliations/${id}/export?type=summary`).set('Cookie', cookie);
    expect(summaryJson.body.summary.matchRate).toBeGreaterThan(0);

    const dash = await request(app).get('/api/dashboard').set('Cookie', cookie);
    expect(dash.body.totalJobs).toBe(1);
    expect(dash.body.matchedRecords).toBeGreaterThan(0);
    expect(dash.body.resolvedDiscrepancies).toBeGreaterThan(0);

    const samples = await request(app).get('/api/samples').set('Cookie', cookie);
    expect(samples.body.length).toBe(3);
    const download = await request(app).get('/api/samples/employees/download/a').set('Cookie', cookie);
    expect(download.text).toContain('Employee ID');

    const del = await request(app).delete(`/api/reconciliations/${id}`).set('Cookie', cookie);
    expect(del.status).toBe(200);
    expect((await request(app).get(`/api/reconciliations/${id}`).set('Cookie', cookie)).status).toBe(404);
  });
});
