import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { generateUserId } from '@/lib/userUtils';

// GET /api/user - Get or create user
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }
    
    // Try to find existing user
    let user = await User.findOne({ userId });
    
    if (!user) {
      // Create new user if not found
      user = new User({ userId });
      await user.save();
    } else {
      // Update last visit for existing user
      user.lastVisit = new Date();
      await user.save();
    }
    
    return NextResponse.json({
      userId: user.userId,
      createdAt: user.createdAt,
      lastVisit: user.lastVisit,
      preferences: user.preferences,
    });
  } catch (error) {
    console.error('Error handling user:', error);
    return NextResponse.json(
      { error: 'Failed to handle user' },
      { status: 500 }
    );
  }
}

// POST /api/user - Create new user
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    
    const body = await request.json();
    const { userId, email, preferences } = body;
    
    const userIdToUse = userId || generateUserId();
    
    // Check if user already exists
    const existingUser = await User.findOne({ userId: userIdToUse });
    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 409 }
      );
    }
    
    // Create new user
    const user = new User({
      userId: userIdToUse,
      email,
      preferences,
    });
    
    await user.save();
    
    return NextResponse.json({
      userId: user.userId,
      createdAt: user.createdAt,
      lastVisit: user.lastVisit,
      preferences: user.preferences,
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    );
  }
}

// PUT /api/user - Update user preferences
export async function PUT(request: NextRequest) {
  try {
    await connectDB();
    
    const body = await request.json();
    const { userId, email, preferences } = body;
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }
    
    const user = await User.findOne({ userId });
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    // Update user data
    if (email !== undefined) user.email = email;
    if (preferences) user.preferences = { ...user.preferences, ...preferences };
    
    await user.save();
    
    return NextResponse.json({
      userId: user.userId,
      createdAt: user.createdAt,
      lastVisit: user.lastVisit,
      email: user.email,
      preferences: user.preferences,
    });
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}