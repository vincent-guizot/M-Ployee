const { scrypt, randomBytes, timingSafeEqual } = require("node:crypto");
const derive = require("node:util").promisify(scrypt);
async function hash(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt, 64);
  return salt + ":" + key.toString("hex");
}
async function verify(password, stored) {
  const [salt, digest] = (stored || "invalid:").split(":");
  const key = await derive(password, salt, 64);
  const expected = Buffer.from(digest, "hex");
  return key.length === expected.length && timingSafeEqual(key, expected);
}
module.exports = { hash, verify };
