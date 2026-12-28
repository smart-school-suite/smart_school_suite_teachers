import axios from "axios";
import { API_TIMEOUT_MS, API_URL } from "../constants/api";
import { STORAGE_KEYS, secureStorage } from "../utils/securesStore";
import { isInactiveError } from "../utils/accountActivation";
import { BRANCH_HEADER, isBranchLost } from "../utils/schoolBranches";

const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: API_TIMEOUT_MS,
});

// Set by the AuthProvider so an expired or revoked session logs the user out
// instead of leaving every screen failing.
let unauthorizedHandler = null;
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

// Set by the AuthProvider: a teacher whose account activation is missing or
// has ended is signed out and shown the "account not activated" page.
let inactiveHandler = null;
export const setInactiveHandler = (handler) => {
  inactiveHandler = handler;
};

// Set by the AuthProvider: the chosen school branch can't be used any more, so
// the app continues in another one and has to load that branch's data.
let branchLostHandler = null;
export const setBranchLostHandler = (handler) => {
  branchLostHandler = handler;
};

axiosInstance.interceptors.request.use(async (config) => {
  const [apiKey, authToken, branchId] = await Promise.all([
    secureStorage.getItem(STORAGE_KEYS.API_KEY),
    secureStorage.getItem(STORAGE_KEYS.AUTH_TOKEN),
    secureStorage.getItem(STORAGE_KEYS.SCHOOL_BRANCH),
  ]);

  config.headers = config.headers ?? {};
  if (apiKey) config.headers["API-KEY"] = apiKey;
  if (authToken) config.headers["Authorization"] = `Bearer ${authToken}`;
  // A request can name a branch itself (switching tries the new one first).
  if (branchId && !config.branchDropped && !config.headers[BRANCH_HEADER]) config.headers[BRANCH_HEADER] = branchId;
  config.headers["Accept"] = "application/json";
  // Uploads (FormData) keep the multipart type axios gives them, with its boundary.
  const isUpload = typeof FormData !== "undefined" && config.data instanceof FormData;
  if (!isUpload && !config.headers["Content-Type"]) {
    config.headers["Content-Type"] = "application/json";
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    // The branch the app works in was closed to the teacher: try again without
    // it, and the API answers for another of their branches if one is open.
    // Trying out a branch (tryBranch) leaves the current one as it is.
    if (isBranchLost(error) && !error.config.tryBranch) {
      const lost = error.config.headers[BRANCH_HEADER];
      if ((await secureStorage.getItem(STORAGE_KEYS.SCHOOL_BRANCH)) === lost) {
        await secureStorage.removeItem(STORAGE_KEYS.SCHOOL_BRANCH);
        // Not awaited: it loads the teacher again through this client.
        Promise.resolve(branchLostHandler?.()).catch(() => {});
      }
      const config = { ...error.config, branchDropped: true };
      config.headers = { ...error.config.headers };
      delete config.headers[BRANCH_HEADER];
      return axiosInstance.request(config);
    }
    if (error?.config?.tryBranch && error.response?.status === 403) return Promise.reject(error);
    if (
      error?.response?.status === 401 &&
      typeof unauthorizedHandler === "function"
    ) {
      try {
        unauthorizedHandler();
      } catch (handlerError) {
        console.warn("Unauthorized handler failed", handlerError);
      }
    }
    if (isInactiveError(error) && typeof inactiveHandler === "function") {
      try {
        inactiveHandler(error);
      } catch (handlerError) {
        console.warn("Inactive account handler failed", handlerError);
      }
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
