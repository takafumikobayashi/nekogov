import { execFile } from "node:child_process";
import os from "node:os";
import { promisify } from "node:util";
import type { MemorySnapshot } from "../schemas/index.ts";

const run = promisify(execFile);

/**
 * 端末のメモリの観察値（macOS）。
 * - swap は `sysctl -n vm.swapusage`、空きの割合は `memory_pressure` の最終行から読む。
 * - どちらもシステム全体の値で、Ollama 単体の消費量ではない。取れなければ null。
 */
export async function memorySnapshot(): Promise<MemorySnapshot> {
  const at = new Date().toISOString();
  if (process.platform !== "darwin") return { at, swap_used_mb: null, swap_total_mb: null, free_percent: null };
  const swap = await run("sysctl", ["-n", "vm.swapusage"]).then((r) => r.stdout, () => "");
  const pressure = await run("memory_pressure", [], { timeout: 15_000 }).then((r) => r.stdout, () => "");
  const mb = (label: string) => {
    const m = new RegExp(`${label} = ([0-9.]+)M`).exec(swap);
    return m ? Number(m[1]) : null;
  };
  const free = /free percentage: (\d+)%/.exec(pressure);
  return { at, swap_used_mb: mb("used"), swap_total_mb: mb("total"), free_percent: free ? Number(free[1]) : null };
}

/** 実行環境。ホスト名・ユーザー名は記録しない。 */
export function environment() {
  return {
    platform: process.platform,
    release: os.release(),
    arch: process.arch,
    cpu: os.cpus()[0]?.model ?? null,
    total_memory_mb: Math.round(os.totalmem() / 1024 / 1024),
    node: process.version,
  };
}
