const express = require("express");
const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const AppError = require("./utils/AppError");
const errorHandler = require("./middlewares/error.middleware");

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
    res.send("AI Technical Hiring Backend is running");
});

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);

app.use((req, res, next) => {
    next(new AppError("Route not found", 404));
});

app.use(errorHandler);

module.exports = app;