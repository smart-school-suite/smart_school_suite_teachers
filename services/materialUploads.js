import { uuid } from "expo";
import { createUploads } from "../utils/materialUploads";
import { getApiErrorMessage } from "../utils/safe";
import { discardFile, sendFile } from "./materialFile";
import { cancelUpload, completeUpload, startUpload } from "./materials";

let completedHandler = null;
/** Set by the materials list, to load a material that has just arrived. */
export const setUploadCompletedHandler = (handler) => {
  completedHandler = handler;
};

/** The app's uploads. They go on whatever screen is open. */
export const materialUploads = createUploads({
  api: { start: startUpload, complete: completeUpload, cancel: cancelUpload },
  send: sendFile,
  newId: () => uuid.v4(),
  messageOf: (error) => getApiErrorMessage(error, "The upload stopped. Please try again."),
  discard: discardFile,
  onCompleted: (upload) => completedHandler?.(upload),
});
