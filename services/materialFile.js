import { File, UploadType } from "expo-file-system";

/** The size of a picked file, for the phones whose picker doesn't say. */
export const sizeOf = (asset) => {
  if (asset.size > 0) return asset.size;
  try {
    return new File(asset.uri).size ?? 0;
  } catch {
    return 0;
  }
};

/** Sends a file straight to storage. Gives the HTTP status. */
export const sendFile = async (file, target, { signal, onProgress }) => {
  const result = await new File(file.uri)
    .createUploadTask(target.url, {
      httpMethod: target.method,
      uploadType: UploadType.BINARY_CONTENT,
      headers: target.headers,
      signal,
      onProgress: ({ bytesSent, totalBytes }) => totalBytes > 0 && onProgress(bytesSent / totalBytes),
    })
    .uploadAsync();
  return result.status;
};

/** Deletes the copy the document picker made. */
export const discardFile = (file) => {
  try {
    const copy = new File(file.uri);
    if (copy.exists) copy.delete();
  } catch {
    // The phone empties this folder by itself when it needs the space.
  }
};
