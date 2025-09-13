'use client';

import { useEffect } from 'react';
import { initializeUser } from '@/lib/userUtils';

export function UserInitializer() {
  useEffect(() => {
    // Initialize user persistence once on app startup
    initializeUser();
  }, []);

  return null; // This component doesn't render anything
}