const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { getIO } = require("../socket");

const router = express.Router();

// ========================================
// QUICKDROP UPLOAD FOLDER
// ========================================

const uploadsFolder = path.join(
    os.homedir(),
    "Downloads",
    "QuickDrop",
    "uploads"
);

if (!fs.existsSync(uploadsFolder)) {

    fs.mkdirSync(
        uploadsFolder,
        {
            recursive: true
        }
    );

}

console.log(
    "📂 Upload Folder:",
    uploadsFolder
);

// ========================================
// MULTER STORAGE
// ========================================

const storage =
    multer.diskStorage({

        destination: (
            req,
            file,
            cb
        ) => {

            console.log(
                "📂 Saving file to:",
                uploadsFolder
            );

            cb(
                null,
                uploadsFolder
            );

        },

        filename: (
            req,
            file,
            cb
        ) => {

            const originalName =
                path.basename(
                    file.originalname
                );

            const extension =
                path.extname(
                    originalName
                );

            const baseName =
                path.basename(
                    originalName,
                    extension
                );

            let finalName =
                originalName;

            let counter = 1;

            while (
                fs.existsSync(
                    path.join(
                        uploadsFolder,
                        finalName
                    )
                )
            ) {

                finalName =
                    `${baseName} (${counter})${extension}`;

                counter++;

            }

            cb(
                null,
                finalName
            );

        }

    });

const upload =
    multer({
        storage
    });

// ========================================
// ANDROID → MAC
// ========================================

router.post(
    "/",
    upload.single("file"),
    (req, res) => {

        try {

            if (!req.file) {

                return res.status(400).json({

                    success:
                        false,

                    message:
                        "No file received"

                });

            }

            console.log(
                "📥 File Received:",
                req.file.originalname
            );

            console.log(
                "📦 Size:",
                req.file.size
            );

            console.log(
                "📂 Saved To:",
                req.file.path
            );

            // ========================================
            // SOCKET NOTIFICATION
            // ========================================

            const io = getIO();

            if (io) {

                const { getDevices } = require("../socket");
                const devices = getDevices();

                console.log("📡 Connected devices:", devices);

                // Android → Mac
                // Sirf Mac ko incoming-file bhejo
                if (devices.mac) {

                    io.to(devices.mac).emit(
                        "incoming-file",
                        {
                            fileName: req.file.originalname,
                            fileSize: req.file.size,
                            savedName: req.file.filename,
                            savedPath: req.file.path,
                            location: "QuickDrop/uploads",
                            direction: "Received"
                        }
                    );

                    console.log(
                        "📤 Android → Mac event sent:",
                        devices.mac
                    );

                } else {

                    console.log(
                        "⚠️ Mac socket connected nahi hai."
                    );

                }

            }

            // ========================================
            // RESPONSE
            // ========================================

            return res.json({

                success:
                    true,

                filename:
                    req.file.filename,

                originalName:
                    req.file.originalname,

                location:
                    "QuickDrop/uploads",

                path:
                    req.file.path

            });

        } catch (error) {

            console.error(
                "❌ Upload Error:",
                error
            );

            return res.status(500).json({

                success:
                    false,

                message:
                    error.message

            });

        }

    }
);

module.exports = router;