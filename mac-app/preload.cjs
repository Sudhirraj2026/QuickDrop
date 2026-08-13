const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("quickDrop", {

  saveFileToDownloads: (file) => {

    return ipcRenderer.invoke(
      "save-file-to-downloads",
      file
    );

  }

});