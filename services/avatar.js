import axiosInstance from "../axios/authAxios";

const EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** The picked image as a multipart file: the File itself on web, { uri, name, type } on a phone. */
const toFormFile = (asset) => {
  const type = asset?.mimeType && EXTENSIONS[asset.mimeType] ? asset.mimeType : "image/jpeg";
  if (asset?.file) return asset.file;
  return { uri: asset.uri, name: asset.fileName || `profile.${EXTENSIONS[type]}`, type };
};

/**
 * POST school-asset/teacher-avatar/upload (multipart, field "picture").
 * Resolves with the new avatar: { id, object_key, url, ... }.
 */
export const uploadTeacherAvatar = async (asset, onProgress) => {
  const form = new FormData();
  form.append("picture", toFormFile(asset));
  const response = await axiosInstance.post("school-asset/teacher-avatar/upload", form, {
    timeout: 120000,
    onUploadProgress: (event) => {
      if (onProgress && event?.total) onProgress(Math.min(1, event.loaded / event.total));
    },
  });
  return response.data?.data ?? null;
};

/** DELETE school-asset/teacher-avatar/remove */
export const removeTeacherAvatar = async () => {
  const response = await axiosInstance.delete("school-asset/teacher-avatar/remove");
  return response.data;
};
