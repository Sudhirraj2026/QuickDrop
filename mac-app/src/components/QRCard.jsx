import { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import api from "../services/api";
import socket from "../services/socket";

export default function QRCard() {
  const [status, setStatus] = useState("⏳ Waiting for Android Device...");
  const [qrValue, setQrValue] = useState("quickdrop://connect");
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let mounted = true;

    // ========================================
    // GET SERVER STATUS + QR
    // ========================================

    api
      .get("/api/status")
      .then((res) => {
        if (!mounted) return;

        console.log("📡 Server Status:", res.data);

        if (res.data.qr) {
          setQrValue(res.data.qr);
        }

        // API ka generic message "Waiting..." ho sakta hai.
        // Actual Android connection Socket.IO se milega.
        if (!connected) {
          setStatus(
            res.data.message || "⏳ Waiting for Android Device..."
          );
        }
      })
      .catch((error) => {
        console.error("❌ Status API Error:", error);

        if (mounted) {
          setConnected(false);
          setStatus("🔴 Server Offline");
        }
      });

    // ========================================
    // ELECTRON / MAC SOCKET CONNECTED
    // ========================================

    const handleSocketConnect = () => {
      console.log("🟢 Mac connected to QuickDrop server");

      if (mounted) {
        // Mac ka server connection Android connection nahi hai,
        // isliye yahan Android Connected nahi dikhayenge.
        setStatus("⏳ Waiting for Android Device...");
      }
    };

    // ========================================
    // SOCKET DISCONNECTED
    // ========================================

    const handleSocketDisconnect = (reason) => {
      console.log("🔴 Socket disconnected:", reason);

      if (mounted) {
        setConnected(false);
        setStatus("🔴 Server Disconnected");
      }
    };

    // ========================================
    // ANDROID DEVICE STATUS
    // ========================================

    const handleDeviceStatus = (data) => {
      console.log("📱 Android Device Status:", data);

      if (!mounted) return;

      if (data?.connected === true) {
        setConnected(true);
        setStatus("🟢 Android Connected");
      } else {
        setConnected(false);
        setStatus(
          data?.message || "⏳ Waiting for Android Device..."
        );
      }
    };

    // ========================================
    // SOCKET LISTENERS
    // ========================================

    socket.on("connect", handleSocketConnect);
    socket.on("disconnect", handleSocketDisconnect);
    socket.on("device-status", handleDeviceStatus);

    // Agar socket already connected hai
    if (socket.connected) {
      handleSocketConnect();
    }

    // ========================================
    // CLEANUP
    // ========================================

    return () => {
      mounted = false;

      socket.off("connect", handleSocketConnect);
      socket.off("disconnect", handleSocketDisconnect);
      socket.off("device-status", handleDeviceStatus);
    };
  }, []);

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 shadow-xl">

      {/* ========================================
          HEADER
      ======================================== */}

      <div className="flex justify-between items-center mb-6">

        <h2 className="text-2xl font-bold text-white">
          📱 Connect Android
        </h2>

        <span
          className={`px-3 py-1 rounded-full text-sm font-semibold ${
            connected
              ? "bg-green-500/20 text-green-400"
              : "bg-yellow-500/20 text-yellow-400"
          }`}
        >
          {connected ? "CONNECTED" : "WAITING"}
        </span>

      </div>

      {/* ========================================
          QR CODE
      ======================================== */}

      <div className="flex justify-center">

        <div className="bg-white rounded-2xl p-5 shadow-lg">

          <QRCodeCanvas
            value={qrValue}
            size={220}
            level="H"
          />

        </div>

      </div>

      {/* ========================================
          STATUS
      ======================================== */}

      <div className="mt-6 text-center">

        <h3
          className={`text-lg font-semibold ${
            connected
              ? "text-green-400"
              : "text-cyan-400"
          }`}
        >
          {status}
        </h3>

        <p className="text-slate-400 mt-2">
          Scan this QR using the QuickDrop Android App.
        </p>

        {/* ========================================
            BUTTONS
        ======================================== */}

        <div className="mt-6 flex justify-center gap-3">

          <button
            onClick={() =>
              navigator.clipboard.writeText(qrValue)
            }
            className="bg-cyan-500 hover:bg-cyan-600 px-5 py-2 rounded-lg text-white transition"
          >
            📋 Copy QR Data
          </button>

          <button
            onClick={() => window.location.reload()}
            className="bg-slate-700 hover:bg-slate-600 px-5 py-2 rounded-lg text-white transition"
          >
            🔄 Refresh
          </button>

        </div>

        {/* ========================================
            QR VALUE
        ======================================== */}

        <p className="text-xs text-slate-500 mt-5 break-all">
          {qrValue}
        </p>

      </div>

    </div>
  );
}