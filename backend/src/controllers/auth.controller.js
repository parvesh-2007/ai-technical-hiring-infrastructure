const bcrypt = require('bcrypt');
const User = require('../models/user');
const ROLES = require('../constants/roles');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 12; // bcrypt work factor: higher is slower to crack and to compute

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

module.exports = { register };