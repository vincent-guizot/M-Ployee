const config = require("./env")(true);
module.exports = { development: config, test: config, production: config };
