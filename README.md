# mcp-server-git

Servidor MCP (Model Context Protocol) para interactuar con repositorios **Git** locales vía **SSE** y **stdio** (MCP Studio).

## Requisitos

- Node.js >= 18
- Git instalado y en PATH

## Instalación

```bash
# Recomendado
pnpm install
pnpm run build
pnpm start

# Desarrollo (SSE)
pnpm dev

# Desarrollo (stdio para MCP Studio)
pnpm dev:stdio
```

## Ejecución y transporte

### SSE (HTTP)

- Desarrollo: `pnpm dev`
- Producción: `pnpm run build && pnpm start`
- Health: `GET http://localhost:5544/health`
- SSE endpoint: `http://localhost:5544/sse`

### stdio (MCP Studio)

- Desarrollo: `pnpm dev:stdio`
- Producción: `pnpm run build && pnpm start:stdio`
- En MCP Studio, configura el comando del servidor para ejecutarse por stdio (por ejemplo, `pnpm dev:stdio`).

### Variables de entorno

- `PORT` (por defecto: 5544)
- `SSE_PATH` (por defecto: `/sse`)
- `MCP_TRANSPORT` puede ser `stdio` o `sse`. Si es `stdio`, se usa transporte stdio.
- `USE_STDIO` si es `true` o `1`, fuerza modo stdio.

## Conexión desde un cliente MCP (SSE)

Ejemplos dependen del cliente. En general, configura un endpoint SSE:

Transport: SSE

URL: `http://localhost:5544/sse`

Nombre: `mcp-server-git`

## Herramientas

- git_status(repo_path)
- git_diff_unstaged(repo_path, context_lines=3)
- git_diff_staged(repo_path, context_lines=3)
- git_diff(repo_path, target, context_lines=3)
- git_add(repo_path, files[])
- git_reset(repo_path)
- git_commit(repo_path, message)
- git_log(repo_path, max_count=10) → JSON con {hash, author, date, message}[]
- git_create_branch(repo_path, branch_name, start_point?)
- git_checkout(repo_path, branch_name)
- git_show(repo_path, revision)
- git_init(repo_path)
- git_branch(repo_path, branch_type: "local"|"remote"|"all", contains?, not_contains?)

## Notas

- repo_path debe existir (para git_init, debe ser directorio).
- Salidas largas (diff/log) están limitadas por maxBuffer (10MB por defecto).