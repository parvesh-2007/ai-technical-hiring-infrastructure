const mongoose = require('mongoose');
const ROLES = require('../constants/roles');

const GLOBAL_ROLES = Object.freeze([ROLES.PLATFORM_ADMIN, ROLES.CANDIDATE]);
const ORGANIZATION_ROLES = Object.freeze([ROLES.COMPANY_ADMIN, ROLES.RECRUITER, ROLES.INTERVIEWER]);

// Fail at startup if a role is misspelled, or added to roles.js without a scope.
const scopedRoles = [...GLOBAL_ROLES, ...ORGANIZATION_ROLES];
if (scopedRoles.includes(undefined) || Object.values(ROLES).some((role) => !scopedRoles.includes(role))) {
  throw new Error('User model: role scopes do not match roles.js');
}

const ACCOUNT_STATUSES = Object.freeze(['pending', 'active', 'suspended', 'deactivated']);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Shape checks only: a guard against accidentally saving plaintext.
const BCRYPT_REGEX = /^\$2[aby]\$(0[4-9]|[12]\d|3[01])\$[./A-Za-z0-9]{53}$/;
const ARGON2ID_REGEX = /^\$argon2id\$v=19\$m=\d+,t=\d+,p=\d+\$[A-Za-z0-9+/]{11,}\$[A-Za-z0-9+/]{16,}$/;

const removePassword = (doc, ret) => {
  delete ret.password;
  return ret;
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email cannot exceed 254 characters'],
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
      validate: {
        validator: (value) => BCRYPT_REGEX.test(value) || ARGON2ID_REGEX.test(value),
        message: 'Password must be stored as a hash',
      },
    },
    role: {
      type: String,
      enum: { values: Object.values(ROLES), message: '{VALUE} is not a supported role' },
      default: ROLES.CANDIDATE,
      required: true,
    },
    status: {
      type: String,
      enum: { values: ACCOUNT_STATUSES, message: '{VALUE} is not a valid status' },
      default: 'pending',
      required: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: removePassword },
    toObject: { transform: removePassword },
  }
);

// Organization member lists, optionally filtered by role.
userSchema.index({ organizationId: 1, role: 1 });

// Cross-field tenant rule. Mongoose 9: no next() callback here.
userSchema.pre('validate', function () {
  const hasOrganization = this.organizationId != null;

  if (ORGANIZATION_ROLES.includes(this.role) && !hasOrganization) {
    this.invalidate('organizationId', `A ${this.role} must belong to an organization`);
  }
  if (GLOBAL_ROLES.includes(this.role) && hasOrganization) {
    this.invalidate('organizationId', `A ${this.role} cannot belong to an organization`);
  }
});

module.exports = mongoose.model('User', userSchema);