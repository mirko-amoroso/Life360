// Basic runtime config for API and user.
// Adjust API_BASE_URL to your backend (e.g., https://localhost:7196)
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'https://localhost:7196';

// Placeholder user id header used by backend (X-User-Id)
export const USER_ID = process.env.EXPO_PUBLIC_USER_ID || 'demo-user-1';

