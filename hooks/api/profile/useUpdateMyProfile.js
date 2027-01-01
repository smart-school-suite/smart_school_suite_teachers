import { useMutation } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { handleSetAuthUser } from "../../../features/slices/authSlice";
import { updateMyProfile } from "../../../services/account";

/** Saves the teacher's own details. The answer is the teacher as /me returns them, so the session's copy is replaced with it. */
export const useUpdateMyProfile = () => {
  const dispatch = useDispatch();
  return useMutation({
    mutationFn: updateMyProfile,
    onSuccess: (body) => {
      const user = body?.data;
      if (user?.id) dispatch(handleSetAuthUser({ user }));
    },
  });
};
