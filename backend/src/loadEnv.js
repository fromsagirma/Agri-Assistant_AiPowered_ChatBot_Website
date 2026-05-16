/**
 * Load .env from backend directory. Uses dotenv first, then fallbacks so
 * GEMINI_API_KEY is set reliably. Must be imported first in server.js.
 */
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cwd = process.cwd();
const envPathFromCwd = path.resolve(cwd, ".env");
const envPathFromFile = path.resolve(__dirname, "..", ".env");

if (fs.existsSync(envPathFromFile)) {
  dotenv.config({ path: envPathFromFile, override: true });
}

const envPath = fs.existsSync(envPathFromCwd) ? envPathFromCwd : envPathFromFile;

try {
  if (fs.existsSync(envPath)) {
    let buf = fs.readFileSync(envPath);
    let content = buf.toString("utf8");
    if (!content.includes("GEMINI_API_KEY")) content = buf.toString("utf16le");
    content = content.replace(/^\uFEFF/, "");
    const parsed = dotenv.parse(content);
    for (const [key, value] of Object.entries(parsed)) {
      const k = (key || "").trim();
      if (k) process.env[k] = (value == null ? "" : String(value)).trim();
    }
    if (!(process.env.GEMINI_API_KEY || "").trim()) {
      const lines = content.split(/\r?\n/);
      const keyWord = "GEMINI_API_KEY";
      for (const line of lines) {
        const trimmed = line.trim().replace(/^\uFEFF/, "");
        if (trimmed.startsWith("#")) continue;
        const ki = trimmed.indexOf(keyWord);
        if (ki === -1) continue;
        const afterKey = trimmed.slice(ki + keyWord.length);
        const eqi = afterKey.search(/\s*=\s*/);
        if (eqi === -1) continue;
        const valuePart = afterKey.slice(eqi).replace(/^\s*=\s*/, "");
        const value = valuePart.split("#")[0].trim();
        if (value) {
          process.env.GEMINI_API_KEY = value;
          break;
        }
      }
      if (!(process.env.GEMINI_API_KEY || "").trim()) {
        const m = content.match(/^\s*GEMINI_API_KEY\s*=\s*([^\r\n#]+)/m);
        if (m && m[1]) process.env.GEMINI_API_KEY = m[1].trim();
      }
      if (!(process.env.GEMINI_API_KEY || "").trim()) {
        let lastValue = null;
        for (const line of lines) {
          const idx = line.indexOf("GEMINI_API_KEY=");
          if (idx === -1) continue;
          const raw = line.slice(idx + "GEMINI_API_KEY=".length).split("#")[0].replace(/\r/g, "").trim();
          if (raw.length > 10) lastValue = raw;
        }
        if (lastValue) process.env.GEMINI_API_KEY = lastValue;
      }
      if (!(process.env.GEMINI_API_KEY || "").trim()) {
        const key = "GEMINI_API_KEY";
        let pos = 0;
        let lastValue = null;
        while (true) {
          const i = content.indexOf(key, pos);
          if (i === -1) break;
          const eq = content.indexOf("=", i + key.length);
          if (eq === -1) {
            pos = i + 1;
            continue;
          }
          let valueStart = eq + 1;
          while (valueStart < content.length && (content[valueStart] === " " || content[valueStart] === "\t")) valueStart++;
          let end = content.length;
          for (let j = valueStart; j < content.length; j++) {
            const c = content[j];
            if (c === "\n" || c === "\r" || c === "#") {
              end = j;
              break;
            }
          }
          const value = content.slice(valueStart, end).replace(/\r/g, "").trim();
          if (value.length > 10) lastValue = value;
          pos = i + 1;
        }
        if (lastValue) process.env.GEMINI_API_KEY = lastValue;
      }
    }
  }
} catch (_) {}

if (!(process.env.GEMINI_API_KEY || "").trim()) {
  for (const tryPath of [envPathFromFile, envPathFromCwd].filter(p => p !== envPath && fs.existsSync(p))) {
    if ((process.env.GEMINI_API_KEY || "").trim()) break;
    try {
      let buf = fs.readFileSync(tryPath);
      let content = buf.toString("utf8");
      if (!content.includes("GEMINI_API_KEY")) content = buf.toString("utf16le");
      content = content.replace(/^\uFEFF/, "");
      const key = "GEMINI_API_KEY";
      let lastValue = null;
      let pos = 0;
      while (true) {
        const i = content.indexOf(key, pos);
        if (i === -1) break;
        const eq = content.indexOf("=", i + key.length);
        if (eq === -1) {
          pos = i + 1;
          continue;
        }
        let valueStart = eq + 1;
        while (valueStart < content.length && (content[valueStart] === " " || content[valueStart] === "\t")) valueStart++;
        let end = content.length;
        for (let j = valueStart; j < content.length; j++) {
          const c = content[j];
          if (c === "\n" || c === "\r" || c === "#") {
            end = j;
            break;
          }
        }
        const value = content.slice(valueStart, end).replace(/\r/g, "").trim();
        if (value.length > 10) lastValue = value;
        pos = i + 1;
      }
      if (lastValue) {
        process.env.GEMINI_API_KEY = lastValue;
        break;
      }
    } catch (_) {}
  }
}

if (!(process.env.GEMINI_API_KEY || "").trim()) {
  console.warn("⚠️  GEMINI_API_KEY missing in backend/.env — semantic RAG embeddings will use keyword fallback.");
}



// Ensure Facebook OAuth vars are loaded from backend/.env (same file as GEMINI)
function readEnvValue(content, key) {
  const lines = content.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim().replace(/^\uFEFF/, "");
    if (trimmed.startsWith("#")) continue;
    if (!trimmed.startsWith(key)) continue;
    const afterKey = trimmed.slice(key.length).replace(/^\s*=\s*/, "");
    const value = afterKey.split("#")[0].replace(/\r/g, "").trim().replace(/^["']|["']$/g, "");
    if (value.length > 0) return value;
  }
  return null;
}
for (const tryPath of [envPathFromFile, envPathFromCwd].filter(p => fs.existsSync(p))) {
  try {
    let buf = fs.readFileSync(tryPath);
    let content = buf.toString("utf8");
    if (content.indexOf("FACEBOOK") === -1 && content.indexOf("FB_APP") === -1) content = buf.toString("utf16le");
    content = content.replace(/^\uFEFF/, "");
    if (!(process.env.FACEBOOK_APP_ID || process.env.FB_APP_ID || "").trim()) {
      const v = readEnvValue(content, "FACEBOOK_APP_ID") || readEnvValue(content, "FB_APP_ID");
      if (v) process.env.FACEBOOK_APP_ID = v;
    }
    if (!(process.env.FACEBOOK_APP_SECRET || process.env.FB_APP_SECRET || "").trim()) {
      const v = readEnvValue(content, "FACEBOOK_APP_SECRET") || readEnvValue(content, "FB_APP_SECRET");
      if (v) process.env.FACEBOOK_APP_SECRET = v;
    }
    if ((process.env.FACEBOOK_APP_ID || process.env.FB_APP_ID || "").trim()) break;
  } catch (_) {}
}
