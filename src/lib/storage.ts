import { ComponentData } from '@/types';
import { 
  saveComponentToDB, 
  getComponentFromDB, 
  getAllComponentsFromDB, 
  deleteComponentFromDB, 
  updateComponentInDB,
  getStorageInfoFromDB,
  generateId as generateDBId
} from './mongoStorage';

// In-memory store for fast access and fallback
const componentStore = new Map<string, ComponentData>();

// Storage keys for localStorage fallback
const STORAGE_KEY = 'react-editor-components';
const LAST_SYNC_KEY = 'react-editor-last-sync';

export function generateId(): string {
  return generateDBId();
}

// Check if we're in a server environment or if MongoDB is available
const isServer = typeof window === 'undefined';
const USE_MONGODB = !!process.env.MONGODB_URI; // Only use MongoDB if URI is configured

// Initialize storage from localStorage on first load (fallback)
function initializeStorage() {
  if (typeof window === 'undefined') return; // Skip on server-side
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const components: ComponentData[] = JSON.parse(stored);
      components.forEach(component => {
        componentStore.set(component.id!, component);
      });
      console.log(`Loaded ${components.length} components from localStorage`);
    }
  } catch (error) {
    console.error('Error loading components from localStorage:', error);
  }
}

// Persist current store to localStorage (fallback)
function persistToStorage() {
  if (typeof window === 'undefined') return; // Skip on server-side
  
  try {
    const components = Array.from(componentStore.values());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(components));
    localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
    console.log(`Persisted ${components.length} components to localStorage`);
  } catch (error) {
    console.error('Error persisting components to localStorage:', error);
  }
}

// Auto-initialize on module load for client-side
if (typeof window !== 'undefined') {
  initializeStorage();
}

export async function saveComponent(componentData: ComponentData): Promise<ComponentData> {
  const id = componentData.id || generateId();
  const savedComponent = {
    ...componentData,
    id,
    updatedAt: new Date().toISOString(),
  };
  
  // Try MongoDB first, fall back to localStorage
  if (USE_MONGODB) {
    try {
      const result = await saveComponentToDB(savedComponent);
      // Also update in-memory store for fast access
      componentStore.set(id, result);
      return result;
    } catch (error) {
      console.warn('MongoDB save failed, using localStorage fallback:', error);
    }
  }
  
  // Fallback to localStorage and in-memory
  componentStore.set(id, savedComponent);
  persistToStorage();
  return savedComponent;
}

export async function getComponent(id: string): Promise<ComponentData | null> {
  // Check in-memory first for speed
  const cached = componentStore.get(id);
  if (cached) {
    return cached;
  }
  
  // Try MongoDB
  if (USE_MONGODB) {
    try {
      const result = await getComponentFromDB(id);
      if (result) {
        // Cache in memory for faster subsequent access
        componentStore.set(id, result);
        return result;
      }
    } catch (error) {
      console.warn('MongoDB get failed, using localStorage fallback:', error);
    }
  }
  
  return null;
}

export async function getAllComponents(userId?: string): Promise<ComponentData[]> {
  // Try MongoDB first
  if (USE_MONGODB) {
    try {
      const components = await getAllComponentsFromDB(userId);
      // Update in-memory store
      components.forEach(component => {
        componentStore.set(component.id!, component);
      });
      return components;
    } catch (error) {
      console.warn('MongoDB getAllComponents failed, using localStorage fallback:', error);
    }
  }
  
  // Fallback to in-memory/localStorage
  const components = Array.from(componentStore.values());
  return userId 
    ? components.filter(component => component.userId === userId)
    : components;
}

export async function deleteComponent(id: string): Promise<boolean> {
  let deleted = false;
  
  // Try MongoDB first
  if (USE_MONGODB) {
    try {
      deleted = await deleteComponentFromDB(id);
    } catch (error) {
      console.warn('MongoDB delete failed, using localStorage fallback:', error);
    }
  }
  
  // Always remove from in-memory store and localStorage
  const localDeleted = componentStore.delete(id);
  persistToStorage();
  
  return deleted || localDeleted;
}

export async function updateComponent(id: string, updates: Partial<ComponentData>): Promise<ComponentData | null> {
  // Try MongoDB first
  if (USE_MONGODB) {
    try {
      const updated = await updateComponentInDB(id, updates);
      if (updated) {
        // Update in-memory store
        componentStore.set(id, updated);
        return updated;
      }
    } catch (error) {
      console.warn('MongoDB update failed, using localStorage fallback:', error);
    }
  }
  
  // Fallback to in-memory/localStorage
  const existing = componentStore.get(id);
  if (!existing) return null;
  
  const updated = {
    ...existing,
    ...updates,
    id, // Ensure ID doesn't change
    updatedAt: new Date().toISOString(),
  };
  
  componentStore.set(id, updated);
  persistToStorage();
  return updated;
}

// Export functions for manual storage management
export function clearAllComponents(): void {
  componentStore.clear();
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LAST_SYNC_KEY);
  }
}

export function exportComponents(): string {
  const components = Array.from(componentStore.values());
  return JSON.stringify(components, null, 2);
}

export function importComponents(jsonData: string): { success: boolean; count: number; error?: string } {
  try {
    const components: ComponentData[] = JSON.parse(jsonData);
    
    if (!Array.isArray(components)) {
      return { success: false, count: 0, error: 'Invalid data format' };
    }
    
    let count = 0;
    components.forEach(component => {
      if (component.serializedComponent && component.code) {
        const id = component.id || generateId();
        const validComponent = {
          ...component,
          id,
          importedAt: new Date().toISOString(),
        };
        componentStore.set(id, validComponent);
        count++;
      }
    });
    
    persistToStorage();
    return { success: true, count };
  } catch (error) {
    return { 
      success: false, 
      count: 0, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

export async function getStorageInfo(): Promise<{ count: number; lastSync: string | null; storageSize: number }> {
  // Try MongoDB first
  if (USE_MONGODB) {
    try {
      return await getStorageInfoFromDB();
    } catch (error) {
      console.warn('MongoDB getStorageInfo failed, using localStorage fallback:', error);
    }
  }
  
  // Fallback to localStorage
  const components = Array.from(componentStore.values());
  const lastSync = typeof window !== 'undefined' 
    ? localStorage.getItem(LAST_SYNC_KEY) 
    : null;
  
  let storageSize = 0;
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEY);
    storageSize = stored ? new Blob([stored]).size : 0;
  }
  
  return {
    count: components.length,
    lastSync,
    storageSize,
  };
}
