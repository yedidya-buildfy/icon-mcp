import { z } from "zod";

export function searchIconsTool(client: any) {
  return [
    "search_icons",
    {
      title: "Search icons",
      description: "Search icons by query/style/source.",
      inputSchema: {
        query: z.string(),
        library: z.string().optional(),
        style: z.string().optional(),
        count: z.number().int().min(1).max(100).optional()
      }
    },
    async (input: any) => {
      const data = await client.searchIcons(input);
      return {
        content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
        structuredContent: data
      };
    }
  ] as const;
}