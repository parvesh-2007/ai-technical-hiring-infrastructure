const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Organization = require('../src/models/Organization');
const User = require('../src/models/user');
const ROLES = require('../src/constants/roles');

const orgData = (overrides = {}) => ({
  name: 'Acme Labs',
  slug: 'acme-labs',
  email: 'hr@acme.test',
  ...overrides,
});
const userData = (overrides = {}) => ({
  name: 'Test User',
  email: 'user@acme.test',
  password: `$2b$12$${'a'.repeat(53)}`, // fake hash, test data only
  ...overrides,
});

describe('Organization validation (no database)', () => {
  it('accepts valid data, normalizes it and defaults to pending', async () => {
    const org = new Organization(orgData({ slug: ' Acme-Labs ', email: 'HR@Acme.test' }));
    await org.validate();
    assert.equal(org.slug, 'acme-labs');
    assert.equal(org.email, 'hr@acme.test');
    assert.equal(org.status, 'pending');
  });

  it('requires name, slug and email', async () => {
    await assert.rejects(new Organization({}).validate(), (error) => {
      assert.deepEqual(Object.keys(error.errors).sort(), ['email', 'name', 'slug']);
      return true;
    });
  });

  it('rejects invalid status, slug, website and size', async () => {
    const bad = { status: 'banned', slug: 'acme labs', website: 'javascript:alert(1)', size: 'huge' };
    for (const [field, value] of Object.entries(bad)) {
      await assert.rejects(new Organization(orgData({ [field]: value })).validate(), new RegExp(field));
    }
    await new Organization(orgData({ website: 'https://acme.test/careers' })).validate();
  });

  it('User.organizationId points to the Organization model', () => {
    assert.equal(User.schema.path('organizationId').options.ref, Organization.modelName);
  });

  it('enforces the organization rule for every role', async () => {
    const organizationId = new mongoose.Types.ObjectId();
    for (const role of [ROLES.PLATFORM_ADMIN, ROLES.CANDIDATE]) {
      await new User(userData({ role })).validate();
      await assert.rejects(new User(userData({ role, organizationId })).validate(), /cannot belong/);
    }
    for (const role of [ROLES.COMPANY_ADMIN, ROLES.RECRUITER, ROLES.INTERVIEWER]) {
      await new User(userData({ role, organizationId })).validate();
      await assert.rejects(new User(userData({ role })).validate(), /must belong/);
    }
  });
});

// Runs only when TEST_MONGODB_URI is set.
describe('Organization with a database', { skip: !process.env.TEST_MONGODB_URI }, () => {
  before(async () => {
    // dbName overrides the URI, so only this throwaway database is touched.
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: 'hiring_organization_test' });
    await Promise.all([Organization.init(), User.init()]); // wait for indexes
  });

  beforeEach(async () => {
    await Promise.all([Organization.deleteMany({}), User.deleteMany({})]);
  });

  after(async () => {
    await Promise.all([Organization.collection.drop(), User.collection.drop()]);
    await mongoose.disconnect();
  });

  it('creates, finds, updates and deletes an organization', async () => {
    const created = await Organization.create(orgData());
    assert.ok(created.createdAt);

    const found = await Organization.findOne({ slug: 'acme-labs' });
    assert.equal(String(found._id), String(created._id));

    const updated = await Organization.findByIdAndUpdate(
      created._id,
      { status: 'active' },
      { returnDocument: 'after', runValidators: true }
    );
    assert.equal(updated.status, 'active');

    await assert.rejects(
      Organization.findByIdAndUpdate(created._id, { status: 'banned' }, { runValidators: true }),
      /valid status/
    );

    await Organization.deleteOne({ _id: created._id });
    assert.equal(await Organization.findById(created._id), null);
  });

  it('rejects a duplicate slug, ignoring case', async () => {
    await Organization.create(orgData());
    await assert.rejects(Organization.create(orgData({ slug: 'ACME-LABS' })), { code: 11000 });
  });

  it('links a user to an organization', async () => {
    const org = await Organization.create(orgData());
    const user = await User.create(userData({ role: ROLES.RECRUITER, organizationId: org._id }));

    const found = await User.findById(user._id).populate('organizationId');
    assert.equal(found.organizationId.name, 'Acme Labs');
    assert.equal(found.password, undefined);
  });
});