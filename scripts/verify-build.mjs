import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

// 1. Validate JSON data stores
for (const file of fs.readdirSync(path.join(ROOT, "data"))) {
  if (!file.endsWith(".json")) continue;
  const raw = fs.readFileSync(path.join(ROOT, "data", file), "utf8");
  JSON.parse(raw);
}
console.log("OK: All JSON stores valid");

// 2. Validate HTML files & local assets
const htmlFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"));
assert(htmlFiles.length >= 14, "Expected at least 14 HTML pages");
for (const hf of htmlFiles) {
  const txt = fs.readFileSync(path.join(ROOT, hf), "utf8");
  assert(txt.includes('name="viewport"'), `Missing viewport in ${hf}`);
  assert(!txt.includes("tph-preloader-flight") && !txt.includes("PREPARING YOUR JOURNEY"), `Orphaned old preloader markup found in ${hf}`);
  for (const m of txt.matchAll(/(?:href|src)="(assets\/[^"]+)"/g)) {
    const assetPath = path.join(ROOT, m[1].split("?")[0]);
    assert(fs.existsSync(assetPath), `Missing asset ${m[1]} referenced in ${hf}`);
  }
}
console.log(`OK: All ${htmlFiles.length} HTML pages & assets verified`);

// 3. Ensure no PHP files remain in Vercel api/ and no secret keys in assets/js
const apiFiles = fs.readdirSync(path.join(ROOT, "api"));
assert(!apiFiles.some((f) => f.endsWith(".php")), "Remove .php files from api/ before Vercel deploy");
for (const jsFile of fs.readdirSync(path.join(ROOT, "assets", "js"))) {
  if (!jsFile.endsWith(".js")) continue;
  const jsTxt = fs.readFileSync(path.join(ROOT, "assets", "js", jsFile), "utf8");
  assert(!/MONGODB_URI|CLOUDINARY_API_SECRET|ADMIN_PASSWORD|SMTP_PASS|RESEND_API_KEY|CALLMEBOT_APIKEY|WHATSAPP_CLOUD_TOKEN/.test(jsTxt), `Secret reference leaked in ${jsFile}`);
}
console.log("OK: Serverless api/ structure & frontend secret hygiene verified");
