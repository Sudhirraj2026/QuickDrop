function getFileIcon(fileName) {

  const ext = fileName.split(".").pop().toLowerCase();

  if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext))
    return "🖼️";

  if (["mp4", "mov", "avi", "mkv"].includes(ext))
    return "🎥";

  if (["mp3", "wav", "aac", "flac"].includes(ext))
    return "🎵";

  if (["pdf"].includes(ext))
    return "📕";

  if (["zip", "rar", "7z"].includes(ext))
    return "📦";

  if (["doc", "docx"].includes(ext))
    return "📘";

  if (["xls", "xlsx"].includes(ext))
    return "📗";

  if (["ppt", "pptx"].includes(ext))
    return "📙";

  if (["apk"].includes(ext))
    return "🤖";

  return "📄";

}

export default function TransferHistory({ history }) {

  return (

    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 mt-8 shadow-xl">

      <div className="flex justify-between items-center mb-6">

        <h2 className="text-2xl font-bold text-white">
          📜 Transfer History
        </h2>

        <span className="bg-cyan-500/20 text-cyan-400 px-3 py-1 rounded-full text-sm font-semibold">
          {history.length} Files
        </span>

      </div>

      {history.length === 0 ? (

        <div className="text-center py-10">

          <div className="text-6xl mb-4">
            📂
          </div>

          <p className="text-slate-400 text-lg">
            No transfers yet.
          </p>

          <p className="text-slate-500 text-sm mt-2">
            Upload a file to see transfer history.
          </p>

        </div>

      ) : (

        <div className="space-y-4">

          {history.map((file, index) => (

            <div
              key={index}
              className="flex items-center justify-between bg-slate-700 hover:bg-slate-600 transition-all duration-300 rounded-xl p-5 border border-slate-600"
            >

              <div className="flex items-center gap-4">

                <div className="text-4xl">

                  {getFileIcon(file.name)}

                </div>

                <div>

                  <p className="text-white font-semibold break-all">

                    {file.name}

                  </p>

                  <p className="text-slate-400 text-sm mt-1">

                    Uploaded Successfully

                  </p>

                </div>

              </div>

              <div className="text-right">

                <span className="text-green-400 font-bold">

                  ✅ {file.status}

                </span>

              </div>

            </div>

          ))}

        </div>

      )}

    </div>

  );

}