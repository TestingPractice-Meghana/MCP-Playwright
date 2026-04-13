import { chromium } from "playwright";
import { z } from "zod";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

console.error("✅ MCP Playwright server starting...");

const server = new McpServer({
  name: "playwright-mcp",
  version: "1.0.0",
});

// 🔥 Launch ONE shared browser
const browser = await chromium.launch({ headless: true });


// ==========================
// TOOL 1: OPEN URL
// ==========================
server.tool(
  "open_url",
  {
    url: z.string()
  },
  async ({ url }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      await page.goto(url, { waitUntil: "domcontentloaded" });

      return {
        content: [
          {
            type: "text",
            text: `Opened ${url} successfully`
          }
        ]
      };
    } catch (err: any) {
      return {
        content: [
          {
            type: "text",
            text: `Error opening URL: ${err.message}`
          }
        ]
      };
    } finally {
      await context.close();
    }
  }
);


// ==========================
// TOOL 2: GET TITLE
// ==========================
server.tool(
  "get_title",
  {
    url: z.string()
  },
  async ({ url }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      await page.goto(url, { waitUntil: "domcontentloaded" });

      const title = await page.title();

      return {
        content: [
          {
            type: "text",
            text: `Title: ${title}`
          }
        ]
      };
    } catch (err: any) {
      return {
        content: [
          {
            type: "text",
            text: `Error getting title: ${err.message}`
          }
        ]
      };
    } finally {
      await context.close();
    }
  }
);

// ==========================
// CLEAN SHUTDOWN
// ==========================
process.on("SIGINT", async () => {
  console.error("🛑 Shutting down browser...");
  await browser.close();
  process.exit(0);
});


// ==========================
// START MCP SERVER
// ==========================
const transport = new StdioServerTransport();
await server.connect(transport);

console.error("✅ MCP Playwright server connected");