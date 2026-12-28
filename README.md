# SkillSwap — Peer-to-Peer Skill Exchange Platform

Full-stack SkillSwap web application built with **React 19 + Vite 8 + Tailwind CSS v4** (`client/`) and **Express 5 + Socket.IO** (`server/`).

## Features
- **Landing Page**: Hero with live mutual match preview, platform stats, 10 skill categories, top-rated peers, How It Works, and community testimonials.
- **Explore Skills**: Search by skill, name, or location; filter by category, level, and format; sort by best match, rating, completed swaps, or newest.
- **Smart Matching**: Ranks mutual (bidirectional) and one-way skill matches with clear overlap explanations.
- **Authentication**: Real signup/login with salted `scrypt` password hashing, signed HMAC-SHA256 JWT tokens, and a one-click **Demo Account** (`alex@skillswap.dev` / `SkillSwap123!`).
- **Swap Lifecycle**: Propose swaps, accept/decline/cancel, mark complete (+1 skill credit to each peer), and submit verified 1–5 star reviews.
- **Real-Time Chat**: Socket.IO powered direct messaging with live online presence dots, typing indicators, and unread counters.
- **Profile & Skills Management**: Edit bio, location, timezone, availability, avatar color, teaching skills, learning wishlist, and view credit transaction history.
- **Notifications**: Live notification bell with dropdown popover and full `/notifications` page.

## Quick Start

```bash
# Run both server (port 5000) and client (port 5173)
npm run dev
```

Or run separately:
```bash
npm run dev:server
npm run dev:client
```

## Scripts
- `npm run dev` — Start both API/Socket.IO server and Vite dev server
- `npm run build` — Production build of the frontend (`client/dist`)
- `npm run lint` — Run Oxlint across the frontend
- `npm test` — Run backend API end-to-end test suite (`server/tests/api.test.js`)

## Demo Credentials
- **Email**: `alex@skillswap.dev`
- **Password**: `SkillSwap123!`
