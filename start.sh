#!/bin/bash

# ── MMSS Billing Software — Start Script ──────────────────────────────────────
# Starts FastAPI backend (port 8001) and Next.js frontend (port 3001)
# Usage: ./start.sh
# Stop:  Ctrl+C  (kills both servers)

ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND_PORT=8001
FRONTEND_PORT=3001

GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}   MMSS Billing Software — Starting Up     ${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# ── Kill any existing processes on the ports ──────────────────────────────────
cleanup_port() {
  local port=$1
  local pid
  pid=$(lsof -ti tcp:"$port" 2>/dev/null)
  if [ -n "$pid" ]; then
    echo -e "${YELLOW}  Port $port in use (PID $pid) — stopping it...${NC}"
    kill "$pid" 2>/dev/null
    sleep 1
  fi
}

cleanup_port $BACKEND_PORT
cleanup_port $FRONTEND_PORT

# ── Cleanup on Ctrl+C ─────────────────────────────────────────────────────────
BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  echo ""
  echo -e "${YELLOW}  Stopping servers...${NC}"
  [ -n "$BACKEND_PID" ]  && kill "$BACKEND_PID"  2>/dev/null
  [ -n "$FRONTEND_PID" ] && kill "$FRONTEND_PID" 2>/dev/null
  wait
  echo -e "${GREEN}  Done. Goodbye!${NC}"
  echo ""
  exit 0
}

trap cleanup SIGINT SIGTERM

# ── Start Backend ─────────────────────────────────────────────────────────────
echo -e "${BLUE}▶  Starting Backend (FastAPI)...${NC}"
cd "$ROOT/backend"
python3 -m uvicorn main:app --reload --port $BACKEND_PORT \
  --log-level warning \
  >> "$ROOT/logs/backend.log" 2>&1 &
BACKEND_PID=$!

# Wait for backend to be ready
echo -n "   Waiting for backend"
for i in $(seq 1 15); do
  sleep 1
  if curl -s "http://localhost:$BACKEND_PORT/" > /dev/null 2>&1; then
    echo -e " ${GREEN}✓${NC}"
    break
  fi
  echo -n "."
  if [ "$i" -eq 15 ]; then
    echo -e " ${RED}✗ Backend failed to start. Check logs/backend.log${NC}"
    cleanup
  fi
done

# ── Start Frontend ────────────────────────────────────────────────────────────
echo -e "${BLUE}▶  Starting Frontend (Next.js)...${NC}"
cd "$ROOT/frontend"
npm run dev -- --port $FRONTEND_PORT \
  >> "$ROOT/logs/frontend.log" 2>&1 &
FRONTEND_PID=$!

# Wait for frontend to be ready
echo -n "   Waiting for frontend"
for i in $(seq 1 30); do
  sleep 1
  if curl -s "http://localhost:$FRONTEND_PORT/" > /dev/null 2>&1; then
    echo -e " ${GREEN}✓${NC}"
    break
  fi
  echo -n "."
  if [ "$i" -eq 30 ]; then
    echo -e " ${RED}✗ Frontend failed to start. Check logs/frontend.log${NC}"
    cleanup
  fi
done

# ── Ready ─────────────────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}   All servers running!                    ${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  ${GREEN}🌐 App:${NC}     http://localhost:$FRONTEND_PORT"
echo -e "  ${BLUE}⚡ API:${NC}     http://localhost:$BACKEND_PORT"
echo -e "  ${BLUE}📖 Docs:${NC}    http://localhost:$BACKEND_PORT/docs"
echo -e "  ${YELLOW}📝 Logs:${NC}    $ROOT/logs/"
echo ""
echo -e "  Press ${RED}Ctrl+C${NC} to stop both servers."
echo ""

# ── Keep running ─────────────────────────────────────────────────────────────
wait $BACKEND_PID $FRONTEND_PID
