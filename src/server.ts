import http from "http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

import {
  git_status,
  git_diff_unstaged,
  git_diff_staged,
  git_diff,
  git_commit,
  git_add,
  git_reset,
  git_log,
  git_create_branch,
  git_checkout,
  git_show,
  git_init,
  git_branch
} from "./git.js";

const PORT = Number(process.env.PORT || 5544);
const SSE_PATH = process.env.SSE_PATH || "/sse";
const USE_STDIO =
  process.env.MCP_TRANSPORT === "stdio" ||
  process.argv.includes("--stdio") ||
  (/^(1|true)$/i).test(process.env.USE_STDIO ?? "");

// Instancia del servidor MCP
const mcp = new McpServer(
  {
    name: "mcp-server-git",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {}, // vamos a registrar herramientas abajo
    },
  }
);

// Helper para empaquetar resultados de herramienta MCP
function ok(text: string): CallToolResult {
  return { content: [{ type: "text" as const, text }] };
}
function json(obj: unknown): CallToolResult {
  return { content: [{ type: "text" as const, text: JSON.stringify(obj, null, 2) }] };
}

// Registro de herramientas
mcp.registerTool(
  "git_status",
  { description: "Shows the working tree status", inputSchema: { repo_path: z.string() } },
  async ({ repo_path }, _extra) => ok(await git_status(repo_path))
);

mcp.registerTool(
  "git_diff_unstaged",
  {
    description: "Shows changes in working directory not yet staged",
    inputSchema: { repo_path: z.string(), context_lines: z.number().optional() },
  },
  async ({ repo_path, context_lines }, _extra) => ok(await git_diff_unstaged(repo_path, context_lines ?? 3))
);

mcp.registerTool(
  "git_diff_staged",
  {
    description: "Shows changes that are staged for commit",
    inputSchema: { repo_path: z.string(), context_lines: z.number().optional() },
  },
  async ({ repo_path, context_lines }, _extra) => ok(await git_diff_staged(repo_path, context_lines ?? 3))
);

mcp.registerTool(
  "git_diff",
  {
    description: "Shows differences between branches or commits",
    inputSchema: { repo_path: z.string(), target: z.string(), context_lines: z.number().optional() },
  },
  async ({ repo_path, target, context_lines }, _extra) => ok(await git_diff(repo_path, target, context_lines ?? 3))
);

mcp.registerTool(
  "git_commit",
  {
    description: "Records changes to the repository",
    inputSchema: { repo_path: z.string(), message: z.string() },
  },
  async ({ repo_path, message }, _extra) => ok(await git_commit(repo_path, message))
);

mcp.registerTool(
  "git_add",
  {
    description: "Adds file contents to the staging area",
    inputSchema: { repo_path: z.string(), files: z.array(z.string()) },
  },
  async ({ repo_path, files }, _extra) => ok(await git_add(repo_path, files))
);

mcp.registerTool(
  "git_reset",
  {
    description: "Unstages all staged changes",
    inputSchema: { repo_path: z.string() },
  },
  async ({ repo_path }, _extra) => ok(await git_reset(repo_path))
);

mcp.registerTool(
  "git_log",
  {
    description: "Shows the commit logs",
    inputSchema: { repo_path: z.string(), max_count: z.number().optional() },
  },
  async ({ repo_path, max_count }, _extra) => json(await git_log(repo_path, max_count ?? 10))
);

mcp.registerTool(
  "git_create_branch",
  {
    description: "Creates a new branch",
    inputSchema: { repo_path: z.string(), branch_name: z.string(), start_point: z.string().optional() },
  },
  async ({ repo_path, branch_name, start_point }, _extra) => ok(await git_create_branch(repo_path, branch_name, start_point))
);

mcp.registerTool(
  "git_checkout",
  {
    description: "Switches branches",
    inputSchema: { repo_path: z.string(), branch_name: z.string() },
  },
  async ({ repo_path, branch_name }, _extra) => ok(await git_checkout(repo_path, branch_name))
);

mcp.registerTool(
  "git_show",
  {
    description: "Shows the contents of a commit",
    inputSchema: { repo_path: z.string(), revision: z.string() },
  },
  async ({ repo_path, revision }, _extra) => ok(await git_show(repo_path, revision))
);

mcp.registerTool(
  "git_init",
  {
    description: "Initializes a Git repository",
    inputSchema: { repo_path: z.string() },
  },
  async ({ repo_path }, _extra) => ok(await git_init(repo_path))
);

mcp.registerTool(
  "git_branch",
  {
    description: "List Git branches",
    inputSchema: {
      repo_path: z.string(),
      branch_type: z.enum(["local", "remote", "all"]),
      contains: z.string().optional(),
      not_contains: z.string().optional(),
    },
  },
  async ({ repo_path, branch_type, contains, not_contains }, _extra) =>
    ok(await git_branch(repo_path, branch_type, contains, not_contains))
);

// Arranque: stdio (para Studio) o SSE (HTTP)
(async () => {
  if (USE_STDIO) {
    // Transporte por stdio para MCP Studio
    const transport = new StdioServerTransport();
    await mcp.connect(transport);
    return;
  }

  // Servidor HTTP + transporte SSE
  const httpServer = http.createServer(async (req, res) => {
    if (!req.url) {
      res.statusCode = 400;
      res.end("Bad Request");
      return;
    }

    if (req.method === "GET" && new URL(req.url, `http://${req.headers.host}`).pathname === SSE_PATH) {
      // Conectar transporte SSE (SDK >= 1.17: endpoint + response)
      const transport = new SSEServerTransport(SSE_PATH, res);
      await mcp.connect(transport); // Maneja handshake + sesión
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/health")) {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, name: "mcp-server-git", sse_path: SSE_PATH }));
      return;
    }

    res.statusCode = 404;
    res.end("Not Found");
  });

  httpServer.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`mcp-server-git SSE escuchando en http://localhost:${PORT}${SSE_PATH}`);
  });
})().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("Error al iniciar el servidor:", err);
  process.exit(1);
});
