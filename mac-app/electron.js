import {
  app,
  BrowserWindow,
  ipcMain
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
// START QUICKDROP SERVER
// ========================================

function startServer() {
  let serverPath;
  let serverWorkingDirectory;

  // DEVELOPMENT
  if (!app.isPackaged) {
    serverPath = path.join(
      __dirname,
      "server",
      "server.js"
    );

    serverWorkingDirectory = path.join(
      __dirname,
      "server"
    );
  }

  // PRODUCTION / PACKAGED APP
  else {
    serverPath = path.join(
      process.resourcesPath,
      "server",
      "server.js"
    );

    serverWorkingDirectory = path.join(
      process.resourcesPath,
      "server"
    );
  }

  console.log("🚀 Starting QuickDrop server...");
  console.log("📂 Server:", serverPath);
  console.log(
    "📂 Working Directory:",
    serverWorkingDirectory
  );

  if (!fs.existsSync(serverPath)) {
    console.error(
      "❌ Server file not found:",
      serverPath
    );
    return;
  }

  if (!fs.existsSync(serverWorkingDirectory)) {
    console.error(
      "❌ Server working directory not found:",
      serverWorkingDirectory
    );
    return;
  }

  serverProcess = spawn(
    process.execPath,
    [serverPath],
    {
      cwd: serverWorkingDirectory,

      env: {
        ...process.env,
        ELECTRON_RUN_AS_NODE: "1"
      }
    }
  );

  serverProcess.stdout.on(
    "data",
    (data) => {
      console.log(`[SERVER] ${data}`);
    }
  );

  serverProcess.stderr.on(
    "data",
    (data) => {
      console.error(
        `[SERVER ERROR] ${data}`
      );
    }
  );

  serverProcess.on(
    "error",
    (error) => {
      console.error(
        "❌ Failed to start server:",
        error
      );
    }
  );

  serverProcess.on(
    "close",
    (code) => {
      console.log(
        `🔴 QuickDrop server stopped. Code: ${code}`
      );

      serverProcess = null;
    }
  );
}

// ========================================
// GET UNIQUE DOWNLOAD PATH
// ========================================

function getUniqueFilePath(
  folder,
  fileName
) {
  const safeName = path.basename(fileName);

  const extension = path.extname(safeName);

  const baseName = path.basename(
    safeName,
    extension
  );

  let finalName = safeName;
  let counter = 1;

  let destination = path.join(
    folder,
    finalName
  );

  while (fs.existsSync(destination)) {
    finalName =
      `${baseName} (${counter})${extension}`;

    destination = path.join(
      folder,
      finalName
    );

    counter++;
  }

  return destination;
}

// ========================================
// SAVE FILE TO MAC DOWNLOADS
// ========================================

ipcMain.handle(
  "save-file-to-downloads",
  async (event, file) => {
    try {
      console.log(
        "📥 Save request received"
      );

      if (!file) {
        throw new Error(
          "File data missing"
        );
      }

      const downloadsPath =
        app.getPath("downloads");

      // SERVER LOCAL FILE
      if (file.filePath) {
        if (
          !fs.existsSync(
            file.filePath
          )
        ) {
          throw new Error(
            `Source file not found: ${file.filePath}`
          );
        }

        const originalName =
          file.fileName ||
          path.basename(
            file.filePath
          );

        const destination =
          getUniqueFilePath(
            downloadsPath,
            originalName
          );

        fs.copyFileSync(
          file.filePath,
          destination
        );

        console.log(
          "✅ File copied to Downloads:",
          destination
        );

        return {
          success: true,
          path: destination,
          fileName:
            path.basename(destination)
        };
      }

      // BASE64 DATA
      if (file.data) {
        const originalName =
          file.fileName ||
          "QuickDrop-File";

        const destination =
          getUniqueFilePath(
            downloadsPath,
            originalName
          );

        const buffer =
          Buffer.from(
            file.data,
            "base64"
          );

        fs.writeFileSync(
          destination,
          buffer
        );

        console.log(
          "✅ File saved to Downloads:",
          destination
        );

        return {
          success: true,
          path: destination,
          fileName:
            path.basename(destination)
        };
      }

      // FILE URL
      if (file.fileUrl) {
        const originalName =
          file.fileName ||
          "QuickDrop-File";

        const destination =
          getUniqueFilePath(
            downloadsPath,
            originalName
          );

        console.log(
          "🌐 Download URL:",
          file.fileUrl
        );

        const response =
          await fetch(
            file.fileUrl
          );

        if (!response.ok) {
          throw new Error(
            `Download failed: HTTP ${response.status}`
          );
        }

        const arrayBuffer =
          await response.arrayBuffer();

        const buffer =
          Buffer.from(arrayBuffer);

        fs.writeFileSync(
          destination,
          buffer
        );

        console.log(
          "✅ File downloaded to Downloads:",
          destination
        );

        return {
          success: true,
          path: destination,
          fileName:
            path.basename(destination)
        };
      }

      throw new Error(
        "No filePath, file.data or file.fileUrl provided"
      );

    } catch (error) {
      console.error(
        "❌ Save file error:",
        error
      );

      return {
        success: false,
        error: error.message
      };
    }
  }
);

// ========================================
// STOP SERVER
// ========================================

function stopServer() {
  if (serverProcess) {
    console.log(
      "🛑 Stopping QuickDrop server..."
    );

    serverProcess.kill();
    serverProcess = null;
  }
}

// ========================================
// CREATE WINDOW
// ========================================

function createWindow() {
  mainWindow =
    new BrowserWindow({
      width: 1280,
      height: 800,

      webPreferences: {
        preload:
          path.join(
            __dirname,
            "preload.cjs"
          ),

        contextIsolation: true,
        nodeIntegration: false
      }
    });

  // DEVELOPMENT
  if (!app.isPackaged) {
    mainWindow.loadURL(
      "http://localhost:5173"
    );

    mainWindow.webContents.openDevTools();
  }

  // PRODUCTION
  else {
    const indexPath =
      path.join(
        __dirname,
        "dist",
        "index.html"
      );

    console.log(
      "📄 Loading UI:",
      indexPath
    );

    mainWindow.loadFile(
      indexPath
    );
  }

  mainWindow.webContents.on(
    "did-finish-load",
    () => {
      console.log(
        "✅ QuickDrop UI Loaded"
      );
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
// APP READY
// ========================================

app.whenReady().then(() => {
  console.log(
    "🚀 QuickDrop Electron Started"
  );

  startServer();

  createWindow();

  app.on(
    "activate",
    () => {
      if (
        BrowserWindow
          .getAllWindows()
          .length === 0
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

    if (
      process.platform !== "darwin"
    ) {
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