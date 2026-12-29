
const mongoose = require('mongoose');
const User = require('../models/user');
const AppError = require('../utils/AppError');
const { verifyToken } = require('../utils/jwt');
const { SIGN_IN_STATUSES } = require('../constants/accountStatus');

const authenticate = async (req, res, next) => {
  try {
    const [scheme, token, extra] = (req.headers.authorization || '').split(' ');
    if (scheme.toLowerCase() !== 'bearer' || !token || extra) {
      throw new AppError('Authentication token is required', 401);
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch (error) {
      const message = error.name === 'TokenExpiredError' ? 'Token has expired' : 'Invalid token';
      throw new AppError(message, 401);
    }

    if (!mongoose.isValidObjectId(payload.sub)) {
      throw new AppError('Invalid token', 401);
    }

    // Read from the database so deleted or suspended users lose access at once.
    const user = await User.findById(payload.sub);
    if (!user) throw new AppError('Invalid token', 401);

    if (!SIGN_IN_STATUSES.includes(user.status)) {
      throw new AppError('This account is not allowed to sign in', 403);
    }

    req.user = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      organizationId: user.organizationId ? String(user.organizationId) : null,
    };

    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = authenticate;
