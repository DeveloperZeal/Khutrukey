// One launcher for the whole project, no extra dependencies.
//   npm run setup   install backend + frontend packages
//   npm run dev     start backend (5050) and frontend (5173) together
//   npm run start   same, but the frontend is built and served by `vite preview`
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2] || "dev";
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const useShell = process.platform === "win32"; // .cmd files need a shell on Windows

const dirs = { backend: path.join(root, "backend"), frontend: path.join(root, "frontend") };

function run(cwd, args, options = {}) {
  return spawn(npm, args, { cwd, shell: useShell, stdio: ["ignore", "pipe", "pipe"], ...options });
}

function installIfNeeded(force = false) {
  for (const [name, cwd] of Object.entries(dirs)) {
    if (!force && fs.existsSync(path.join(cwd, "node_modules"))) continue;
    console.log(`\n[setup] installing ${name} packages...`);
    const result = spawnSync(npm, ["install", "--no-audit", "--no-fund"], { cwd, shell: useShell, stdio: "inherit" });
    if (result.status !== 0) {
      console.error(`\n[setup] npm install failed in ${name}/`);
      process.exit(result.status || 1);
    }
  }
}

function ensureEnvFiles() {
  const pairs = [
    [path.join(dirs.backend, ".env.example"), path.join(dirs.backend, ".env")],
    [path.join(dirs.frontend, ".env.example"), path.join(dirs.frontend, ".env")],
  ];
  for (const [example, target] of pairs) {
    if (!fs.existsSync(target) && fs.existsSync(example)) {
      fs.copyFileSync(example, target);
      console.log(`[setup] created ${path.relative(root, target)} from its .env.example`);
    }
  }
}

function pipe(label, color, child) {
  const tag = `\x1b[${color}m[${label}]\x1b[0m `;
  const print = (stream, chunk) =>
    String(chunk)
      .split(/\r?\n/)
      .filter((line) => line.trim() !== "")
      .forEach((line) => stream.write(`${tag}${line}\n`));
  child.stdout.on("data", (chunk) => print(process.stdout, chunk));
  child.stderr.on("data", (chunk) => print(process.stderr, chunk));
}

ensureEnvFiles();

if (mode === "setup") {
  installIfNeeded(true);
  console.log("\nDone. Start everything with:  npm run dev");
  process.exit(0);
}

installIfNeeded();

const children = [];
const stopAll = (code = 0) => {
  for (const child of children) {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else child.kill("SIGTERM");
  }
  process.exit(code);
};
process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));

const backend = run(dirs.backend, ["run", mode === "dev" ? "dev" : "start"]);
pipe("backend ", "36", backend);
children.push(backend);

if (mode === "start") {
  const build = spawnSync(npm, ["run", "build"], { cwd: dirs.frontend, shell: useShell, stdio: "inherit" });
  if (build.status !== 0) stopAll(build.status || 1);
}
const frontend = run(dirs.frontend, ["run", mode === "dev" ? "dev" : "preview", "--", "--host"]);
pipe("frontend", "35", frontend);
children.push(frontend);

for (const child of children) child.on("exit", (code) => code && stopAll(code));

setTimeout(() => {
  console.log("\n  Dashboard:  http://localhost:5173");
  console.log("  API health: http://localhost:5050/api/health");
  console.log("  Stop with Ctrl+C\n");
}, 2500);
