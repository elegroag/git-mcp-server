# mcp-server-git

Servidor MCP (Model Context Protocol) para interactuar con repositorios **Git** locales vía **SSE**.

## Requisitos

- Node.js >= 18
- Git instalado y en PATH

## Instalación

```bash
npm install
npm run build
npm start
# o en desarrollo:
npm run dev
```

## Por defecto escucha en `http://localhost:5544/sse`. Puedes cambiar:

- PORT (p.ej. PORT=8080)
- SSE_PATH (p.ej. /mcp)

## Conexión desde un cliente MCP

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