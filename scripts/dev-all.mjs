#!/usr/bin/env node
/**
 * Runs the Flask backend and `next dev` together on Windows, macOS and Linux.
 * No extra dependency (no concurrently) is required.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnBackend } from "./run-backend.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const backend = spawnBackend();

const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
const frontend = spawn(process.execPath, [nextBin, "dev"], {
  cwd: root,
  stdio: "inherit",
  env: process.env,
});

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of [backend, frontend]) {
    if (!child.killed) {
      try {
        child.kill();
      } catch {
        // Ignore already-exited processes.
      }
    }
  }
  process.exitCode = code;
}

backend.on("error", (error) => {
  console.error(`[dev:all] Failed to start backend: ${error.message}`);
  shutdown(1);
});
frontend.on("error", (error) => {
  console.error(`[dev:all] Failed to start Next.js: ${error.message}`);
  shutdown(1);
});

// If either process exits unexpectedly, stop the other so no orphan stays behind.
backend.on("exit", (code) => {
  if (!shuttingDown) {
    console.error(`[dev:all] Backend exited with code ${code ?? 1}; stopping frontend.`);
    shutdown(code ?? 1);
  }
});
frontend.on("exit", (code) => {
  if (!shuttingDown) {
    console.error(`[dev:all] Next.js exited with code ${code ?? 1}; stopping backend.`);
    shutdown(code ?? 1);
  }
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => shutdown(0));
}
