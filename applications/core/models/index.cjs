"use strict";
const Sequelize = require("sequelize");
const { resolveConfig } = require("../config/config.cjs");

const cfg = resolveConfig(false);
const sequelize = new Sequelize(cfg);

module.exports = { sequelize, Sequelize };
