import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import { deleteMaterial, getMaterials, updateMaterial } from "../../../services/materials";
import { materialUploads, setUploadCompletedHandler } from "../../../services/materialUploads";
import { nextPage } from "../../../utils/materials";

const KEY = "course-materials";

/** A course's materials, a page at a time. */
export const useMaterials = (teacherId, courseId, search) =>
  useInfiniteQuery({
    queryKey: [KEY, teacherId, courseId, search],
    queryFn: ({ pageParam }) => getMaterials({ courseId, search, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    // The list stays while another search loads.
    placeholderData: (previous, query) => (query?.queryKey[2] === courseId ? previous : undefined),
    enabled: !!teacherId && !!courseId,
  });

const useChange = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }) });
};
export const useUpdateMaterial = () => useChange(updateMaterial);
export const useDeleteMaterial = () => useChange(deleteMaterial);

/** The uploads of a course that are going on, or failed. */
export const useMaterialUploads = (courseId) => {
  const uploads = useSyncExternalStore(materialUploads.subscribe, materialUploads.all, materialUploads.all);
  return uploads.filter((u) => u.courseId === courseId);
};

/**
 * Loads the list again when an upload is completed, then puts the upload away:
 * its material has taken its place. Used once, for the whole app.
 */
export const useCompletedUploads = () => {
  const queryClient = useQueryClient();
  useEffect(() => {
    setUploadCompletedHandler((upload) => {
      queryClient.invalidateQueries({ queryKey: [KEY] }).finally(() => materialUploads.dismiss(upload.key));
    });
    return () => setUploadCompletedHandler(null);
  }, [queryClient]);
};
