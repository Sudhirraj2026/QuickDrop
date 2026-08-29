import {
  app,
  BrowserWindow
} from "electron";

import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { spawn } from "child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow = null;
let serverProcess = null;

// ========================================
// CREATE WINDOW
// ========================================

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,

    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  const indexPath = path.join(
    __dirname,
    "dist",
    "index.html"
  );

  console.log("📄 QuickDrop UI:", indexPath);

  if (fs.existsSync(indexPath)) {
    mainWindow.loadFile(indexPath);
  } else {
    console.error(
      "❌ React build missing:",
      indexPath
    );

    mainWindow.loadURL(
      "data:text/html;charset=utf-8," +
      encodeURIComponent(`
        <html>
          <body style="font-family:Arial;padding:40px">
            <h1>QuickDrop</h1>
            <p>React UI build not found.</p>
          </body>
        </html>
      `)
    );
  }

  mainWindow.webContents.on(
    "did-finish-load",
    () => {
      console.log("✅ QuickDrop UI Loaded");
    }
  );

  mainWindow.webContents.on(
    "did-fail-load",
    (
      event,
      errorCode,
      errorDescription
    ) => {
      console.error(
        "❌ UI Load Error:",
        errorCode,
        errorDescription
      );
    }
  );

  mainWindow.on(
    "closed",
    () => {
      mainWindow = null;
    }
  );
}

// ========================================
// START SERVER
// ========================================

function startServer() {
  if (serverProcess) {
    console.log("ℹ️ Server already running");
    return;
  }

  const serverPath = app.isPackaged
    ? path.join(
        process.resourcesPath,
        "server",
        "server.js"
      )
    : path.join(
        __dirname,
        "server",
        "server.js"
      );

  const serverDirectory = path.dirname(serverPath);

  console.log("🚀 Starting QuickDrop server...");
  console.log("📄 Server:", serverPath);

  if (!fs.existsSync(serverPath)) {
    console.error(
      "❌ Server file not found:",
      serverPath
    );
    return;
  }

  serverProcess = spawn(
    process.execPath,
    [serverPath],
    {
      cwd: serverDirectory,
      env: {
        ...process.env,
        ELECTRON_RUN_AS_NODE: "1"
      },
      stdio: ["ignore", "pipe", "pipe"]
    }
  );

  serverProcess.stdout.on(
    "data",
    (data) => {
      console.log(
        `[SERVER] ${data.toString().trim()}`
      );
    }
  );

  serverProcess.stderr.on(
    "data",
    (data) => {
      console.error(
        `[SERVER ERROR] ${data.toString().trim()}`
      );
    }
  );

  serverProcess.on(
    "error",
    (error) => {
      console.error(
        "❌ Server process error:",
        error
      );
      serverProcess = null;
    }
  );

  serverProcess.on(
    "exit",
    (code, signal) => {
      console.log(
        `⚪ Server stopped. code=${code}, signal=${signal}`
      );
      serverProcess = null;
    }
  );
}

// ========================================
// STOP SERVER
// ========================================

function stopServer() {
  if (!serverProcess) {
    return;
  }

  console.log("🛑 Stopping QuickDrop server...");

  try {
    serverProcess.kill();
  } catch (error) {
    console.error(
      "❌ Could not stop server:",
      error
    );
  }

  serverProcess = null;
}

// ========================================
// APP READY
// ========================================

app.whenReady().then(() => {
  console.log("🚀 QuickDrop Electron Started");

  startServer();

  // Create the Mac UI only.
  // QuickDrop main server is started separately from:
  // ~/Desktop/QuickDrop/server
  createWindow();

  app.on(
    "activate",
    () => {
      if (
        BrowserWindow.getAllWindows().length === 0
      ) {
        createWindow();
      }
    }
  );
});

// ========================================
// CLOSE APP
// ========================================

app.on(
  "window-all-closed",
  () => {
    stopServer();

    if (process.platform !== "darwin") {
      app.quit();
    }
  }
);

// ========================================
// BEFORE QUIT
// ========================================

app.on(
  "before-quit",
  () => {
    stopServer();
  }
);
