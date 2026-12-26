require("dotenv").config();

const PORT = Number(process.env.PORT || 8080);

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    throw new Error("Invalid PORT configuration");
}

module.exports = {
    port: PORT,
    nodeEnv: process.env.NODE_ENV || "development"
};