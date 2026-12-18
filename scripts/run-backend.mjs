#!/usr/bin/env node
/**
 * Cross-platform launcher for the FloodGuard Flask backend.
 * Uses the project virtual environment when present, otherwise falls back to
 * the Python interpreter available on PATH (python3 / python).
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = path.join(root, "backend");

export function resolveBackendPython(rootDir = root) {
  const venvCandidates =
    process.platform === "win32"
      ? [path.join(rootDir, "backend", ".venv", "Scripts", "python.exe")]
      : [path.join(rootDir, "backend", ".venv", "bin", "python")];
  for (const candidate of venvCandidates) {
    if (existsSync(candidate)) return { command: candidate, args: [] };
  }
  if (process.platform === "win32") {
    return { command: "python", args: [] };
  }
  return { command: "python3", args: [] };
}

export function spawnBackend({ stdio = "inherit", extraEnv = {} } = {}) {
  const { command, args } = resolveBackendPython();
  const child = spawn(command, [...args, "app.py"], {
    cwd: backendDir,
    stdio,
    env: {
      ...process.env,
      PYTHONUNBUFFERED: "1",
      ...extraEnv,
    },
  });
  return child;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const child = spawnBackend();
  child.on("error", (error) => {
    console.error(`[backend] Failed to start Python: ${error.message}`);
    console.error("[backend] Create backend/.venv and install backend/requirements.txt first (see README).");
    process.exitCode = 1;
  });
  child.on("exit", (code, signal) => {
    if (signal) process.kill(process.pid, signal);
    else process.exitCode = code ?? 0;
  });
  const forward = (signal) => {
    if (!child.killed) child.kill(signal);
  };
  process.on("SIGINT", () => forward("SIGINT"));
  process.on("SIGTERM", () => forward("SIGTERM"));
}
