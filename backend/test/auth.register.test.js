const { describe, it, before, after, beforeEach, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const app = require('../src/app');
const User = require('../src/models/user');

const useDatabase = Boolean(process.env.TEST_MONGODB_URI);
const valid = { name: 'Test User', email: '  Test@Example.COM ', password: 'secret123' };

let server;
let url;
let saved; // the data the API tried to store

const register = async (body) => {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

describe('POST /api/auth/register', () => {
  before(async () => {
    server = app.listen(0); // any free port
    await new Promise((resolve) => server.once('listening', resolve));
    url = `http://127.0.0.1:${server.address().port}/api/auth/register`;

    if (useDatabase) {
      await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: 'hiring_register_test' });
      await User.init();
    }
  });

  after(async () => {
    server.close();
    if (useDatabase) {
      await User.collection.drop();
      await mongoose.disconnect();
    }
  });

  beforeEach(async () => {
    saved = undefined;
    if (useDatabase) {
      await User.deleteMany({});
    } else {
      // Replace the database save, but keep real schema validation.
      mock.method(User, 'create', async (data) => {
        const user = new User(data);
        await user.validate();
        saved = data;
        return user;
      });
    }
  });

  afterEach(() => mock.restoreAll());

  it('creates a candidate, hashes the password and hides it', async () => {
    const res = await register({
      ...valid,
      role: 'platform_admin',
      status: 'active',
      organizationId: new mongoose.Types.ObjectId(),
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'candidate');
    assert.equal(res.body.user.status, 'pending');
    assert.equal(res.body.user.email, 'test@example.com');
    assert.ok(!('password' in res.body.user));
    assert.ok(!JSON.stringify(res.body).includes('$2b$'));

    const stored = useDatabase
      ? await User.findOne({ email: 'test@example.com' }).select('+password')
      : saved;
    assert.equal(stored.role, 'candidate');
    assert.equal(stored.organizationId ?? null, null);
    assert.notEqual(stored.password, valid.password);
    assert.ok(await bcrypt.compare(valid.password, stored.password));
  });

  it('rejects bad input with 400', async () => {
    const badBodies = [
      {},
      { ...valid, name: '   ' },
      { ...valid, name: 'A' },
      { ...valid, email: 'not-an-email' },
      { ...valid, email: { $ne: null } },
      { ...valid, password: 'short1' },
      { ...valid, password: 'onlyletters' },
      { ...valid, password: `a1${'x'.repeat(80)}` },
    ];
    for (const body of badBodies) {
      const res = await register(body);
      assert.equal(res.status, 400, JSON.stringify(body));
    }
  });

  it('returns 409 for a duplicate email', async () => {
    if (useDatabase) {
      assert.equal((await register(valid)).status, 201);
    } else {
      mock.method(User, 'create', async () => {
        throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
      });
    }
    const res = await register({ ...valid, email: 'TEST@example.com' });
    assert.equal(res.status, 409);
    assert.match(res.body.message, /already exists/);
  });
});