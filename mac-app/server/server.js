const fs = require("fs");
const path = require("path");
const uploadRoute = require("./routes/upload");
const { setIO } = require("./socket");
const os = require("os");
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();

// ================================
// UPLOAD FOLDER
// ================================

const uploadFolder = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadFolder)) {
    fs.mkdirSync(uploadFolder, { recursive: true });
    console.log("📁 uploads folder created");
}

// ================================
// LOCAL IP
// ================================

function getLocalIP() {

    const interfaces = os.networkInterfaces();

    // Prefer Mac Wi-Fi interface en0
    const wifi = interfaces.en0 || [];

    for (const net of wifi) {

        if (
            net.family === "IPv4" &&
            !net.internal
        ) {
            return net.address;
        }
    }

    // Fallback: search all interfaces
    for (const name of Object.keys(interfaces)) {

        for (const net of interfaces[name] || []) {

            if (
                net.family === "IPv4" &&
                !net.internal
            ) {
                return net.address;
            }
        }
    }

    return "localhost";
}

// ================================
// MIDDLEWARE
// ================================

app.use(cors());

app.use(express.json());

// ================================
// UPLOAD API
// ================================

app.use("/upload", uploadRoute);

// ================================
// SERVE UPLOADED FILES
// ================================

// ================================
// DOWNLOAD ROUTE
// ================================

app.get("/download/:filename", (req, res) => {

    try {

        const filename =
            path.basename(
                decodeURIComponent(
                    req.params.filename
                )
            );

        const transferFolder =
            path.join(
                os.tmpdir(),
                "QuickDrop"
            );

        const uploadPath =
            path.join(
                uploadFolder,
                filename
            );

        const transferPath =
            path.join(
                transferFolder,
                filename
            );

        let filePath = null;

        if (fs.existsSync(transferPath)) {

            filePath = transferPath;

        } else if (fs.existsSync(uploadPath)) {

            filePath = uploadPath;

        }

        console.log(
            "⬇️ Download requested:",
            filename
        );

        console.log(
            "📁 File:",
            filePath
        );

        if (!filePath) {

            return res.status(404).json({

                success: false,

                message:
                    "File not found"

            });
        }

        res.download(
            filePath,
            filename,
            (error) => {

                if (error) {

                    console.error(
                        "❌ Download error:",
                        error.message
                    );

                } else {

                    console.log(
                        "✅ Download complete:",
                        filename
                    );

                }

            }
        );

    } catch (error) {

        console.error(
            "❌ Download route error:",
            error
        );

        res.status(500).json({

            success: false,

            message:
                error.message

        });
    }

});


// ================================
// HTTP SERVER
// ================================


const server = http.createServer(app);

// ================================
// SOCKET.IO
// ================================

const io = new Server(server, {
    cors: {
        origin: "*",
    },
});

setIO(io);

// ================================
// HOME
// ================================

app.get("/", (req, res) => {

    res.json({
        app: "QuickDrop Server",
        status: "Running"
    });

});

// ================================
// STATUS
// ================================

app.get("/api/status", (req, res) => {

    const ip = getLocalIP();

    res.json({

        connected: false,

        server: "QuickDrop",

        version: "1.0.0",

        message: "Waiting for Android Device...",

        qr: `http://${ip}:3000`

    });

});

// ================================
// SOCKET CONNECTION
// ================================

io.on("connection", (socket) => {

    const deviceType =
        socket.handshake.auth?.deviceType || "unknown";

    console.log(
        "✅ Socket Connected:",
        socket.id,
        "| Device:",
        deviceType
    );

    // ========================================
    // ANDROID CONNECTED
    // ========================================

    if (deviceType === "android") {

        console.log(
            "📱 Android Connected:",
            socket.id
        );

        // Send Android status to Mac/Electron clients only
        io.sockets.sockets.forEach((client) => {

            const clientType =
                client.handshake.auth?.deviceType || "unknown";

            if (clientType === "mac") {

                client.emit("device-status", {
                    connected: true,
                    deviceType: "android",
                    message: "🟢 Android Connected"
                });

            }

        });

    }

    // ========================================
    // SOCKET DISCONNECTED
    // ========================================

    socket.on("disconnect", () => {

        console.log(
            "❌ Socket Disconnected:",
            socket.id,
            "| Device:",
            deviceType
        );

        // Only Android disconnect should change
        // Android connection status.

        if (deviceType === "android") {

            // Notify Mac clients only
            io.sockets.sockets.forEach((client) => {

                const clientType =
                    client.handshake.auth?.deviceType || "unknown";

                if (clientType === "mac") {

                    client.emit("device-status", {
                        connected: false,
                        deviceType: "android",
                        message: "⚪ Android Not Connected"
                    });

                }

            });

        }

    });

});

// ================================
// START SERVER
// ================================

const PORT = 3000;

server.listen(PORT, () => {

    const ip = getLocalIP();

    console.log("=================================");

    console.log(
        "🚀 QuickDrop Server Started"
    );

    console.log(
        `🌐 Local : http://localhost:${PORT}`
    );

    console.log(
        `📱 Network : http://${ip}:${PORT}`
    );

    console.log(
        `📂 Uploads : http://${ip}:${PORT}/uploads`
    );

    console.log("=================================");

});