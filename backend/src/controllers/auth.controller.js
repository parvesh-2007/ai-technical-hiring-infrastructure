const bcrypt = require('bcrypt');
const User = require('../models/user');
const ROLES = require('../constants/roles');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/jwt');
const { SIGN_IN_STATUSES } = require('../constants/accountStatus');

const SALT_ROUNDS = 12; // bcrypt work factor: higher is slower to crack and to compute
// Dummy hash helps reduce timing differences for unknown emails.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', SALT_ROUNDS);

// Returns an error message, or null when the input is acceptable.
const getInputError = ({ name, email, password }) => {
  const isFilled = (value) => typeof value === 'string' && value.trim() !== '';

  if (![name, email, password].every(isFilled)) return 'Name, email and password are required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (Buffer.byteLength(password) > 72) return 'Password is too long (maximum 72 bytes)';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must contain at least one letter and one number';
  }
  return null;
};

const register = async (req, res, next) => {
  try {
    // Only these three fields are read. role, status and organizationId are ignored.
    const { name, email, password } = req.body || {};

    const inputError = getInputError({ name, email, password });
    if (inputError) throw new AppError(inputError, 400);

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: passwordHash,
      role: ROLES.CANDIDATE,
    });

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    // Duplicate value in a unique index (email is the only one).
    if (error.code === 11000) {
      return next(new AppError('An account with this email already exists', 409));
    }
    // Mongoose schema rules, such as an invalid email or a too-short name.
    if (error.name === 'ValidationError') {
      const message = Object.values(error.errors).map((item) => item.message).join(', ');
      return next(new AppError(message, 400));
    }
    return next(error);
  }
};
// User login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== 'string' ||
      !email.trim() ||
      typeof password !== 'string' ||
      !password
    ) {
      throw new AppError('Email and password are required', 400);
    }

    if (Buffer.byteLength(password) > 72) {
      throw new AppError('Invalid email or password', 401);
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    }).select('+password');

    const passwordMatches = await bcrypt.compare(
      password,
      user ? user.password : DUMMY_HASH
    );

    if (!user || !passwordMatches) {
      throw new AppError('Invalid email or password', 401);
    }

    if (!SIGN_IN_STATUSES.includes(user.status)) {
      throw new AppError('Account is not allowed to sign in', 403);
    }

    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        organizationId: user.organizationId,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// Get authenticated user's profile
const getMe = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
};