const errorHandler = (err, req, res, next) => {
    // Fallback defaults
    let statusCode = err.statusCode || 500;
    let responsePayload = {
        message: err.message || 'An unexpected platform anomaly occurred.'
    };

    // Intercept sizing/type faults dispatched from Multer boundaries
    if (err instanceof require('multer').MulterError) {
        statusCode = 400;
        if (err.code === 'LIMIT_FILE_SIZE') {
            responsePayload.message = 'The uploaded branding logo exceeds the permitted 2MB file size threshold.';
        } else {
            responsePayload.message = `File upload subsystem error: ${err.message}`;
        }
    }

    // Intercept data constraint errors thrown from the database layer
    if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
        statusCode = 400;
        responsePayload.message = err.errors.map(e => e.message).join(', ');
    }

    // Log the complete stack trace internally for engineering debugging
    console.error(`[Error Boundary Capture] - Route: ${req.method} ${req.originalUrl} | Detail:`, err);

    // Hide explicit stack dumps from clients when operating under a production environment flag
    if (process.env.NODE_ENV !== 'production' && !responsePayload.errors) {
        responsePayload.stack = err.stack;
    }

    return res.status(statusCode).json(responsePayload);
};

module.exports = errorHandler;