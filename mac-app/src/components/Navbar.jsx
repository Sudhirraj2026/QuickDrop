export default function Navbar() {
  return (
    <nav className="flex items-center justify-between px-8 py-5 bg-slate-900 border-b border-slate-700 shadow-lg">

      {/* Left */}
      <div className="flex items-center gap-4">

        <div className="w-12 h-12 rounded-xl bg-cyan-500 flex items-center justify-center text-2xl shadow-lg">
          🚀
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white">
            QuickDrop
          </h1>

          <p className="text-sm text-slate-400">
            Android ↔ Mac File Transfer
          </p>
        </div>

      </div>

      {/* Right */}
      <div className="flex items-center gap-4">

        <div className="flex items-center gap-2 bg-slate-800 px-4 py-2 rounded-lg border border-slate-700">

          <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></div>

          <span className="text-green-400 font-medium">
            Server Online
          </span>

        </div>

        <button className="bg-cyan-500 hover:bg-cyan-600 text-white px-5 py-2 rounded-lg transition-all duration-300 shadow-lg hover:scale-105">
          ⚙ Settings
        </button>

      </div>

    </nav>
  );
}