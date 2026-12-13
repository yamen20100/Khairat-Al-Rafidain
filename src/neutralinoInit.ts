// src/neutralinoInit.ts
/**
 * Neutralinojs Desktop Integration & Lifecycle Manager
 * Handles desktop window initialization, portable Node.js background process management,
 * and clean shutdown upon window close.
 */

declare global {
  interface Window {
    Neutralino?: any;
  }
}

let serverProcessId: number | null = null;
let isInitialized = false;

/**
 * Checks whether the app is currently running inside the Neutralinojs native desktop container.
 */
export function isNeutralinoEnvironment(): boolean {
  return typeof window !== "undefined" && typeof window.Neutralino !== "undefined";
}

/**
 * Initializes Neutralinojs, spawns the portable Node.js backend server,
 * and binds lifecycle events for clean process termination on window close.
 */
export async function initNeutralinoApp(): Promise<void> {
  if (isInitialized) return;

  // 1. Guard against non-Neutralino environments (Web browser / dev server / testing)
  if (!isNeutralinoEnvironment()) {
    return;
  }

  const Neutralino = window.Neutralino;

  try {
    // 2. Initialize Neutralino runtime client library
    Neutralino.init();
    isInitialized = true;
    console.log("✓ [Neutralinojs] Desktop engine initialized successfully.");

    // 3. Spawn portable Node.js background server
    // The executable is located at ./bin/node.exe and the bundled server at ./backend/server.cjs
    try {
      const serverCommand = "./bin/node.exe ./backend/server.cjs";
      const proc = await Neutralino.os.spawnProcess(serverCommand);
      if (proc && typeof proc.id === "number") {
        serverProcessId = proc.id;
        console.log(`✓ [Neutralinojs] Portable Node.js server spawned [PID: ${serverProcessId}]`);
      }
    } catch (procErr) {
      console.warn("Notice: Could not spawn Node.js server via Neutralino spawnProcess (may already be running or running external):", procErr);
    }

    // 4. Listen for window close event to cleanly stop background processes and exit
    Neutralino.events.on("windowClose", async () => {
      console.log("🛑 [Neutralinojs] Window close triggered. Shutting down background server...");

      if (serverProcessId !== null) {
        try {
          await Neutralino.os.killProcess(serverProcessId);
          console.log(`🔒 [Neutralinojs] Terminated background server PID ${serverProcessId}`);
        } catch (killErr) {
          console.warn("Could not kill process by ID, issuing taskkill fallback:", killErr);
          try {
            await Neutralino.os.execCommand("taskkill /F /IM node.exe /T");
          } catch {}
        }
      }

      // Exit Neutralino desktop application completely
      try {
        await Neutralino.app.exit();
      } catch (exitErr) {
        console.error("Error exiting Neutralino app:", exitErr);
      }
    });

  } catch (error) {
    console.error("❌ [Neutralinojs] Initialization failed:", error);
  }
}
