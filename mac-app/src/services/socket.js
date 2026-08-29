import { io } from "socket.io-client";

// Current QuickDrop server
const SERVER_URL = "http://10.126.83.71:3000";

const socket = io(SERVER_URL, {
  transports: ["websocket", "polling"],

  auth: {
    deviceType: "mac",
  },

  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});

socket.on("connect", () => {
  console.log("🟢 Electron connected:", socket.id);
});

socket.on("connect_error", (error) => {
  console.error("❌ Socket Error:", error.message);
});

socket.on("disconnect", (reason) => {
  console.log("🔴 Disconnected:", reason);
});

// Android → Mac
socket.on("incoming-file", async (file) => {
  console.log("📥 FILE RECEIVED:", file);

  try {
    const fileUrl =
      `${SERVER_URL}/uploads/${encodeURIComponent(file.savedName)}`;

    console.log("⬇️ Download URL:", fileUrl);

    if (
      !window.quickDrop ||
      !window.quickDrop.saveFileToDownloads
    ) {
      console.error(
        "❌ saveFileToDownloads is not available from preload."
      );
      return;
    }

    const result =
      await window.quickDrop.saveFileToDownloads({
        fileUrl,
        fileName: file.fileName,
      });

    console.log("✅ File saved:", result);
  } catch (error) {
    console.error("❌ Save Failed:", error);
  }
});

export default socket;
