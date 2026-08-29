let io = null;

const devices = {
    mac: null,
    android: null
};

function setIO(socketIO) {
    io = socketIO;

    io.on("connection", (socket) => {
        const deviceType = socket.handshake.auth?.deviceType;

        console.log(
            "✅ Socket Connected:",
            socket.id,
            "Device:",
            deviceType || "unknown"
        );

        if (deviceType === "mac") {
            devices.mac = socket.id;

            console.log("💻 Mac connected");

            socket.emit("device-status", {
                connected: devices.android !== null,
                message:
                    devices.android !== null
                        ? "🟢 Android Connected"
                        : "⏳ Waiting for Android Device..."
            });

            if (devices.android) {
                io.to(devices.android).emit("device-status", {
                    connected: true,
                    message: "🟢 Mac Connected"
                });
            }
        }

        if (deviceType === "android") {
            devices.android = socket.id;

            console.log("📱 Android connected");

            io.emit("device-status", {
                connected: true,
                message: "🟢 Android Connected"
            });
        }

        socket.on("disconnect", (reason) => {
            console.log(
                "❌ Device Disconnected:",
                socket.id,
                "Device:",
                deviceType,
                "Reason:",
                reason
            );

            if (deviceType === "mac" && devices.mac === socket.id) {
                devices.mac = null;

                if (io) {
                    io.emit("device-status", {
                        connected: false,
                        message: "💻 Mac Disconnected"
                    });
                }
            }

            if (
                deviceType === "android" &&
                devices.android === socket.id
            ) {
                devices.android = null;

                if (io) {
                    io.emit("device-status", {
                        connected: false,
                        message: "📱 Android Disconnected"
                    });
                }
            }
        });
    });
}

function getIO() {
    return io;
}

function getDevices() {
    return devices;
}

module.exports = {
    setIO,
    getIO,
    getDevices
};
