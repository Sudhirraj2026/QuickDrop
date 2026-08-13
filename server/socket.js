import { io } from "socket.io-client";

// Mac Electron apne local QuickDrop server se connect karega
const SERVER_URL = "http://localhost:3000";

const socket = io(SERVER_URL, {
  transports: ["websocket", "polling"],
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
    // Mac khud localhost server se file download karega
    const fileUrl =
      `http://localhost:3000/uploads/${file.savedName}`;

    console.log("⬇️ Download URL:", fileUrl);

    const result =
      await window.quickDrop.saveFileToDownloads({
        fileUrl,
        fileName: file.fileName,
      });

    console.log("✅ Save Result:", result);

  } catch (err) {
    console.error("❌ Save Failed:", err);
  }
});

export default socket;