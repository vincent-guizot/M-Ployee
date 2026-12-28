const bcrypt = require("bcryptjs");

function getRounds() {
  const parsed = Number(process.env.BCRYPT_ROUNDS || 10);
  return Number.isInteger(parsed) && parsed >= 4 && parsed <= 15 ? parsed : 10;
}

async function hash(password) {
  return bcrypt.hash(password, getRounds());
}

async function verify(password, stored) {
  if (!stored || typeof stored !== "string" || !stored.startsWith("$2")) {
    return false;
  }
  return bcrypt.compare(password, stored);
}

module.exports = { hash, verify, getRounds };
