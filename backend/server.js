
require("dotenv").config();

const config = require("./src/config/env");
const connectDB = require("./src/config/database");
const app = require("./src/app");
const { checkAuthConfig } = require("./src/utils/jwt");

const startServer = async () => {
    try {
        // Validate JWT configuration before starting the server
        checkAuthConfig();

        await connectDB();

        app.listen(config.port, () => {
            console.log(`Server running on port ${config.port}`);
            console.log(`Environment: ${config.nodeEnv}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();