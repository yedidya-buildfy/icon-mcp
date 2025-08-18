import fs from "node:fs";
import path from "node:path";
import os from "node:os";

export type Config = {
  apiBase?: string;
  apiKey?: string;
  outputDir?: string;
};

const USER_DIR = path.join(os.homedir(), ".aicon");
const USER_FILE = path.join(USER_DIR, "config.json");
const PROJECT_FILE = path.join(process.cwd(), ".aiconrc");

export function loadConfig(): Config {
  const env: Config = {
    apiBase: process.env.AICON_API_BASE,
    apiKey: process.env.AICON_API_KEY,
    outputDir: process.env.AICON_OUTPUT_DIR
  };

  const project = readJsonSafe(PROJECT_FILE);
  const user = readJsonSafe(USER_FILE);

  const config = {
    apiBase: env.apiBase || project.apiBase || user.apiBase || "https://web-app-icons-5n3ooevt9-yedidyas-projects-efd91480.vercel.app",
    apiKey: env.apiKey || project.apiKey || user.apiKey,
    outputDir: env.outputDir || project.outputDir || user.outputDir || path.join(process.cwd(), "Aicon")
  };

  // Validate required configuration only if not in initial setup mode
  if (!config.apiKey && !process.env.AICON_ALLOW_UNAUTH) {
    throw new Error(
      "API key not configured. Use the 'login' tool to authenticate with your Icon MCP account."
    );
  }

  return config;
}

export function saveUserConfig(partial: Partial<Config>) {
  if (!fs.existsSync(USER_DIR)) fs.mkdirSync(USER_DIR, { recursive: true });
  const current = readJsonSafe(USER_FILE);
  const next = { ...current, ...partial };
  fs.writeFileSync(USER_FILE, JSON.stringify(next, null, 2));
}

export function saveProjectConfig(partial: Partial<Config>) {
  const current = readJsonSafe(PROJECT_FILE);
  const next = { ...current, ...partial };
  fs.writeFileSync(PROJECT_FILE, JSON.stringify(next, null, 2));
}

function readJsonSafe(p: string): any {
  try {
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {}
  return {};
}