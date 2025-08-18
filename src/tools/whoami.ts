export function whoamiTool(client: any) {
  return [
    "whoami",
    {
      title: "Account status",
      description: "Check subscription/usage"
    },
    async () => {
      const data = await client.getMe();
      return {
        content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
        structuredContent: data
      };
    }
  ] as const;
}