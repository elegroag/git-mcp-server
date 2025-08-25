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
  git_branch,
  git_fetch,
  git_pull,
  git_push,
  git_stash,
  git_merge,
  git_rebase,
  git_restore,
  git_rm,
  git_mv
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
  { description: "Muestra el estado del árbol de trabajo", inputSchema: { repo_path: z.string() } },
  async ({ repo_path }, _extra) => ok(await git_status(repo_path))
);

mcp.registerTool(
  "git_diff_unstaged",
  {
    description: "Muestra los cambios en el directorio de trabajo no aún confirmados",
    inputSchema: { repo_path: z.string(), context_lines: z.number().optional() },
  },
  async ({ repo_path, context_lines }, _extra) => ok(await git_diff_unstaged(repo_path, context_lines ?? 3))
);

mcp.registerTool(
  "git_diff_staged",
  {
    description: "Muestra los cambios que están confirmados para el próximo commit",
    inputSchema: { repo_path: z.string(), context_lines: z.number().optional() },
  },
  async ({ repo_path, context_lines }, _extra) => ok(await git_diff_staged(repo_path, context_lines ?? 3))
);

mcp.registerTool(
  "git_diff",
  {
    description: "Muestra las diferencias entre ramas o commits",
    inputSchema: { repo_path: z.string(), target: z.string(), context_lines: z.number().optional() },
  },
  async ({ repo_path, target, context_lines }, _extra) => ok(await git_diff(repo_path, target, context_lines ?? 3))
);

mcp.registerTool(
  "git_commit",
  {
    description: "Registra los cambios en el repositorio",
    inputSchema: { repo_path: z.string(), message: z.string() },
  },
  async ({ repo_path, message }, _extra) => ok(await git_commit(repo_path, message))
);

mcp.registerTool(
  "git_add",
  {
    description: "Agrega el contenido de los archivos al área de confirmación",
    inputSchema: { repo_path: z.string(), files: z.array(z.string()) },
  },
  async ({ repo_path, files }, _extra) => ok(await git_add(repo_path, files))
);

mcp.registerTool(
  "git_reset",
  {
    description: "Desmarca todos los cambios confirmados",
    inputSchema: { repo_path: z.string() },
  },
  async ({ repo_path }, _extra) => ok(await git_reset(repo_path))
);

mcp.registerTool(
  "git_log",
  {
    description: "Muestra los logs de los commits",
    inputSchema: { repo_path: z.string(), max_count: z.number().optional() },
  },
  async ({ repo_path, max_count }, _extra) => json(await git_log(repo_path, max_count ?? 10))
);

mcp.registerTool(
  "git_create_branch",
  {
    description: "Crea una nueva rama",
    inputSchema: { repo_path: z.string(), branch_name: z.string(), start_point: z.string().optional() },
  },
  async ({ repo_path, branch_name, start_point }, _extra) => ok(await git_create_branch(repo_path, branch_name, start_point))
);

mcp.registerTool(
  "git_checkout",
  {
    description: "Cambia a otra rama",
    inputSchema: { repo_path: z.string(), branch_name: z.string() },
  },
  async ({ repo_path, branch_name }, _extra) => ok(await git_checkout(repo_path, branch_name))
);

mcp.registerTool(
  "git_show",
  {
    description: "Muestra el contenido de un commit",
    inputSchema: { repo_path: z.string(), revision: z.string() },
  },
  async ({ repo_path, revision }, _extra) => ok(await git_show(repo_path, revision))
);

mcp.registerTool(
  "git_init",
  {
    description: "Inicializa un repositorio Git",
    inputSchema: { repo_path: z.string() },
  },
  async ({ repo_path }, _extra) => ok(await git_init(repo_path))
);

mcp.registerTool(
  "git_branch",
  {
    description: "Lista las ramas",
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

// Nuevas herramientas: fetch, pull, push
mcp.registerTool(
  "git_fetch",
  {
    description: "Descarga objetos y referencias de otro repositorio",
    inputSchema: {
      repo_path: z.string(),
      remote: z.string().optional(),
      refspec: z.string().optional(),
    },
  },
  async ({ repo_path, remote, refspec }, _extra) => ok(await git_fetch(repo_path, remote, refspec))
);

mcp.registerTool(
  "git_pull",
  {
    description: "Descarga y integra con otro repositorio o rama local",
    inputSchema: {
      repo_path: z.string(),
      remote: z.string().optional(),
      branch: z.string().optional(),
      rebase: z.boolean().optional(),
    },
  },
  async ({ repo_path, remote, branch, rebase }, _extra) => ok(await git_pull(repo_path, remote, branch, rebase))
);

mcp.registerTool(
  "git_push",
  {
    description: "Actualiza referencias remotas junto con objetos asociados",
    inputSchema: {
      repo_path: z.string(),
      remote: z.string().optional(),
      branch: z.string().optional(),
      set_upstream: z.boolean().optional(),
      force: z.boolean().optional(),
    },
  },
  async ({ repo_path, remote, branch, set_upstream, force }, _extra) =>
    ok(await git_push(repo_path, remote, branch, set_upstream, force))
);

// Segundo lote: stash, merge, rebase, restore, rm, mv
mcp.registerTool(
  "git_stash",
  {
    description: "Guarda los cambios en un directorio de trabajo sucio",
    inputSchema: {
      repo_path: z.string(),
      action: z.enum(["save", "list", "apply", "pop", "drop"]),
      message: z.string().optional(),
      stash_ref: z.string().optional(),
    },
  },
  async ({ repo_path, action, message, stash_ref }, _extra) => ok(await git_stash(repo_path, action, message, stash_ref))
);

mcp.registerTool(
  "git_merge",
  {
    description: "Une dos o más historias de desarrollo o ramas",
    inputSchema: {
      repo_path: z.string(),
      target: z.string(),
      no_ff: z.boolean().optional(),
      commit_msg: z.string().optional(),
    },
  },
  async ({ repo_path, target, no_ff, commit_msg }, _extra) => ok(await git_merge(repo_path, target, no_ff, commit_msg))
);

mcp.registerTool(
  "git_rebase",
  {
    description: "Reaplica los commits sobre otra base tip",
    inputSchema: {
      repo_path: z.string(),
      onto: z.string().optional(),
      interactive: z.boolean().optional(),
      action: z.enum(["start", "continue", "abort"]).optional(),
    },
  },
  async ({ repo_path, onto, interactive, action }, _extra) => ok(await git_rebase(repo_path, onto, interactive, action ?? "start"))
);

mcp.registerTool(
  "git_restore",
  {
    description: "Restaura archivos del árbol de trabajo",
    inputSchema: {
      repo_path: z.string(),
      paths: z.array(z.string()),
      staged: z.boolean().optional(),
      source: z.string().optional(),
    },
  },
  async ({ repo_path, paths, staged, source }, _extra) => ok(await git_restore(repo_path, paths, staged, source))
);

mcp.registerTool(
  "git_rm",
  {
    description: "Elimina archivos del árbol de trabajo y del índice",
    inputSchema: {
      repo_path: z.string(),
      paths: z.array(z.string()),
      cached: z.boolean().optional(),
      force: z.boolean().optional(),
    },
  },
  async ({ repo_path, paths, cached, force }, _extra) => ok(await git_rm(repo_path, paths, cached, force))
);

mcp.registerTool(
  "git_mv",
  {
    description: "Mueve o renombra un archivo, un directorio o un enlace simbólico",
    inputSchema: {
      repo_path: z.string(),
      from: z.string(),
      to: z.string(),
    },
  },
  async ({ repo_path, from, to }, _extra) => ok(await git_mv(repo_path, from, to))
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
