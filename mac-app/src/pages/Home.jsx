import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import QRCard from "../components/QRCard";
import DropZone from "../components/DropZone";
import TransferHistory from "../components/TransferHistory";
import socket from "../services/socket";

export default function Home() {

    const [history, setHistory] = useState([]);
    const [androidConnected, setAndroidConnected] = useState(false);



    const addHistory = (file) => {

        setHistory((prev) => [
            {
                name: file.name,
                status: "Success",
                size: file.size || 0,
                time: new Date().toLocaleTimeString(),
                direction: file.direction || "Sent",
            },
            ...prev,
        ]);

    };

    useEffect(() => {

        const handleDeviceStatus = (data) => {

            console.log("📱 Device Status:", data);

            setAndroidConnected(
                data?.connected === true
            );

        };

        socket.on(
            "device-status",
            handleDeviceStatus
        );

        const handleIncomingFile = (file) => {
            console.log(
                "📥 Android → Mac:",
                file
            );

            addHistory({
                transferId: file?.transferId,
                name:
                    file?.fileName ||
                    file?.originalName ||
                    file?.name ||
                    "Unknown File",
                size:
                    file?.fileSize ||
                    file?.size ||
                    0,
                direction: "Received",
            });
        };
        socket.on(
            "incoming-file",
            handleIncomingFile
        );

        return () => {

            socket.off(
                "device-status",
                handleDeviceStatus
            );

            socket.off(
                "incoming-file",
                handleIncomingFile
            );

        };

    }, []);

    return (

        <div className="min-h-screen">

            <Navbar />

            <main className="max-w-7xl mx-auto px-6 py-8">

                <div className="mb-8">

                    <h1 className="text-4xl font-bold text-white">
                        QuickDrop Dashboard
                    </h1>

                    <p className="text-slate-400 mt-2">
                        Securely transfer files between your Mac and Android over the same Wi-Fi network.
                    </p>

                    <div className="mt-4">

                        {androidConnected ? (

                            <span className="inline-flex items-center gap-2 bg-green-500/20 text-green-400 px-4 py-2 rounded-lg border border-green-500/30">
                                🟢 Android Connected
                            </span>

                        ) : (

                            <span className="inline-flex items-center gap-2 bg-slate-700 text-slate-400 px-4 py-2 rounded-lg border border-slate-600">
                                ⚪ Android Not Connected
                            </span>

                        )}

                    </div>

                </div>

                <div className="grid lg:grid-cols-2 gap-8 items-start">

                    <QRCard />

                    <DropZone
                        addHistory={addHistory}
                    />

                </div>

                <div className="mt-8">

                    <TransferHistory
                        history={history}
                    />

                </div>

            </main>

        </div>

    );
}
