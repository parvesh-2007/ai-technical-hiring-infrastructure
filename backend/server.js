const config = require("./src/config/env");
const app = require("./src/app");

app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
    console.log(`Environment: ${config.nodeEnv}`);
});

console.log("Development mode active");