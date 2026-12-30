// The browser's side of materialFile.js.

export const sizeOf = (asset) => asset.size ?? asset.file?.size ?? 0;

export const sendFile = (file, target, { signal, onProgress }) =>
  new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(target.method, target.url);
    Object.entries(target.headers).forEach(([name, value]) => request.setRequestHeader(name, value));
    request.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    request.onload = () => resolve(request.status);
    request.onerror = () => reject(new Error("Network Error"));
    request.onabort = () => reject(new Error("Aborted"));
    signal.addEventListener("abort", () => request.abort(), { once: true });
    request.send(file.file);
  });

export const discardFile = () => {};
