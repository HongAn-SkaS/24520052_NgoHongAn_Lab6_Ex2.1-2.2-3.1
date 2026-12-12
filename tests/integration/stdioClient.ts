import {
  spawn,
  type ChildProcessWithoutNullStreams,
} from "node:child_process";
import * as path from "node:path";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Rpc = { id?: number; result?: any; error?: unknown };

export class StdioClient {
  private buf = "";
  readonly stdoutLines: string[] = [];
  readonly stderrLines: string[] = [];
  private waiters = new Map<number, (message: Rpc) => void>();

  constructor(private proc: ChildProcessWithoutNullStreams) {
    proc.stdout.on("data", (data: Buffer) => {
      this.buf += data.toString();

      let newlineIndex: number;

      while ((newlineIndex = this.buf.indexOf("\n")) >= 0) {
        const line = this.buf.slice(0, newlineIndex);
        this.buf = this.buf.slice(newlineIndex + 1);

        if (line.length === 0) continue;

        this.stdoutLines.push(line);

        try {
          const message = JSON.parse(line) as Rpc;

          if (message.id !== undefined) {
            const waiter = this.waiters.get(message.id);
            if (waiter) {
              this.waiters.delete(message.id);
              waiter(message);
            }
          }
        } catch {
          // Dòng không hợp lệ vẫn được lưu để kiểm tra stdout purity.
        }
      }
    });

    proc.stderr.on("data", (data: Buffer) => {
      this.stderrLines.push(data.toString());
    });
  }

  request(id: number, method: string, params?: unknown): Promise<Rpc> {
    return new Promise((resolve, reject) => {
      this.waiters.set(id, resolve);

      const timeout = setTimeout(() => {
        this.waiters.delete(id);
        reject(
          new Error(
            [
              `Request ${id} (${method}) timed out.`,
              `stderr: ${this.stderrLines.join("")}`,
              `stdout: ${this.stdoutLines.join("\n")}`,
            ].join("\n"),
          ),
        );
      }, 10_000);

      const waiter = this.waiters.get(id);
      if (waiter) {
        this.waiters.set(id, (message) => {
          clearTimeout(timeout);
          waiter(message);
        });
      }

      this.proc.stdin.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id,
          method,
          params,
        }) + "\n",
      );
    });
  }

  notify(method: string): void {
    this.proc.stdin.write(
      JSON.stringify({
        jsonrpc: "2.0",
        method,
      }) + "\n",
    );
  }

  kill(): void {
    if (!this.proc.killed) {
      this.proc.kill();
    }
  }
}

/**
 * Spawn the real server over stdio, restricted to `root`,
 * and complete the MCP handshake.
 */
export async function startServer(root: string): Promise<StdioClient> {
  const tsxCli = path.resolve(
    process.cwd(),
    "node_modules",
    "tsx",
    "dist",
    "cli.mjs",
  );

  const serverEntry = path.resolve(process.cwd(), "src", "index.ts");

  const proc = spawn(process.execPath, [tsxCli, serverEntry], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      MCP_ALLOWED_ROOT: path.resolve(root),
    },
    stdio: ["pipe", "pipe", "pipe"],
  });

  const client = new StdioClient(proc);

  proc.once("error", (error) => {
    throw error;
  });

  const initialize = await client.request(1, "initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: {
      name: "vitest",
      version: "1.0.0",
    },
  });

  if (initialize.result?.serverInfo?.name !== "mcp-audit-server") {
    throw new Error(
      `Unexpected MCP server: ${JSON.stringify(initialize.result?.serverInfo)}`,
    );
  }

  client.notify("notifications/initialized");

  return client;
}