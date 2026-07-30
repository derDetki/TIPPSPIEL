#!/usr/bin/env node
/**
 * Verify all message locale files have identical key sets to de.json
 * and flag values identical to English (likely untranslated).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const messagesDir = path.join(__dirname, "..", "messages");

const ALLOWED_ENGLISH = new Set([
  "CL Tippspiel",
  "Chat",
  "Email",
  "E-mail",
  "Dashboard",
  "Admin",
  "Specials",
  "Booster",
  "⚡ Boost",
  "🍺",
  "🥤",
  "🍬",
  "📷",
  "KO",
  "Pts",
  "pts",
]);

function flatten(obj, prefix = "") {
  /** @type {Record<string, string>} */
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      Object.assign(out, flatten(v, p));
    } else {
      out[p] = String(v);
    }
  }
  return out;
}

const de = JSON.parse(fs.readFileSync(path.join(messagesDir, "de.json"), "utf8"));
const en = JSON.parse(fs.readFileSync(path.join(messagesDir, "en.json"), "utf8"));
const deFlat = flatten(de);
const enFlat = flatten(en);
const deKeys = Object.keys(deFlat).sort();

const locales = [
  "de",
  "en",
  "es",
  "it",
  "fr",
  "hr",
  "bs",
  "sr-Cyrl",
  "tr",
];

let failed = false;

console.log("=== Locale key structure check (reference: de.json) ===\n");
console.log(`Reference keys: ${deKeys.length}\n`);

for (const locale of locales) {
  const file = path.join(messagesDir, `${locale}.json`);
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  const flat = flatten(data);
  const keys = Object.keys(flat).sort();

  const missing = deKeys.filter((k) => !(k in flat));
  const extra = keys.filter((k) => !(k in deFlat));

  console.log(`--- ${locale}.json ---`);
  if (missing.length === 0 && extra.length === 0) {
    console.log(`  Keys: ${keys.length} ✓`);
  } else {
    failed = true;
    console.log(`  Keys: ${keys.length} ✗`);
    if (missing.length) console.log(`  Missing (${missing.length}):`, missing);
    if (extra.length) console.log(`  Extra (${extra.length}):`, extra);
  }

  if (locale === "de" || locale === "en") {
    console.log("");
    continue;
  }

  const englishMatches = [];
  for (const key of deKeys) {
    const val = flat[key];
    const enVal = enFlat[key];
    if (val === enVal && !ALLOWED_ENGLISH.has(val)) {
      englishMatches.push({ key, value: val });
    }
  }

  if (englishMatches.length === 0) {
    console.log("  English leftovers: none ✓");
  } else {
    failed = true;
    console.log(`  English leftovers (${englishMatches.length}):`);
    for (const { key, value } of englishMatches) {
      const preview =
        value.length > 60 ? value.slice(0, 57) + "…" : value;
      console.log(`    ${key}: "${preview}"`);
    }
  }
  console.log("");
}

if (failed) {
  console.log("VERIFICATION FAILED");
  process.exit(1);
} else {
  console.log("VERIFICATION PASSED — all locales complete");
}
