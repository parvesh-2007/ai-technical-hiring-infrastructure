const jwt = require('jsonwebtoken');
const config = require('../config/env');

const ALGORITHM = 'HS256';

const getExpiresIn = () =>
  /^\d+$/.test(config.jwtExpiresIn)
    ? Number(config.jwtExpiresIn)
    : config.jwtExpiresIn;

const signToken = (userId) => {
  return jwt.sign({}, config.jwtSecret, {
    algorithm: ALGORITHM,
    expiresIn: getExpiresIn(),
    subject: String(userId)
  });
};

const verifyToken = (token) => {
  return jwt.verify(token, config.jwtSecret, {
    algorithms: [ALGORITHM]
  });
};

const checkAuthConfig = () => {
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be set and be at least 32 characters');
  }

  signToken('config-check');
};

module.exports = {
  signToken,
  verifyToken,
  checkAuthConfig
};