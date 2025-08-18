import { z } from "zod";
import { ensureDir } from "../lib/storage.js";
import { saveProjectConfig } from "../lib/config.js";

export function setOutputFolderTool() {
  return [
    "set_output_folder",
    {
      title: "Set icon folder",
      description: "Set project icon folder (defaults to ./Aicon).",
      inputSchema: { path: z.string() }
    },
    async ({ path }: { path: string }) => {
      ensureDir(path);
      saveProjectConfig({ outputDir: path });
      const result = { ok: true, path };
      return {
        content: [{ type: "text" as const, text: JSON.stringify(result) }],
        structuredContent: result
      };
    }
  ] as const;
}