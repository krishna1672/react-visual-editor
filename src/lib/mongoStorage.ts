import connectDB from '@/lib/mongodb';
import Component from '@/models/Component';
import { ComponentData } from '@/types';

// MongoDB storage functions
export async function saveComponentToDB(componentData: ComponentData): Promise<ComponentData> {
  await connectDB();
  
  const id = componentData.id || generateId();
  const savedComponent = {
    ...componentData,
    id,
    updatedAt: new Date().toISOString(),
  };
  
  // Debug logging
  console.log('Saving component to DB:', {
    id: savedComponent.id,
    name: savedComponent.name,
    userId: savedComponent.userId,
    userIdType: typeof savedComponent.userId
  });
  
  try {
    // Use upsert to update or create
    const result = await Component.findOneAndUpdate(
      { id },
      savedComponent,
      { 
        upsert: true, 
        new: true,
        setDefaultsOnInsert: true 
      }
    );
    
    return {
      id: result.id,
      name: result.name,
      code: result.code,
      serializedComponent: result.serializedComponent,
      userId: result.userId,
      createdAt: result.createdAt.toISOString(),
      updatedAt: result.updatedAt.toISOString(),
    };
  } catch (error) {
    console.error('Error saving component to DB:', error);
    throw new Error('Failed to save component');
  }
}

export async function getComponentFromDB(id: string): Promise<ComponentData | null> {
  await connectDB();
  
  try {
    const component = await Component.findOne({ id });
    if (!component) return null;
    
    return {
      id: component.id,
      name: component.name,
      code: component.code,
      serializedComponent: component.serializedComponent,
      userId: component.userId,
      createdAt: component.createdAt.toISOString(),
      updatedAt: component.updatedAt.toISOString(),
    };
  } catch (error) {
    console.error('Error getting component from DB:', error);
    return null;
  }
}

export async function getAllComponentsFromDB(userId?: string): Promise<ComponentData[]> {
  await connectDB();
  
  try {
    const filter = userId ? { userId } : {};
    const components = await Component.find(filter).sort({ updatedAt: -1 });
    
    return components.map(component => ({
      id: component.id,
      name: component.name,
      code: component.code,
      serializedComponent: component.serializedComponent,
      userId: component.userId,
      createdAt: component.createdAt.toISOString(),
      updatedAt: component.updatedAt.toISOString(),
    }));
  } catch (error) {
    console.error('Error getting components from DB:', error);
    return [];
  }
}

export async function deleteComponentFromDB(id: string): Promise<boolean> {
  await connectDB();
  
  try {
    const result = await Component.findOneAndDelete({ id });
    return !!result;
  } catch (error) {
    console.error('Error deleting component from DB:', error);
    return false;
  }
}

export async function updateComponentInDB(id: string, updates: Partial<ComponentData>): Promise<ComponentData | null> {
  await connectDB();
  
  try {
    const updated = await Component.findOneAndUpdate(
      { id },
      { 
        ...updates,
        updatedAt: new Date(),
      },
      { new: true }
    );
    
    if (!updated) return null;
    
    return {
      id: updated.id,
      name: updated.name,
      code: updated.code,
      serializedComponent: updated.serializedComponent,
      userId: updated.userId,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  } catch (error) {
    console.error('Error updating component in DB:', error);
    return null;
  }
}

export async function getStorageInfoFromDB(userId?: string): Promise<{ count: number; lastSync: string | null; storageSize: number }> {
  await connectDB();
  
  try {
    const filter = userId ? { userId } : {};
    const count = await Component.countDocuments(filter);
    const lastComponent = await Component.findOne(filter).sort({ updatedAt: -1 });
    
    return {
      count,
      lastSync: lastComponent ? lastComponent.updatedAt.toISOString() : null,
      storageSize: 0, // MongoDB size calculation would require aggregation
    };
  } catch (error) {
    console.error('Error getting storage info from DB:', error);
    return { count: 0, lastSync: null, storageSize: 0 };
  }
}

// Helper function
export function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}