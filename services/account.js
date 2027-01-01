import axiosInstance from "../axios/authAxios";
import { BRANCH_HEADER } from "../utils/schoolBranches";

/**
 * Changes the signed-in teacher's password. The API signs out the teacher's
 * other devices; this one stays signed in.
 */
export const changePassword = async ({ current_password, new_password }) => {
  const response = await axiosInstance.post("auth/teacher/password/change", { current_password, new_password });
  return response.data;
};

/** The school branches the teacher works in, the one in use marked is_current. */
export const getSchoolBranches = async () => {
  const response = await axiosInstance.get("auth/teacher/branches");
  return response.data?.data ?? [];
};

/** What each of the teacher's schools records about them: specialties, levels, qualifications, status. */
export const getTeacherSchools = async () => {
  const response = await axiosInstance.get("auth/teacher/schools");
  return response.data?.data ?? [];
};

/** The teacher as they are in another branch; fails when they can't use it. */
export const getTeacherInBranch = async (branchId) => {
  const response = await axiosInstance.get("auth/teacher/me", {
    headers: { [BRANCH_HEADER]: branchId },
    tryBranch: true,
  });
  return response.data?.data ?? null;
};

/**
 * The signed-in teacher's account activation: { active, status, activated_at,
 * expires_at, days_left }.
 */
export const getAccountActivation = async () => {
  const response = await axiosInstance.get("auth/teacher/subscription");
  return response.data?.data ?? null;
};

/** PATCH auth/teacher/profile: the teacher changes their own username, phone or address (only the fields given). */
export const updateMyProfile = async (changes) => {
  const response = await axiosInstance.patch("auth/teacher/profile", changes);
  return response.data;
};
