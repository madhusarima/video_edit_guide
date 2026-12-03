// Locks the Supabase address and key with the install password and writes renderer/config.enc.json.
// The app then needs only the password on first start; nobody has to type the address or key.
//
// Usage:  npm run seal -- <supabase-url> <anon-key> <password>
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const [url, key, password] = process.argv.slice(2);
if (!url || !key || !password) {
  console.error("Usage: npm run seal -- <supabase-url> <anon-key> <password>");
  process.exit(1);
}
const salt = crypto.randomBytes(16);
const iv = crypto.randomBytes(12);
const k = crypto.pbkdf2Sync(password, salt, 200000, 32, "sha256");
const cipher = crypto.createCipheriv("aes-256-gcm", k, iv);
const ct = Buffer.concat([cipher.update(JSON.stringify({ url, key }), "utf8"), cipher.final()]);
const data = Buffer.concat([ct, cipher.getAuthTag()]); // WebCrypto expects the tag at the end
const out = { v: 1, salt: salt.toString("base64"), iv: iv.toString("base64"), data: data.toString("base64") };
const file = path.join(__dirname, "..", "renderer", "config.enc.json");
fs.writeFileSync(file, JSON.stringify(out, null, 2));
console.log("Wrote", file);
