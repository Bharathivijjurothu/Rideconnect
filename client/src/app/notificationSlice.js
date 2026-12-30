import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../services/api';

export const fetchNotifications = createAsyncThunk('notifications/fetch', async () => {
  const { data } = await api.get('/notifications');
  return data;
});

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: {
    items: [],
    unreadCount: 0,
  },
  reducers: {
    pushNotification(state, action) {
      state.items.unshift(action.payload);
      state.unreadCount += 1;
    },
    markAllReadLocal(state) {
      state.items = state.items.map((n) => ({ ...n, isRead: true }));
      state.unreadCount = 0;
    },
    resetNotifications(state) {
      state.items = [];
      state.unreadCount = 0;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchNotifications.fulfilled, (state, action) => {
      state.items = action.payload.notifications || [];
      state.unreadCount = action.payload.unreadCount || 0;
    });
  },
});

export const { pushNotification, markAllReadLocal, resetNotifications } = notificationSlice.actions;
export default notificationSlice.reducer;
