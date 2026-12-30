import { createSlice } from '@reduxjs/toolkit';

let nextToastId = 1;

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    toasts: [],
  },
  reducers: {
    addToast(state, action) {
      const id = nextToastId++;
      state.toasts.push({
        id,
        type: action.payload.type || 'success',
        title: action.payload.title || '',
        message: action.payload.message || '',
      });
      if (state.toasts.length > 4) state.toasts.shift();
    },
    removeToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const { addToast, removeToast } = uiSlice.actions;
export default uiSlice.reducer;
