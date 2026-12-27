import axiosInstance from "../axios/authAxios";

/**
 * Changes the signed-in teacher's password. The API signs out the teacher's
 * other devices; this one stays signed in.
 */
export const changePassword = async ({ current_password, new_password }) => {
  const response = await axiosInstance.post("auth/teacher/password/change", { current_password, new_password });
  return response.data;
};

/**
 * The signed-in teacher's account activation: { active, status, activated_at,
 * expires_at, days_left }.
 */
export const getAccountActivation = async () => {
  const response = await axiosInstance.get("auth/teacher/subscription");
  return response.data?.data ?? null;
};
