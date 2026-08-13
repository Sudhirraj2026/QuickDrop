import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import QRCard from "../components/QRCard";
import DropZone from "../components/DropZone";
import TransferHistory from "../components/TransferHistory";
import socket from "../services/socket";

export default function Home() {

    const [history, setHistory] = useState([]);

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

    // Android → Mac
    useEffect(() => {

        const handleIncomingFile = (file) => {

            console.log("📥 Incoming File:", file);

            addHistory({
                name: file.fileName,
                size: file.fileSize,
                direction: "Received",
            });

        };

        socket.on("incoming-file", handleIncomingFile);

        return () => {
            socket.off("incoming-file", handleIncomingFile);
        };

    }, []);

    return (
        <div className="min-h-screen">

            <Navbar />

            <main className="max-w-7xl mx-auto px-6 py-8">

                {/* Dashboard Header */}

                <div className="mb-8">

                    <h1 className="text-4xl font-bold text-white">
                        QuickDrop Dashboard
                    </h1>

                    <p className="text-slate-400 mt-2">
                        Securely transfer files between your Mac and Android over the same Wi-Fi network.
                    </p>

                </div>

                {/* QR + Drop Zone */}

                <div className="grid lg:grid-cols-2 gap-8 items-start">

                    <QRCard />

                    <DropZone addHistory={addHistory} />

                </div>

                {/* Transfer History */}

                <div className="mt-8">

                    <TransferHistory history={history} />

                </div>

            </main>

        </div>
    );
}