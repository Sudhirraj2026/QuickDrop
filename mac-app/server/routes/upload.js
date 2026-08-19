const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const os = require("os");
const crypto = require("crypto");
const { getIO } = require("../socket");

const router = express.Router();

// ========================================
// FOLDERS
// ========================================

const downloadsFolder = path.join(
    os.homedir(),
    "Downloads"
);

const transferFolder = path.join(
    os.tmpdir(),
    "QuickDrop"
);

fs.mkdirSync(downloadsFolder, {
    recursive: true
});

fs.mkdirSync(transferFolder, {
    recursive: true
});

console.log("📂 Mac Downloads:", downloadsFolder);
console.log("📦 Transfer Folder:", transferFolder);

// ========================================
// MULTER
// ========================================

const storage = multer.diskStorage({

    destination: (req, file, cb) => {

        const deviceType =
            req.get("X-QuickDrop-Device") ||
            req.body.deviceType ||
            "unknown";

        if (deviceType === "mac") {
            cb(null, transferFolder);
        } else {
            cb(null, downloadsFolder);
        }
    },

    filename: (req, file, cb) => {

        const originalName =
            path.basename(file.originalname);

        const extension =
            path.extname(originalName);

        const baseName =
            path.basename(
                originalName,
                extension
            );

        const deviceType =
            req.get("X-QuickDrop-Device") ||
            req.body.deviceType ||
            "unknown";

        const folder =
            deviceType === "mac"
                ? transferFolder
                : downloadsFolder;

        let finalName = originalName;
        let counter = 1;

        while (
            fs.existsSync(
                path.join(folder, finalName)
            )
        ) {

            finalName =
                `${baseName} (${counter})${extension}`;

            counter++;
        }

        cb(null, finalName);
    }
});

const upload = multer({
    storage
});

// ========================================
// UPLOAD
// ========================================


// ========================================
// MAC → ANDROID DEDICATED UPLOAD
// ========================================

router.post(
    "/mac",
    upload.single("file"),
    (req, res) => {

        try {

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "No file received"
                });
            }

            const transferId = crypto.randomUUID();
            const io = getIO();

            console.log("");
            console.log("=================================");
            console.log("📤 MAC → ANDROID FILE");
            console.log("📄 Name:", req.file.originalname);
            console.log("📦 Size:", req.file.size);
            console.log("🆔 Transfer:", transferId);
            console.log("📂 Saved:", req.file.path);
            console.log("=================================");

            const fileData = {
                transferId,
                fileName: req.file.originalname,
                fileSize: req.file.size,
                savedName: req.file.filename,
                direction: "Sent",
                location: "Android",
                downloadPath:
                    `/download/${encodeURIComponent(req.file.filename)}`
            };

            let androidFound = false;

            if (io) {

                io.sockets.sockets.forEach((client) => {

                    const clientType =
                        client.handshake.auth?.deviceType ||
                        "unknown";

                    if (clientType === "android") {

                        androidFound = true;

                        console.log(
                            "📱 Sending to Android:",
                            client.id
                        );

                        client.emit(
                            "incoming-file",
                            fileData
                        );
                    }

                });

            }

            if (!androidFound) {

                console.log("⚠️ Android is not connected");

                return res.status(409).json({
                    success: false,
                    message: "Android device not connected"
                });

            }

            console.log("✅ Mac → Android event sent");

            return res.json({
                success: true,
                transferId,
                filename: req.file.filename,
                originalName: req.file.originalname,
                size: req.file.size,
                deviceType: "mac",
                direction: "Sent"
            });

        } catch (error) {

            console.error(
                "❌ Mac upload error:",
                error
            );

            return res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

router.post(
    "/",
    upload.single("file"),
    (req, res) => {

        try {

            if (!req.file) {

                return res.status(400).json({
                    success: false,
                    message: "No file received"
                });
            }

            const deviceType =
                req.body.deviceType || "unknown";

            const transferId =
                crypto.randomUUID();

            console.log("");
            console.log("=================================");
            console.log("📥 FILE RECEIVED");
            console.log("📄 Name:", req.file.originalname);
            console.log("📦 Size:", req.file.size);
            console.log("📱 Sender:", deviceType);
            console.log("🆔 Transfer:", transferId);
            console.log("📂 Saved:", req.file.path);
            console.log("=================================");

            const io = getIO();

            // ========================================
            // ANDROID → MAC
            // ========================================

            if (deviceType === "android") {

                console.log("📱 Android → Mac");

                if (io) {

                    io.sockets.sockets.forEach(
                        (client) => {

                            const clientType =
                                client.handshake.auth?.deviceType ||
                                "unknown";

                            if (
                                clientType === "mac"
                            ) {

                                client.emit(
                                    "incoming-file",
                                    {
                                        transferId,

                                        fileName:
                                            req.file.originalname,

                                        fileSize:
                                            req.file.size,

                                        savedName:
                                            req.file.filename,

                                        savedPath:
                                            req.file.path,

                                        direction:
                                            "Received",

                                        location:
                                            "Downloads"
                                    }
                                );
                            }
                        }
                    );
                }
            }

            // ========================================
            // MAC → ANDROID
            // ========================================

            else if (deviceType === "mac") {

                console.log("💻 Mac → Android");

                const fileData = {

                    transferId,

                    fileName:
                        req.file.originalname,

                    fileSize:
                        req.file.size,

                    savedName:
                        req.file.filename,

                    direction:
                        "Sent",

                    location:
                        "Android",

                    downloadPath:
                        `/download/${encodeURIComponent(
                            req.file.filename
                        )}`
                };

                let androidFound = false;

                if (io) {

                    io.sockets.sockets.forEach(
                        (client) => {

                            const clientType =
                                client.handshake.auth?.deviceType ||
                                "unknown";

                            if (
                                clientType === "android"
                            ) {

                                androidFound = true;

                                console.log(
                                    "📱 Sending to Android:",
                                    client.id
                                );

                                client.emit(
                                    "incoming-file",
                                    fileData
                                );
                            }
                        }
                    );
                }

                if (!androidFound) {

                    console.log(
                        "⚠️ Android is not connected"
                    );

                    return res.status(409).json({

                        success: false,

                        message:
                            "Android device not connected",

                        transferId

                    });
                }
            }

            else {

                console.log(
                    "⚠️ Unknown sender:",
                    deviceType
                );
            }

            return res.json({

                success: true,

                transferId,

                filename:
                    req.file.filename,

                originalName:
                    req.file.originalname,

                size:
                    req.file.size,

                deviceType,

                path:
                    req.file.path,

                downloadPath:
                    `/download/${encodeURIComponent(
                        req.file.filename
                    )}`

            });

        } catch (error) {

            console.error(
                "❌ Upload Error:",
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

module.exports = router;
