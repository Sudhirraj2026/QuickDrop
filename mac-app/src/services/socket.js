import { io } from "socket.io-client";

const SERVER_URL =
  "http://10.12.101.147:3000";

const socket = io(SERVER_URL, {
  transports: ["websocket", "polling"],

  // Tell QuickDrop server this socket belongs to Mac/Electron
  auth: {
    deviceType: "mac",
  },

  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});

socket.on("connect", () => {
  console.log(
    "🟢 Electron connected:",
    socket.id
  );
});

socket.on("connect_error", (error) => {
  console.error(
    "❌ Socket Error:",
    error.message
  );
});

socket.on("disconnect", (reason) => {
  console.log(
    "🔴 Disconnected:",
    reason
  );
});

// Android → Mac
socket.on(
  "incoming-file",
  async (file) => {

    console.log(
      "📥 FILE RECEIVED:",
      file
    );

    try {

      const fileUrl =
        `${SERVER_URL}/uploads/${file.savedName}`;

      console.log(
        "⬇️ Download URL:",
        fileUrl
      );

      const result =
        await window.quickDrop.saveFileToDownloads({
          fileUrl,
          fileName: file.fileName
        });

      console.log(result);

    } catch (err) {

      console.error(
        "❌ Save Failed:",
        err
      );

    }

  }
);

export default socket;