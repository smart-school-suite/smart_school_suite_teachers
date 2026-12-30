import axiosInstance from "../axios/authAxios";

const data = (response) => response.data?.data;

/** One page of a course's materials; `meta` has the pages and the file limits. */
export const getMaterials = async ({ courseId, search, page = 1 }) => {
  const response = await axiosInstance.get("course/teacher/materials", {
    params: { course_id: courseId, search: search || undefined, page, per_page: 20 },
  });
  return response.data;
};

/** Any of { title, description, published }. */
export const updateMaterial = async ({ id, ...changes }) => data(await axiosInstance.patch(`course/teacher/materials/${id}`, changes));

export const deleteMaterial = async (id) => data(await axiosInstance.delete(`course/teacher/materials/${id}`));

/** A link that opens the file, for a few minutes. */
export const getMaterialLink = async (id) => data(await axiosInstance.post(`course/teacher/materials/${id}/download`));

/** Where to send a file, or its material if this upload was already finished. */
export const startUpload = async (upload) =>
  data(
    await axiosInstance.post(`course/teacher/courses/${upload.courseId}/material-uploads`, {
      client_upload_id: upload.clientId,
      filename: upload.file.name,
      mime_type: upload.file.mimeType,
      size_bytes: upload.file.size,
      title: upload.title,
      description: upload.description || undefined,
      publish: upload.publish,
    }),
  );

/** The API checks what arrived, which takes longer than a usual request. */
export const completeUpload = async (id) => data(await axiosInstance.post(`course/teacher/material-uploads/${id}/complete`, null, { timeout: 60000 }));

export const cancelUpload = async (id) => data(await axiosInstance.delete(`course/teacher/material-uploads/${id}`));
