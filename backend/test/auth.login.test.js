
const { describe, it, before, after, beforeEach, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

// A random secret per run, set before the app reads its configuration.
process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
process.env.JWT_EXPIRES_IN = '1h';

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../src/app');
const User = require('../src/models/user');
const config = require('../src/config/env');
const { checkAuthConfig } = require('../src/utils/jwt');

const useDatabase = Boolean(process.env.TEST_MONGODB_URI);
const PASSWORD = 'secret123';
const HASH = bcrypt.hashSync(PASSWORD, 4); // low cost keeps tests fast

let server;
let baseUrl;
let users; // stands in for the collection when there is no database

const createUser = async (overrides = {}) => {
  const data = { name: 'Test User', email: 'test@example.com', password: HASH, ...overrides };
  if (useDatabase) return User.create(data);
  const user = new User(data);
  await user.validate();
  users.push(user);
  return user;
};

const request = async (path, options = {}) => {
  const res = await fetch(`${baseUrl}${path}`, options);
  return { status: res.status, body: await res.json() };
};

const login = (body) =>
  request('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const getMe = (authorization) =>
  request('/me', { headers: authorization ? { Authorization: authorization } : {} });

const sign = (sub, secret = config.jwtSecret, options = {}) =>
  jwt.sign({ sub: String(sub) }, secret, { expiresIn: '1h', ...options });

const assertNoHash = (body) => {
  assert.ok(!JSON.stringify(body).includes('$2b$'));
  assert.ok(!('password' in (body.user || {})));
};

describe('Authentication', () => {
  before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}/api/auth`;

    if (useDatabase) {
      // dbName overrides the URI, so only this throwaway database is touched.
      await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: 'hiring_auth_test' });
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
    users = [];
    if (useDatabase) {
      await User.deleteMany({});
    } else {
      mock.method(User, 'findOne', ({ email }) => ({
        select: async () => users.find((user) => user.email === email) || null,
      }));
      mock.method(User, 'findById', async (id) => users.find((user) => String(user._id) === id) || null);
    }
  });

  afterEach(() => mock.restoreAll());

  it('logs in a pending user and returns a token without the password', async () => {
    const user = await createUser();
    const res = await login({ email: '  TEST@Example.com ', password: PASSWORD });

    assert.equal(res.status, 200);
    const payload = jwt.verify(res.body.token, config.jwtSecret);
    assert.equal(payload.sub, String(user._id));
    assert.equal(payload.exp - payload.iat, 3600);
    assert.deepEqual(Object.keys(payload).sort(), ['exp', 'iat', 'sub']);
    assertNoHash(res.body);
  });

  it('allows active accounts and rejects suspended and deactivated ones', async () => {
    for (const [status, expected] of [['active', 200], ['suspended', 403], ['deactivated', 403]]) {
      const email = `${status}@example.com`;
      await createUser({ email, status });
      assert.equal((await login({ email, password: PASSWORD })).status, expected, status);
      // A wrong password must not reveal the status.
      assert.equal((await login({ email, password: 'wrong1234' })).status, 401, status);
    }
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await createUser();
    const wrong = await login({ email: 'test@example.com', password: 'wrong1234' });
    const unknown = await login({ email: 'nobody@example.com', password: PASSWORD });

    assert.equal(wrong.status, 401);
    assert.deepEqual(unknown, wrong);
  });

  it('rejects a password that only matches in its first 72 bytes', async () => {
    const longPassword = `a1${'x'.repeat(70)}`;
    await createUser({ password: bcrypt.hashSync(longPassword, 4) });
    const res = await login({ email: 'test@example.com', password: `${longPassword}extra` });
    assert.equal(res.status, 401);
  });

  it('rejects missing or non-string fields with 400', async () => {
    for (const body of [{}, { email: 'a@b.com' }, { password: PASSWORD }, { email: { $ne: null }, password: PASSWORD }]) {
      assert.equal((await login(body)).status, 400, JSON.stringify(body));
    }
  });

  it('answers malformed JSON with 400 and does not log it', async () => {
    const log = mock.method(console, 'error', () => {});
    const res = await login('{"password":"secret123",');
    assert.equal(res.status, 400);
    assert.equal(log.mock.callCount(), 0);
  });

  it('returns the profile for a valid token', async () => {
    const organizationId = new mongoose.Types.ObjectId();
    await createUser({ role: 'recruiter', organizationId });
    const { body } = await login({ email: 'test@example.com', password: PASSWORD });

    const res = await getMe(`Bearer ${body.token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, 'test@example.com');
    assert.equal(res.body.user.role, 'recruiter');
    assert.equal(res.body.user.organizationId, String(organizationId));
    assertNoHash(res.body);
  });

  it('rejects a missing token or wrong scheme', async () => {
    for (const header of [undefined, 'Bearer', 'Basic abc', 'Token abc']) {
      assert.equal((await getMe(header)).status, 401, String(header));
    }
  });

  it('rejects invalid tokens', async () => {
    const user = await createUser();
    const tokens = {
      garbage: 'not.a.token',
      wrongSecret: sign(user._id, 'x'.repeat(48)),
      unsigned: sign(user._id, null, { algorithm: 'none' }),
      otherAlgorithm: sign(user._id, config.jwtSecret, { algorithm: 'HS384' }),
      badSubject: sign('abc'),
      unknownUser: sign(new mongoose.Types.ObjectId()),
    };

    for (const [name, token] of Object.entries(tokens)) {
      const res = await getMe(`Bearer ${token}`);
      assert.equal(res.status, 401, name);
      assert.equal(res.body.message, 'Invalid token', name);
    }
  });

  it('rejects an expired token', async () => {
    const user = await createUser();
    const res = await getMe(`Bearer ${sign(user._id, config.jwtSecret, { expiresIn: -10 })}`);
    assert.equal(res.status, 401);
    assert.equal(res.body.message, 'Token has expired');
  });

  it('blocks a token once the account is suspended', async () => {
    const user = await createUser();
    const token = sign(user._id);
    user.status = 'suspended';
    if (useDatabase) await user.save();

    assert.equal((await getMe(`Bearer ${token}`)).status, 403);
  });

  it('refuses a missing or short secret and a bad expiry', () => {
    const original = { ...config };
    try {
      for (const bad of [{ jwtSecret: undefined }, { jwtSecret: 'short' }, { jwtExpiresIn: 'soon' }]) {
        Object.assign(config, original, bad);
        assert.throws(checkAuthConfig);
      }
    } finally {
      Object.assign(config, original);
    }
  });
});
