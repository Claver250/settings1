const { Strategy: LocalStrategy } = require('passport-local');
const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const bcrypt = require('bcrypt');
const User = require('../models/user');

/**
 * Centrally configures Passport authentication strategies.
 * This wrapper is invoked inside app.js via require('./src/config/passport')(passport);
 * * @param {Object} passport - The active Passport instance injected from the main application context.
 */
module.exports = (passport) => {

    // ==========================================
    // 1. LOCAL STRATEGY (Email / Password Verification)
    // ==========================================
    passport.use(
        new LocalStrategy(
            {
                usernameField: 'email',    // Override default 'username' with our 'email' field
                passwordField: 'password'
            },
            async (email, password, done) => {
                try {
                    // Fetch the user and explicitly pull the associated organization context
                    const user = await User.findOne({ where: { email } });
                    
                    if (!user) {
                        // Fail securely with a generic message to prevent account enumeration attacks
                        return done(null, false, { message: 'Incorrect email or password.' });
                    }

                    // Fail-safe check: Catch users trying to sign in locally who originally registered via Google OAuth
                    if (!user.password) {
                        return done(null, false, { 
                            message: 'Account registered via Google. Please sign in using the Google authentication portal.' 
                        });
                    }

                    // Verify the hashed password against database storage
                    const isMatch = await bcrypt.compare(password, user.password);
                    if (!isMatch) {
                        return done(null, false, { message: 'Incorrect email or password.' });
                    }

                    // Authentication successful: forward the complete user database entity
                    return done(null, user);
                } catch (err) {
                    return done(err);
                }
            }
        )
    );

    // ==========================================
    // 2. JWT STRATEGY (Stateless Bearer Guard Bouncer)
    // ==========================================
    const jwtOptions = {
        // Automatically extracts the token from the "Authorization: Bearer <JWT_TOKEN>" header
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        secretOrKey: process.env.JWT_SECRET || 'fallback_development_secret_key'
    };

    passport.use(
        new JwtStrategy(jwtOptions, async (jwtPayload, done) => {
            try {
                // Support both 'id' and 'userID' token properties seamlessly
                const accountID = jwtPayload.userID || jwtPayload.id;

                // Query the user by Primary Key
                const user = await User.findByPk(accountID);
                
                if (user) {
                    // Success: Passport binds this profile instance context directly to `req.user`
                    return done(null, user);
                }
                
                // No user matched the active token; yields a 401 Unauthorized route rejection
                return done(null, false);
            } catch (err) {
                return done(err, false);
            }
        })
    );

    passport.use(
        new GoogleStrategy(
            {
                clientID: process.env.GOOGLE_CLIENT_ID,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                // This URL must match what you register in the Google Developer Console
                callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback'
            },
            async (accessToken, refreshToken, profile, done) => {
                try {
                    // Extract data from the incoming Google Profile structure
                    const email = profile.emails[0].value;
                    const googleId = profile.id;
                    const firstName = profile.name.givenName || '';
                    const lastName = profile.name.familyName || '';

                    // Step A: Look for a user that has logged in with this Google ID before
                    let user = await User.findOne({ where: { googleId } });

                    if (user) {
                        return done(null, user);
                    }

                    // Step B: Look for a user with the same email address (registered via local login)
                    user = await User.findOne({ where: { email } });

                    if (user) {
                        // Link their Google account to their existing email record
                        user.googleId = googleId;
                        await user.save();
                        return done(null, user);
                    }

                    // Step C: First time user - Create a brand new database record automatically
                    user = await User.create({
                        email: email,
                        googleId: googleId,
                        firstName: firstName,
                        lastName: lastName,
                        // Leave password null since they authenticate through Google
                        isVerified: true 
                    });

                    return done(null, user);
                } catch (err) {
                    return done(err, null);
                }
            }
        )
    );

    // ==========================================
    // 3. PASSPORT SESSION SERIALIZATION
    // ==========================================
    // Maintained strictly as clean passthroughs since our multi-tenant API is entirely stateless (JWT-driven)
    passport.serializeUser((user, done) => {
        done(null, user);
    });

    passport.deserializeUser((obj, done) => {
        done(null, obj);
    });
};