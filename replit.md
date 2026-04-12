# Donut AI Assistant

A mobile-first AI chat application with a sleek dark design, called "Donut." Features a multi-model backend with Fast and Ultra modes.

# User Preferences

Preferred communication style: Simple, everyday language.

# Design System

- **Theme:** Always dark (black #000000 background)
- **Lime Green:** `#A3FF33` — input box, log out button
- **Neon Pink:** `#FF66B2` — Fast/Ultra toggle, profile avatar, trash icons, edit profile button
- **Gradient Border:** Orange (#FF4500) → Purple → Blue (#3344FF) wrapping the mobile container
- **Typography:** Inter font
- **Layout:** Mobile-first centered container (max 430px wide), gradient border on desktop

# System Architecture

## Frontend Architecture
- **Framework:** React with TypeScript + Vite
- **Styling:** Tailwind CSS + custom CSS in `client/src/index.css`
- **State Management:** TanStack Query for server state, React hooks for local state
- **Routing:** Wouter (2 pages: `/` chat, `/profile` profile)
- **No external UI library dependencies** for main UI (built from scratch CSS)

## Key Pages
- `client/src/pages/chat.tsx` — Main page with all 4 screens (home, sidebar, chat, empty state)
- `client/src/pages/profile.tsx` — User profile screen (Screen 3)

## Backend Architecture
- **Framework:** Express.js with TypeScript
- **Storage:** In-memory (MemStorage) — data resets on server restart
- **AI Service:** `server/services/openai.ts`

## AI Integration

### Fast Mode
- Uses `gpt-4o-mini` (or `openai/gpt-4o-mini` for OpenRouter)
- Single request, optimized for speed

### Ultra Mode
- Fires TWO parallel requests to `gpt-4o` with different system prompts:
  1. Logic/Math expert prompt
  2. Educational/Explanation expert prompt
- A third synthesis call to `gpt-4o-mini` combines both responses
- Optimized for deep, educational, highly accurate answers

### API Key Support
- Standard OpenAI keys (`sk-...`) — uses `api.openai.com`
- OpenRouter keys (`sk-or-v1...`) — automatically uses `openrouter.ai/api/v1`

## Database Design
- In-memory storage (no database)
- Two main entities: chat sessions and messages

## Screens
1. **Screen 1 (Home):** Donut 3D graphic (CSS-rendered), suggested prompts, lime green input
2. **Screen 2 (Sidebar):** History panel slides from left, pink trash icons, profile/settings at bottom
3. **Screen 3 (Profile):** Pink avatar, user name/email from localStorage, edit/logout buttons
4. **Screen 4 (Active Chat):** Pink user avatar (left), blue donut bot avatar (right), light pink bubbles

## External Dependencies
- OpenAI SDK (also supports OpenRouter via baseURL override)
- Lucide React icons
- TanStack Query v5
- Wouter routing
- Tailwind CSS
