import { combineReducers } from '@reduxjs/toolkit';
import adminAuth from '../features/adminAuth/adminAuthSlice';
import dashboard from '../features/dashboard/dashboardSlice';
import users from '../features/users/usersSlice';
import rooms from '../features/rooms/roomsSlice';
import games from '../features/games/gamesSlice';
import reports from '../features/reports/reportsSlice';
import activity from '../features/activity/activitySlice';
import settings from '../features/settings/settingsSlice';
import permissions from '../features/permissions/permissionsSlice';
import robot from '../features/robot/robotSlice';
import adminSocket from '../features/socket/adminSocketSlice';
import rewards from '../features/rewards/rewardsAdminSlice';
import notifications from '../features/notifications/notificationsSlice';

export default combineReducers({
  adminAuth, dashboard, users, rooms, games, reports, activity, settings, permissions, robot, adminSocket, rewards, notifications,
});
