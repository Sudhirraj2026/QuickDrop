import { useRef, useState } from "react";
import api from "../services/api";

function isImage(file) {
  return file && file.type.startsWith("image/");
}

export default function DropZone({ addHistory }) {

  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [progress, setProgress] = useState(0);

  const handleFile = async (file) => {

    if (!file) return;

    setSelectedFile(file);
    setProgress(0);

    const formData = new FormData();

    // IMPORTANT:
    // This upload is coming from Mac.
    formData.append("deviceType", "mac");
    formData.append("file", file);

    try {

      const res = await api.post("/upload/mac", formData, {

        headers: {
          "Content-Type": "multipart/form-data",
          "X-QuickDrop-Device": "mac",
        },

        onUploadProgress: (event) => {

          const percent = Math.round(
            (event.loaded * 100) / event.total
          );

          setProgress(percent);

        },

      });

      setProgress(100);

      setTimeout(() => {

        addHistory(file);

        alert("✅ File Uploaded Successfully!");

        setSelectedFile(null);

        setProgress(0);

      }, 700);

      console.log(res.data);

    } catch (err) {

      console.error(err);

      alert("❌ Upload Failed");

      setProgress(0);

    }

  };

  const handleDrop = (e) => {

    e.preventDefault();

    Array.from(e.dataTransfer.files).forEach((file) => {

      handleFile(file);

    });

  };

  return (

    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 shadow-xl">

      <div className="flex justify-between items-center mb-6">

        <h2 className="text-2xl font-bold text-white">
          📂 File Transfer
        </h2>

        <span className="bg-cyan-500/20 text-cyan-400 px-3 py-1 rounded-full text-sm font-semibold">
          Ready
        </span>

      </div>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current.click()}
        className="border-2 border-dashed border-cyan-400 rounded-2xl h-72 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-700 hover:shadow-2xl hover:shadow-cyan-500/30 transition-all duration-300"
      >

        <div className="text-7xl mb-5">
          📁
        </div>

        <h3 className="text-white text-xl font-semibold">
          Drag & Drop Files
        </h3>

        <p className="text-slate-400 mt-2">
          or Click to Browse
        </p>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            Array.from(e.target.files).forEach((file) =>
              handleFile(file)
            );
          }}
        />

      </div>

      {selectedFile && (

        <div className="mt-8 bg-slate-700 rounded-xl p-5">

          {isImage(selectedFile) && (

            <img
              src={URL.createObjectURL(selectedFile)}
              alt="Preview"
              className="w-36 h-36 object-cover rounded-xl border border-slate-600 mb-5 mx-auto"
            />

          )}

          <h3 className="text-green-400 text-lg font-bold">
            Selected File
          </h3>

          <div className="mt-3 space-y-2">

            <p className="text-white">
              📄 {selectedFile.name}
            </p>

            <p className="text-slate-300">
              📦 {(selectedFile.size / 1024).toFixed(2)} KB
            </p>

          </div>

          <div className="mt-5">

            <div className="w-full bg-slate-600 rounded-full h-3 overflow-hidden">

              <div
                className="bg-cyan-400 h-3 rounded-full transition-all duration-300"
                style={{
                  width: `${progress}%`,
                }}
              />

            </div>

            <p className="text-cyan-300 mt-3 font-semibold">

              {progress === 100
                ? "✅ Upload Complete"
                : `Uploading... ${progress}%`}

            </p>

          </div>

        </div>

      )}

    </div>

  );

}