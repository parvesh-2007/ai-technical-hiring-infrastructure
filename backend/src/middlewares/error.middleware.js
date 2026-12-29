const AppError = require("../utils/AppError");

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    // Handle malformed JSON without logging the raw request body.
    const isBadJson = err.type === "entity.parse.failed";

    let statusCode = err instanceof AppError
        ? err.statusCode
        : 500;

    if (isBadJson) statusCode = 400;

    let message = statusCode >= 500
        ? "Internal Server Error"
        : err.message;

    if (isBadJson) message = "Invalid JSON in request body";

    if (statusCode >= 500) {
        console.error(err);
    }

    res.status(statusCode).json({
        success: false,
        message: message
    });
};

module.exports = errorHandler;