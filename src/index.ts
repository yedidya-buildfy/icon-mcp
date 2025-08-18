import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./lib/config.js";
import { ApiClient } from "./lib/client.js";
import { loginTool } from "./tools/login.js";
import { whoamiTool } from "./tools/whoami.js";
import { setOutputFolderTool } from "./tools/setOutputFolder.js";
import { searchIconsTool } from "./tools/searchIcons.js";
import { fetchIconsTool } from "./tools/fetchIcons.js";
import { generateIconsTool } from "./tools/generateIcons.js";
import { ensureDir } from "./lib/storage.js";

async function main() {
  const server = new McpServer({ name: "aicon-mcp", version: "0.4.0" });

  // Always register login tool (works without API key)
  server.registerTool(...loginTool());

  try {
    const cfg = loadConfig();
    ensureDir(cfg.outputDir!);
    const client = new ApiClient(cfg.apiBase!, cfg.apiKey);

    // Register authenticated tools
    server.registerTool(...whoamiTool(client));
    server.registerTool(...setOutputFolderTool());
    server.registerTool(...searchIconsTool(client));
    server.registerTool(...generateIconsTool(client));
    server.registerTool(...fetchIconsTool(client));
  } catch (configError) {
    console.log("⚠️  No API key configured. Use 'login' tool to authenticate.");
    console.log("   Only the login tool is available until you authenticate.");
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});