const AppError = require("../utils/AppError");

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err instanceof AppError
        ? err.statusCode
        : 500;

    const message = statusCode >= 500
        ? "Internal Server Error"
        : err.message;

    if (statusCode >= 500) {
        console.error(err);
    }

    res.status(statusCode).json({
        success: false,
        message: message
    });
};

module.exports = errorHandler;