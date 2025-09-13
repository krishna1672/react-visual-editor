#!/bin/bash

echo "🚀 MongoDB Setup Helper for React Editor"
echo "========================================"
echo ""

# Check if MongoDB is running locally
echo "1. Checking if MongoDB is running locally..."
if command -v mongosh >/dev/null 2>&1; then
    if mongosh --eval "db.runCommand('ping')" --quiet >/dev/null 2>&1; then
        echo "✅ Local MongoDB is running!"
        echo "📝 Your .env.local should use: MONGODB_URI=mongodb://localhost:27017/react-editor"
    else
        echo "❌ MongoDB is installed but not running"
        echo "💡 Start it with: brew services start mongodb-community"
    fi
elif command -v mongo >/dev/null 2>&1; then
    if mongo --eval "db.runCommand('ping')" --quiet >/dev/null 2>&1; then
        echo "✅ Local MongoDB is running!"
        echo "📝 Your .env.local should use: MONGODB_URI=mongodb://localhost:27017/react-editor"
    else
        echo "❌ MongoDB is installed but not running"
        echo "💡 Start it with: brew services start mongodb-community"
    fi
else
    echo "❌ MongoDB is not installed locally"
    echo ""
    echo "🎯 Recommended Options:"
    echo ""
    echo "Option 1: Use MongoDB Atlas (Free Cloud Database) - RECOMMENDED"
    echo "  1. Go to https://cloud.mongodb.com"
    echo "  2. Create a free account"
    echo "  3. Create a new cluster"
    echo "  4. Get your connection string"
    echo "  5. Add to .env.local: MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/react-editor"
    echo ""
    echo "Option 2: Install MongoDB locally"
    echo "  On macOS: brew install mongodb-community"
    echo "  On Ubuntu: sudo apt install mongodb"
    echo ""
    echo "Option 3: Use Docker"
    echo "  docker run -d -p 27017:27017 --name mongodb mongo:latest"
    echo "  Then use: MONGODB_URI=mongodb://localhost:27017/react-editor"
fi

echo ""
echo "📄 Current .env.local configuration:"
if [ -f ".env.local" ]; then
    grep "MONGODB_URI" .env.local || echo "❌ MONGODB_URI not found in .env.local"
else
    echo "❌ .env.local file not found"
    echo "💡 Create .env.local with: MONGODB_URI=your_connection_string_here"
fi

echo ""
echo "🔧 Testing your configuration..."
echo "Run 'npm run dev' and check the console for connection status"