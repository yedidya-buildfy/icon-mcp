#!/usr/bin/env node
import { saveUserConfig, saveProjectConfig } from "../src/lib/config.js";

const [,, cmd, arg] = process.argv;

if (cmd === "login") {
  if (!arg) {
    console.error("Missing <API_KEY>");
    process.exit(1);
  }
  saveUserConfig({ apiKey: arg });
  console.log("Saved API key to ~/.aicon/config.json");
} else if (cmd === "set-folder") {
  if (!arg) {
    console.error("Missing <PATH>");
    process.exit(1);
  }
  saveProjectConfig({ outputDir: arg });
  console.log(`Set project folder to ${arg}`);
} else {
  console.log("Usage: aicon login <API_KEY> | aicon set-folder <PATH>");
}