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

// ========================================
// QUICKDROP UPLOAD FOLDER
// ========================================

const uploadFolder = path.join(
    os.homedir(),
    "Downloads",
    "QuickDrop",
    "uploads"
);

if (!fs.existsSync(uploadFolder)) {

    fs.mkdirSync(uploadFolder, {
        recursive: true
    });

    console.log(
        "📁 QuickDrop uploads folder created:"
    );

    console.log(uploadFolder);
}

// ========================================
// GET LOCAL IP
// ========================================

function getLocalIP() {

    const interfaces =
        os.networkInterfaces();

    for (
        const name of Object.keys(interfaces)
    ) {

        for (
            const net of interfaces[name] || []
        ) {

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

// ========================================
// MIDDLEWARE
// ========================================

app.use(cors());

app.use(express.json());

// ========================================
// ANDROID → MAC UPLOAD API
// ========================================

app.use(
    "/upload",
    uploadRoute
);

// ========================================
// MAC → ANDROID DOWNLOAD API
// ========================================

app.get(
    "/download/:fileName",
    (req, res) => {

        try {

            const fileName =
                path.basename(
                    decodeURIComponent(
                        req.params.fileName
                    )
                );

            const filePath =
                path.join(
                    uploadFolder,
                    fileName
                );

            console.log(
                "📤 Android requested file:",
                fileName
            );

            console.log(
                "📂 File path:",
                filePath
            );

            // File existence check
            if (
                !fs.existsSync(filePath)
            ) {

                console.log(
                    "❌ File not found:",
                    filePath
                );

                return res.status(404).json({

                    success: false,

                    message:
                        "File not found"

                });

            }

            console.log(
                "📦 Sending file to Android:",
                fileName
            );

            res.download(
                filePath,
                fileName,
                (error) => {

                    if (error) {

                        console.error(
                            "❌ Download Error:",
                            error
                        );

                    } else {

                        console.log(
                            "✅ File sent to Android:",
                            fileName
                        );

                    }

                }
            );

        } catch (error) {

            console.error(
                "❌ Download Endpoint Error:",
                error
            );

            return res.status(500).json({

                success: false,

                message:
                    error.message

            });

        }

    }
);

// ========================================
// SERVE UPLOADED FILES
// ========================================

app.use(
    "/uploads",
    express.static(uploadFolder)
);

// ========================================
// HTTP SERVER
// ========================================

const server =
    http.createServer(app);

// ========================================
// SOCKET.IO
// ========================================

const io =
    new Server(
        server,
        {
            cors: {
                origin: "*",
                methods: [
                    "GET",
                    "POST"
                ]
            }
        }
    );

setIO(io);

// ========================================
// HOME
// ========================================

app.get(
    "/",
    (req, res) => {

        res.json({

            app:
                "QuickDrop Server",

            status:
                "Running"

        });

    }
);

// ========================================
// STATUS API
// ========================================

app.get(
    "/api/status",
    (req, res) => {

        const ip =
            getLocalIP();

        res.json({

            connected:
                false,

            server:
                "QuickDrop",

            version:
                "1.0.0",

            message:
                "Waiting for Android Device...",

            qr:
                `http://${ip}:3000`

        });

    }
);

// ========================================
// SOCKET CONNECTION
// ========================================

io.on(
    "connection",
    (socket) => {

        console.log(
            "✅ Device Connected:",
            socket.id
        );

        io.emit(
            "device-status",
            {

                connected:
                    true,

                message:
                    "🟢 Android Connected"

            }
        );

        socket.on(
            "disconnect",
            (reason) => {

                console.log(
                    "❌ Device Disconnected:",
                    socket.id,
                    "Reason:",
                    reason
                );

                io.emit(
                    "device-status",
                    {

                        connected:
                            false,

                        message:
                            "🔴 Android Disconnected"

                    }
                );

            }
        );

    }
);

// ========================================
// START SERVER
// ========================================

const PORT = 3000;

server.listen(
    PORT,
    "0.0.0.0",
    () => {

        const ip =
            getLocalIP();

        console.log(
            "================================="
        );

        console.log(
            "🚀 QuickDrop Server Started"
        );

        console.log(
            `🌐 Local   : http://localhost:${PORT}`
        );

        console.log(
            `📱 Network : http://${ip}:${PORT}`
        );

        console.log(
            `📂 Uploads : http://${ip}:${PORT}/uploads`
        );

        console.log(
            `📤 Download: http://${ip}:${PORT}/download/<file>`
        );

        console.log(
            `📂 Saved To: ${uploadFolder}`
        );

        console.log(
            "================================="
        );

    }
);

// ========================================
// SERVER ERROR
// ========================================

server.on(
    "error",
    (error) => {

        if (
            error.code === "EADDRINUSE"
        ) {

            console.error(
                `❌ Port ${PORT} is already in use.`
            );

            console.error(
                "Please stop the existing QuickDrop server."
            );

        } else {

            console.error(
                "❌ Server Error:",
                error
            );

        }

    }
);