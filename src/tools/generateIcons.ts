import { z } from "zod";
import { loadConfig } from "../lib/config.js";
import { writeBase64File, toSafeFileName } from "../lib/storage.js";

export function generateIconsTool(client: any) {
  return [
    "generate_icons",
    {
      title: "Generate custom icon",
      description: "Generate custom icons using AI and save to ./Aicon.",
      inputSchema: {
        subject: z.string(),
        context: z.string().optional(),
        style: z.string().optional(),
        colors: z.string().optional(),
        background: z.string().optional(),
        name_hint: z.string().optional()
      }
    },
    async (input: any) => {
      const { outputDir } = loadConfig();
      const data = await client.generateIcon(input);
      
      if (data.success && data.icon?.svg) {
        // Save the SVG content to file
        const filename = toSafeFileName(`${input.name_hint || input.subject || 'generated'}.svg`);
        // Convert SVG string to base64
        const base64 = Buffer.from(data.icon.svg, 'utf8').toString('base64');
        const saved = writeBase64File(outputDir!, filename, base64);
        
        const result = { 
          ...data, 
          saved_to: saved,
          icon: {
            ...data.icon,
            local_path: saved
          }
        };
        
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
          structuredContent: result
        };
      }
      
      return {
        content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
        structuredContent: data
      };
    }
  ] as const;
}