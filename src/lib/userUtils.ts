/**
 * User management utilities for component ownership
 */

const USER_ID_KEY = 'react-editor-user-id';
let isEnsuring = false; // Prevent multiple simultaneous API calls
let hasInitialized = false; // Track if we've already initialized the user

/**
 * Generate a unique user ID
 */
export function generateUserId(): string {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8);
  return `user_${timestamp}_${randomStr}`;
}

/**
 * Initialize user persistence (call once on app startup)
 */
export function initializeUser(): void {
  if (typeof window === 'undefined' || hasInitialized) return;
  
  hasInitialized = true;
  const userId = getCurrentUserIdSync();
  
  // Ensure user exists in MongoDB asynchronously (fire and forget)
  ensureUserInDB(userId).catch(error => {
    console.warn('Failed to initialize user in MongoDB:', error);
  });
}

/**
 * Get the current user ID from localStorage, or create one if it doesn't exist
 * Also ensures the user is persisted in MongoDB (with debouncing)
 */
export async function getCurrentUserId(): Promise<string> {
  if (typeof window === 'undefined') {
    // Server-side rendering fallback
    return 'temp_user';
  }

  try {
    let userId = localStorage.getItem(USER_ID_KEY);
    
    if (!userId) {
      userId = generateUserId();
      localStorage.setItem(USER_ID_KEY, userId);
    }
    
    // Only ensure user exists if not already doing so
    if (!isEnsuring) {
      ensureUserInDB(userId).catch(error => {
        console.warn('Failed to persist user to MongoDB:', error);
      });
    }
    
    return userId;
  } catch (error) {
    console.warn('Failed to access localStorage, using temporary user ID:', error);
    return 'temp_user';
  }
}

/**
 * Synchronous version for backward compatibility
 */
export function getCurrentUserIdSync(): string {
  if (typeof window === 'undefined') {
    // Server-side rendering fallback
    return 'temp_user';
  }

  try {
    let userId = localStorage.getItem(USER_ID_KEY);
    
    if (!userId) {
      userId = generateUserId();
      localStorage.setItem(USER_ID_KEY, userId);
      
      // Asynchronously ensure user exists in MongoDB (don't wait)
      ensureUserInDB(userId).catch(error => {
        console.warn('Failed to persist user to MongoDB:', error);
      });
    }
    
    return userId;
  } catch (error) {
    console.warn('Failed to access localStorage, using temporary user ID:', error);
    return 'temp_user';
  }
}

/**
 * Ensure a user exists in MongoDB, create if not
 */
async function ensureUserInDB(userId: string): Promise<void> {
  if (isEnsuring) return; // Prevent multiple simultaneous calls
  
  try {
    isEnsuring = true;
    const response = await fetch(`/api/user?userId=${encodeURIComponent(userId)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      // User doesn't exist, create them
      await fetch('/api/user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });
    }
  } catch (error) {
    console.warn('Failed to ensure user in MongoDB:', error);
    // Don't throw here - localStorage should still work as fallback
  } finally {
    isEnsuring = false;
  }
}

/**
 * Update user preferences in MongoDB
 */
export async function updateUserPreferences(preferences: Record<string, any>): Promise<boolean> {
  try {
    const userId = getCurrentUserIdSync();
    const response = await fetch('/api/user', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId, preferences }),
    });
    
    return response.ok;
  } catch (error) {
    console.warn('Failed to update user preferences:', error);
    return false;
  }
}

/**
 * Clear the current user ID (useful for testing or reset)
 */
export function clearUserId(): void {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(USER_ID_KEY);
    } catch (error) {
      console.warn('Failed to clear user ID from localStorage:', error);
    }
  }
}

/**
 * Check if a component belongs to the current user
 */
export function isMyComponent(componentUserId: string | undefined): boolean {
  const currentUserId = getCurrentUserIdSync();
  return componentUserId === currentUserId;
}
