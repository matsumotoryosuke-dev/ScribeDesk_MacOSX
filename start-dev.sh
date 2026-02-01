#!/bin/bash
# ScribeDesk Easy Launcher
# Double-click this file to start ScribeDesk

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "🚀 Starting ScribeDesk..."

# Kill any existing process on ports
pkill -f "python.*main.py" 2>/dev/null
pkill -f "nextron" 2>/dev/null
pkill -f "electron" 2>/dev/null
sleep 2
lsof -ti:8765 | xargs kill -9 2>/dev/null
lsof -ti:8888 | xargs kill -9 2>/dev/null
sleep 1

# Load .env file if it exists
if [ -f "$SCRIPT_DIR/.env" ]; then
    echo "📄 Loading .env file..."
    set -a
    source "$SCRIPT_DIR/.env"
    set +a
    echo "✅ HF_TOKEN set: ${HF_TOKEN:0:10}..."
fi

# Set flag to tell Electron not to start Python
export SCRIBEDESK_EXTERNAL_BACKEND=true

# Activate virtual environment
echo "🐍 Activating Python environment..."
source "$SCRIPT_DIR/python-backend/.venv/bin/activate"

# Start Python backend in background
echo "🔧 Starting Python backend..."
cd "$SCRIPT_DIR/python-backend"
python main.py &
PYTHON_PID=$!
cd "$SCRIPT_DIR"

# Wait for backend to start
echo "⏳ Waiting for backend to start..."
for i in {1..30}; do
    if curl -s http://127.0.0.1:8765/health > /dev/null 2>&1; then
        echo "✅ Backend is ready!"
        break
    fi
    sleep 1
done

# Start Electron app
echo "⚡ Starting Electron app..."
npm run dev

# Cleanup on exit
echo "🧹 Cleaning up..."
kill $PYTHON_PID 2>/dev/null
