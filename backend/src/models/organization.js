const mongoose = require('mongoose');

const ORGANIZATION_STATUSES = Object.freeze(['pending', 'active', 'suspended', 'deactivated']);
const ORGANIZATION_SIZES = Object.freeze(['1-10', '11-50', '51-200', '201-500', '501-1000', '1001+']);

// Lowercase letters and numbers, separated by single hyphens: "acme-labs".
const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Optional field: empty is fine, otherwise it must be an http(s) URL.
const isValidWebsite = (value) =>
  !value || (/^https?:\/\/[^\s/?#]+\.[^\s]+$/i.test(value) && URL.canParse(value));

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
      minlength: [2, 'Organization name must be at least 2 characters'],
      maxlength: [100, 'Organization name cannot exceed 100 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [2, 'Slug must be at least 2 characters'],
      maxlength: [60, 'Slug cannot exceed 60 characters'],
      match: [SLUG_REGEX, 'Slug may contain only letters, numbers and single hyphens'],
    },
    email: {
      type: String,
      required: [true, 'Organization email is required'],
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email cannot exceed 254 characters'],
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    website: {
      type: String,
      trim: true,
      maxlength: [2048, 'Website cannot exceed 2048 characters'],
      validate: { validator: isValidWebsite, message: 'Website must be a valid http or https URL' },
    },
    industry: {
      type: String,
      trim: true,
      maxlength: [100, 'Industry cannot exceed 100 characters'],
    },
    size: {
      type: String,
      enum: { values: ORGANIZATION_SIZES, message: '{VALUE} is not a valid company size' },
    },
    status: {
      type: String,
      enum: { values: ORGANIZATION_STATUSES, message: '{VALUE} is not a valid status' },
      default: 'pending',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Organization', organizationSchema);