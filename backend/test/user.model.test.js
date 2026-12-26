const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const ROLES = require('../src/constants/roles');
const User = require('../src/models/user');

const HASH = `$2b$12$${'a'.repeat(53)}`; // fake hash, test data only
const orgId = new mongoose.Types.ObjectId();
const build = (overrides = {}) =>
  new User({ name: 'Test User', email: 'test@example.com', password: HASH, ...overrides });

describe('User model validation (no database)', () => {
  for (const role of [ROLES.CANDIDATE, ROLES.PLATFORM_ADMIN]) {
    it(`${role}: valid without organization, rejected with one`, async () => {
      await build({ role }).validate();
      await assert.rejects(build({ role, organizationId: orgId }).validate(), /cannot belong/);
    });
  }

  for (const role of [ROLES.COMPANY_ADMIN, ROLES.RECRUITER, ROLES.INTERVIEWER]) {
    it(`${role}: requires a valid organization`, async () => {
      await build({ role, organizationId: orgId }).validate();
      await assert.rejects(build({ role }).validate(), /must belong/);
      await assert.rejects(build({ role, organizationId: 'not-an-id' }).validate(), /organizationId/);
    });
  }

  it('rejects invalid role, status, email and plaintext password', async () => {
    await assert.rejects(build({ role: 'admin' }).validate(), /supported role/);
    await assert.rejects(build({ status: 'banned' }).validate(), /valid status/);
    await assert.rejects(build({ email: 'bad' }).validate(), /valid email/);
    await assert.rejects(build({ password: 'secret123' }).validate(), /hash/);
  });

  it('applies defaults, normalizes input and hides password', () => {
    const user = build({ name: '  Test  ', email: ' A@Example.COM ' });
    assert.equal(user.name, 'Test');
    assert.equal(user.email, 'a@example.com');
    assert.equal(user.role, ROLES.CANDIDATE);
    assert.equal(user.status, 'pending');
    assert.equal(user.toJSON().password, undefined);
    assert.equal(user.toObject().password, undefined);
  });
});

// Runs only when TEST_MONGODB_URI is set.
describe('User model with a database', { skip: !process.env.TEST_MONGODB_URI }, () => {
  before(async () => {
    // dbName overrides the URI, so only this throwaway database is touched.
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: 'hiring_user_model_test' });
    await User.init(); // wait for indexes
    await User.deleteMany({});
  });

  after(async () => {
    await User.collection.drop();
    await mongoose.disconnect();
  });

  it('saves timestamps, hides password in queries, rejects duplicate email', async () => {
    const created = await build().save();
    assert.ok(created.createdAt && created.updatedAt);

    const found = await User.findById(created._id).lean();
    assert.equal(found.password, undefined);

    const forLogin = await User.findById(created._id).select('+password');
    assert.equal(forLogin.password, HASH);

    await assert.rejects(build({ email: 'TEST@example.com' }).save(), { code: 11000 });
  });
});