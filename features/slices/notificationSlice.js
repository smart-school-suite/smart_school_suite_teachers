import { createSlice } from "@reduxjs/toolkit";

// Notifications on this phone. The notifications themselves (list, unread
// count, read status) belong to the API and live in React Query like all
// other school data, so there is one copy of them. Not persisted: it is
// read again at every start.
const initialState = {
  // See the states in services/push/pushService.js.
  push: { permission: "unknown", canAskAgain: true, registered: null, problem: null },
  // Where a tapped notification leads, until the teacher is signed in and the
  // screens are ready.
  destination: null,
};

const notificationSlice = createSlice({
  name: "notification",
  initialState,
  reducers: {
    pushStateChanged: (state, action) => {
      state.push = action.payload;
    },
    notificationOpened: (state, action) => {
      state.destination = action.payload;
    },
    destinationReached: (state) => {
      state.destination = null;
    },
  },
});

export const { pushStateChanged, notificationOpened, destinationReached } = notificationSlice.actions;
export default notificationSlice.reducer;
