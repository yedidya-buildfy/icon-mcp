import fs from "node:fs";
import path from "node:path";

export function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function toSafeFileName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9-_\.]/g, "-").replace(/--+/g, "-");
}

export function writeBase64File(dir: string, filename: string, base64: string) {
  ensureDir(dir);
  const full = path.join(dir, filename);
  const bytes = Buffer.from(base64, "base64");
  fs.writeFileSync(full, bytes);
  return full;
}