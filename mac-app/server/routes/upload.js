const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { getIO } = require("../socket");

const router = express.Router();

// Mac Downloads folder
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

// Multer storage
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

        cb(null, finalName);
    }
});

const upload = multer({
    storage: storage
});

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

            console.log("📥 File Received:", req.file.originalname);
            console.log("📦 Size:", req.file.size);
            console.log("📂 Saved To:", req.file.path);

            const io = getIO();

            if (io) {
                io.emit("incoming-file", {
                    fileName: req.file.originalname,
                    fileSize: req.file.size,
                    savedName: req.file.filename,
                    savedPath: req.file.path,
                    location: "Downloads"
                });
            }

            return res.json({
                success: true,
                filename: req.file.filename,
                originalName: req.file.originalname,
                location: "Downloads",
                path: req.file.path
            });

        } catch (error) {

            console.error("❌ Upload Error:", error);

            return res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

module.exports = router;
