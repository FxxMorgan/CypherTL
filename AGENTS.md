# CypherTL AI Agent Instructions

## Context
See the full architecture and project overview in [readme.md](readme.md).

## Critical Guidelines
- **No SSR (Server-Side Rendering)**: The frontend MUST be purely static (Client-Side Rendering) for hosting on cPanel as `public_html/`. Do NOT suggest or use SSR patterns under any circumstances.
- **Caching First**: All backend reading routes MUST use Redis caching. Fallback to MariaDB/MySQL. This is vital to avoid 508 Resource Limit Is Reached errors on cPanel.
- **Unified Authentication**: There is NO separate `admins` table. All users and administrators reside in the `usuarios` table. Access is determined by the `rol` ENUM (`user`, `editor`, `admin`, `superadmin`).
- **Frontend Stack**: Use React (Vite) or Next.js configured in strictly static mode (`output: 'export'`), with Tailwind CSS. Use Plyr.io or similar for HLS (.m3u8) video support.
- **Backend Stack**: Use Node.js (Express/Fastify) or Python (FastAPI/Flask) compatible with cPanel's Phusion Passenger setup. The backend MUST only return JSON.
- **Storage & Avatars**: All media assets (images, webp, m3u8) and user avatars are persisted locally in volumes or CDN. The database only stores absolute/relative URLs (e.g., `https://cdn2.cypher.cl/...` or `/uploads/...`).
- **Dark Mode / Theming**: **ALWAYS** use CSS custom properties (`var(--pp-bg)`, `var(--pp-ink)`, `var(--pp-surface)`, `var(--pp-muted)`, `var(--pp-border)`, `var(--pp-primary)`, `var(--pp-primary-fog)`) instead of hardcoded colors like `bg-white`, `text-slate-900`, `bg-[#fcfbf8]`, `border-slate-200`. See `frontend/src/index.css` for the full token list.
- **Scan Groups**: Scans are community-owned entities. Their endpoints use `requireUser` middleware + membership verification (NOT `requireAdmin`). The `scan_miembros` table governs access with roles: `owner`, `editor`, `member`.
- **Badges**: The `badge_equipada` field in `usuarios` controls the user's displayed badge. It's shown in `Comments.jsx` and `PublicProfile.jsx`.

## Workflows
- **Decoupled Architecture**: Treat Frontend and Backend as entirely separate projects. The backend is merely a JSON API.
- **Frontend Fetching**: Review the [Frontend Data Fetching](.github/instructions/frontend-data-fetching.md) guidelines for strict caching and zero-SSR requirements.
- **Frontend Render Pipeline**: Study the [UI Render Pipeline](.github/instructions/frontend-render-pipeline.md) to understand how the new custom Python uploader interacts with our Headless JSON API without relying on raw HTML parsing from WordPress.
- **Backend Optimizations**: Understand the [Backend Redis Caching Skill](.github/skills/backend-redis-caching/SKILL.md) to prevent 508 Resource Limits from cPanel.
- **UI/UX References**: Check the `UI_UX-Example/` directory for design references, UI mockups in HTML/Tailwind, and PRDs like [prd_el_portal_de_bolsillo.md](UI_UX-Example/prd_el_portal_de_bolsillo.md) or [DESIGN.md](UI_UX-Example/lienzo_inmersivo_manga_novelas_y_anime/DESIGN.md).
- **Code Style**: Write modular, clean code. All comments and documentation should be in **Spanish**.
