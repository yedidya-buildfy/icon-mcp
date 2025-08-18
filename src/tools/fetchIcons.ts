import { z } from "zod";
import { loadConfig } from "../lib/config.js";
import { writeBase64File, toSafeFileName } from "../lib/storage.js";

export function fetchIconsTool(client: any) {
  return [
    "fetch_icons",
    {
      title: "Fetch icon",
      description: "Download a single icon and save to ./Aicon.",
      inputSchema: {
        id: z.string(),
        type: z.string(),
        format: z.string().optional(),
        name_hint: z.string().optional(),
        size: z.number().int().optional()
      }
    },
    async (input: any) => {
      const { outputDir } = loadConfig();
      const base64 = await client.fetchIconBinary(input);
      const filename = toSafeFileName(`${input.name_hint || input.id}.${input.format || "svg"}`);
      const saved = writeBase64File(outputDir!, filename, base64);
      const result = { saved_to: saved };
      return {
        content: [{ type: "text" as const, text: JSON.stringify(result) }],
        structuredContent: result
      };
    }
  ] as const;
}