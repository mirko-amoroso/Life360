// Basic runtime config for API and user.
// NOTE: Backend launchSettings exposes HTTP on 5104 and HTTPS on 7039.
// Default to HTTP:5104 for dev unless EXPO_PUBLIC_API_BASE_URL is set.
// On Android emulator use http://10.0.2.2:5104, on device use your PC LAN IP.
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://192.168.1.202:5104';

// Placeholder user id header used by backend (X-User-Id)
export const USER_ID = process.env.EXPO_PUBLIC_USER_ID || 'demo-user-1';

