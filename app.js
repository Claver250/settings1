require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const useragent = require('express-useragent');
const passport = require('passport');

// Configuration & Databases
const sequelize = require('./src/config/database');
const { redisClient } = require('./src/config/redis');

// Master Router & Error Handler
const masterRouter = require('./src/routes/index');
const errorHandler = require('./src/middlewares/errorHandler');

// Initialize Background Workers
// Simply requiring this file starts the Bull process consumer thread
require('./src/queues/webhookWorker'); 

const app = express();

// ==========================================
// SECURITY & PARSING MIDDLEWARES
// ==========================================
app.use(helmet()); // Secure HTTP headers
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(useragent.express()); // Critical for mapping active device and browser logs

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Initialize Authentication Framework
app.use(passport.initialize());
require('./src/config/passport')(passport); // Load local, JWT, and Google Strategies

// ==========================================
// MASTER ROUTE MOUNTING
// ==========================================
// Mounts all auth, workspace profile, active session, and webhook endpoints
app.use('/api', masterRouter);

// Fallback for unhandled route targets
app.use((req, res, next) => {
    const error = new Error(`Resource Not Found - ${req.method} ${req.originalUrl}`);
    error.statusCode = 404;
    next(error);
});

// Centralized Error Boundary Catch
app.use(errorHandler);

// ==========================================
// SERVER INITIALIZATION
// ==========================================
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        // Authenticate Database Connections
        await sequelize.authenticate();
        await sequelize.sync({alter: true}); // Ensure models are in sync with the database schema
        console.log('PostgreSQL Relational Database engine synchronized smoothly.');

        // Optonal: Force or Alter sync based on your active development cycle
        // await sequelize.sync({ alter: true });

        app.listen(PORT, () => {
            console.log(`Master Gateway Platform online. Operating on port : ${PORT}`);
        });
    } catch (error) {
        console.error('Critical System Crash during bootstrap phase:', error);
        process.exit(1);
    }
};

startServer();

module.exports = app;