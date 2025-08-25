import { execFile } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";

const execFileAsync = promisify(execFile);

function ensureRepoPath(repoPath: string) {
  if (!repoPath) throw new Error("repo_path es requerido");
  const abs = path.resolve(repoPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`La ruta no existe: ${abs}`);
  }
  return abs;
}

async function runGit(repoPath: string, args: string[]) {
  const cwd = ensureRepoPath(repoPath);
  try {
    const { stdout, stderr } = await execFileAsync("git", args, { cwd, maxBuffer: 10 * 1024 * 1024 });
    if (stderr && stderr.trim().length > 0) {
      // git a veces escribe warnings en stderr que no son errores; no abortamos por stderr.
    }
    return stdout;
  } catch (err: any) {
    const msg = err?.stderr?.toString?.() || err?.message || String(err);
    throw new Error(`Error ejecutando git ${args.join(" ")}: ${msg}`);
  }
}

export async function git_status(repo_path: string) {
  // Estado en formato corto y también rama actual
  const branch = (await runGit(repo_path, ["rev-parse", "--abbrev-ref", "HEAD"])).trim();
  const status = await runGit(repo_path, ["status", "--porcelain=v1", "--branch", "--untracked-files=all"]);
  return `Rama: ${branch}\n${status}`;
}

export async function git_diff_unstaged(repo_path: string, context_lines = 3) {
  return await runGit(repo_path, ["diff", `-U${context_lines}`]);
}

export async function git_diff_staged(repo_path: string, context_lines = 3) {
  return await runGit(repo_path, ["diff", "--cached", `-U${context_lines}`]);
}

export async function git_diff(repo_path: string, target: string, context_lines = 3) {
  if (!target) throw new Error("target es requerido");
  return await runGit(repo_path, ["diff", target, `-U${context_lines}`]);
}

export async function git_add(repo_path: string, files: string[]) {
  if (!Array.isArray(files) || files.length === 0) throw new Error("files debe ser un array con al menos un elemento");
  await runGit(repo_path, ["add", ...files]);
  return `Staged: ${files.join(", ")}`;
}

export async function git_reset(repo_path: string) {
  await runGit(repo_path, ["reset"]);
  return "Todos los cambios staged han sido des-staged (git reset).";
}

export async function git_commit(repo_path: string, message: string) {
  if (!message) throw new Error("message es requerido");
  await runGit(repo_path, ["commit", "-m", message]);
  const hash = (await runGit(repo_path, ["rev-parse", "HEAD"])).trim();
  return `Commit creado: ${hash}`;
}

export type LogEntry = { hash: string; author: string; date: string; message: string };

export async function git_log(repo_path: string, max_count = 10): Promise<LogEntry[]> {
  const format = "%H%x1f%an%x1f%ad%x1f%s%x1e";
  const out = await runGit(repo_path, ["log", `--max-count=${max_count}`, `--date=iso-strict`, `--pretty=format:${format}`]);
  const records = out.split("\x1e").filter(Boolean);
  return records.map((rec) => {
    const [hash, author, date, message] = rec.split("\x1f");
    return { hash, author, date, message };
  });
}

export async function git_create_branch(repo_path: string, branch_name: string, start_point?: string) {
  if (!branch_name) throw new Error("branch_name es requerido");
  const args = ["branch", branch_name];
  if (start_point) args.push(start_point);
  await runGit(repo_path, args);
  return `Branch creada: ${branch_name}${start_point ? ` desde ${start_point}` : ""}`;
}

export async function git_checkout(repo_path: string, branch_name: string) {
  if (!branch_name) throw new Error("branch_name es requerido");
  await runGit(repo_path, ["checkout", branch_name]);
  return `Cambiado a branch: ${branch_name}`;
}

export async function git_show(repo_path: string, revision: string) {
  if (!revision) throw new Error("revision es requerido");
  return await runGit(repo_path, ["show", revision]);
}

export async function git_init(repo_path: string) {
  const abs = ensureRepoPath(repo_path);
  const stat = fs.statSync(abs);
  if (!stat.isDirectory()) throw new Error("repo_path debe ser un directorio");
  await runGit(repo_path, ["init"]);
  return `Repositorio inicializado en ${abs}`;
}

export async function git_branch(
  repo_path: string,
  branch_type: "local" | "remote" | "all",
  contains?: string,
  not_contains?: string
) {
  const args = ["branch"];
  if (branch_type === "remote") args.push("-r");
  else if (branch_type === "all") args.push("-a");
  // Solo añadimos flags si se especifican explícitamente
  if (contains) args.push("--contains", contains);
  if (not_contains) args.push("--no-contains", not_contains);
  const out = await runGit(repo_path, args);
  // Limpiamos marcadores como "* " de la línea actual
  return out
    .split("\n")
    .map((l) => l.trim().replace(/^\*\s+/, ""))
    .filter((l) => l.length > 0)
    .join("\n");
}
