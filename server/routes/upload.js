const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { getIO } = require("../socket");

const router = express.Router();

// ========================================
// MAC DOWNLOADS FOLDER
// ========================================

const downloadsFolder = path.join(
    os.homedir(),
    "Downloads"
);

if (!fs.existsSync(downloadsFolder)) {
    fs.mkdirSync(downloadsFolder, {
        recursive: true
    });
}

console.log("📂 Downloads Folder:", downloadsFolder);

// ========================================
// MULTER STORAGE
// ========================================

const storage = multer.diskStorage({

    destination: (req, file, cb) => {

        console.log(
            "📂 Saving file to:",
            downloadsFolder
        );

        cb(null, downloadsFolder);
    },

    filename: (req, file, cb) => {

        const originalName = path.basename(
            file.originalname
        );

        const extension = path.extname(
            originalName
        );

        const baseName = path.basename(
            originalName,
            extension
        );

        let finalName = originalName;
        let counter = 1;

        while (
            fs.existsSync(
                path.join(
                    downloadsFolder,
                    finalName
                )
            )
        ) {

            finalName =
                `${baseName} (${counter})${extension}`;

            counter++;
        }

        console.log(
            "📝 Final filename:",
            finalName
        );

        cb(null, finalName);
    }
});

// ========================================
// MULTER
// ========================================

const upload = multer({
    storage: storage
});

// ========================================
// POST /upload
// ========================================

router.post(
    "/",
    upload.single("file"),
    (req, res) => {

        try {

            if (!req.file) {

                console.log(
                    "❌ No file received"
                );

                return res.status(400).json({
                    success: false,
                    message: "No file received"
                });
            }

            console.log(
                "================================="
            );

            console.log(
                "📥 File Received:",
                req.file.originalname
            );

            console.log(
                "📦 Size:",
                req.file.size,
                "bytes"
            );

            console.log(
                "📂 Saved To:",
                req.file.path
            );

            console.log(
                "✅ File saved to Mac Downloads"
            );

            console.log(
                "================================="
            );

            // ========================================
            // SOCKET EVENT
            // ========================================

            const io = getIO();

            if (io) {

                io.emit(
                    "incoming-file",
                    {
                        fileName:
                            req.file.originalname,

                        fileSize:
                            req.file.size,

                        savedName:
                            req.file.filename,

                        savedPath:
                            req.file.path,

                        location:
                            "Downloads"
                    }
                );

                console.log(
                    "📤 Incoming File Event Sent"
                );
            }

            // ========================================
            // RESPONSE
            // ========================================

            return res.json({

                success: true,

                filename:
                    req.file.filename,

                originalName:
                    req.file.originalname,

                location:
                    "Downloads",

                path:
                    req.file.path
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