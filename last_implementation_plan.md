# CypherTL Phase 11 — Scans, Dark Mode, Badge Equipment & Community Evolution

## Background

The platform currently operates with a single admin team managing all content. This phase transforms CypherTL into a **community-driven platform** where independent scan groups can publish content under admin approval, users can personalize their identity with equipped badges, and the entire UI supports dark mode.

## User Review Required

> [!IMPORTANT]
> **Scan Moderation Flow**: When a scan member submits a series/chapter, it will default to `es_publica = 0` (hidden). An admin must manually approve it from a new "Pendientes" queue in the admin panel. Do you want email/notification when new content is submitted, or is the queue enough for now?

> [!IMPORTANT]
> **Scan Membership**: Should any registered user be able to create a scan, or should they request permission first? Current plan: any user can create ONE scan (like a GitHub organization), and invite others to join.

## Open Questions

1. **Scan Limits**: Should there be a limit on how many series a scan can have before admin approval of the scan itself? (Proposed: no limit, every individual series needs approval anyway)
2. **Dark Mode Scope**: Should the admin panel also get dark mode, or only the public site? (Proposed: public site only for now)

---

## Proposed Changes

### Component 1: Database — Scans System

#### [NEW] `backend/sql/012_scans_and_badges.sql`

New tables and columns for the scan system, badge equipment, and dark mode preference:

```sql
-- Scans (translation/scan groups)
CREATE TABLE scans (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(100) NOT NULL UNIQUE,
  nombre VARCHAR(200) NOT NULL,
  descripcion TEXT,
  logo_url VARCHAR(1024),
  banner_url VARCHAR(1024),
  sitio_web VARCHAR(500),
  creador_id INT UNSIGNED NOT NULL,
  es_verificado TINYINT(1) DEFAULT 0,  -- Admin-verified badge
  created_at DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  FOREIGN KEY (creador_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- Scan membership
CREATE TABLE scan_miembros (
  scan_id BIGINT UNSIGNED NOT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  rol ENUM('owner','editor','member') DEFAULT 'member',
  unido_en DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (scan_id, usuario_id),
  FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE CASCADE,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- Link series to scans
ALTER TABLE series ADD COLUMN scan_id BIGINT UNSIGNED DEFAULT NULL;
ALTER TABLE series ADD COLUMN aprobada TINYINT(1) DEFAULT 1;  -- 1=approved, 0=pending
ALTER TABLE series ADD CONSTRAINT fk_series_scan FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE SET NULL;

-- Badge equipment on user profile  
ALTER TABLE usuarios ADD COLUMN badge_equipada VARCHAR(50) DEFAULT NULL;

-- Dark mode preference
ALTER TABLE usuarios ADD COLUMN tema_preferido ENUM('light','dark','system') DEFAULT 'system';
```

---

### Component 2: Backend — Scans CRUD & Moderation

#### [NEW] `backend/src/controllers/scans.controller.js`

Public endpoints:
- `GET /scans` — List all scans (with member count, series count)
- `GET /scans/:slug` — Scan public profile page (info + their published series)

Authenticated user endpoints:
- `POST /scans` — Create a scan (any logged-in user, limited to 1 owned)
- `PUT /scans/:scanId` — Edit scan details (owner only)
- `POST /scans/:scanId/members` — Invite a user by email (owner only)
- `DELETE /scans/:scanId/members/:userId` — Remove member (owner only)

#### [NEW] `backend/src/controllers/scan-submissions.controller.js`

Scan member endpoints (authenticated):
- `POST /scans/:scanId/series` — Submit a new series (auto `aprobada = 0`, `es_publica = 0`)
- `POST /scans/:scanId/series/:seriesId/chapters` — Submit chapter to an approved series

#### [MODIFY] `backend/src/controllers/admin-series.controller.js`

Admin moderation:
- `GET /admin/pending` — List series with `aprobada = 0` 
- `PUT /admin/series/:id/approve` — Set `aprobada = 1, es_publica = 1`
- `PUT /admin/series/:id/reject` — Delete or mark rejected

#### [NEW] `backend/src/routes/scans.routes.js`

Route registration for all scan endpoints.

#### [MODIFY] `backend/src/routes/admin.routes.js`

Add pending approval routes.

#### [MODIFY] `backend/src/controllers/auth.controller.js`

- `getUserSession` and `loginUser` will include `badge_equipada` and `tema_preferido` in the response.

#### [MODIFY] `backend/src/controllers/profiles.controller.js`

- `getProfile` will include the user's equipped badge name/slug.
- New endpoint: `PUT /profiles/badge` — Equip/unequip a badge from the user's earned badges.
- New endpoint: `PUT /profiles/theme` — Save dark/light/system preference.

---

### Component 3: Backend — Badge Equipment

#### [MODIFY] `backend/src/controllers/profiles.controller.js`

- `PUT /profiles/badge` — Body: `{ badge_slug: "comentarista" | null }`. Validates the user actually owns that badge, then updates `usuarios.badge_equipada`.
- Comments endpoints will now JOIN to get the commenter's `badge_equipada` and display it alongside the username.

#### [MODIFY] `backend/src/controllers/chapters.controller.js` (public comments)

When returning comments, include:
```sql
SELECT c.*, u.nombre_visible, u.badge_equipada,
       i.nombre as badge_nombre
FROM comentarios c
JOIN usuarios u ON c.usuario_id = u.id
LEFT JOIN insignias i ON i.slug = u.badge_equipada
```

---

### Component 4: Frontend — Dark Mode

#### [MODIFY] `frontend/src/index.css`

Add `:root[data-theme="dark"]` CSS variables:
```css
:root[data-theme="dark"] {
  color-scheme: dark;
  --pp-bg: #0f0f17;
  --pp-surface: #1a1a2e;
  --pp-surface-soft: #16162a;
  --pp-ink: #e8e6f0;
  --pp-muted: #9896a8;
  --pp-border: rgba(255,255,255,0.1);
  --pp-primary: #7c6aff;
  --pp-primary-strong: #6366f1;
  --pp-primary-fog: rgba(99,102,241,0.2);
}
```

All existing components will reference CSS variables where possible. Tailwind classes will use semantic tokens.

#### [NEW] `frontend/src/hooks/useTheme.jsx`

React context + hook for theme management:
- Reads `tema_preferido` from user profile (or localStorage fallback for guests)
- Sets `data-theme` attribute on `<html>`
- Respects `prefers-color-scheme` when set to `system`
- Provides `toggleTheme()` function

#### [MODIFY] `frontend/src/components/Navbar.jsx`

- Add a 🌙/☀️ theme toggle button in the navbar (both desktop and mobile)
- Persist preference via API if logged in, localStorage if guest

---

### Component 5: Frontend — Scan Pages

#### [NEW] `frontend/src/pages/ScanProfile.jsx`

Public scan page at `/scan/:slug`:
- Scan banner + logo + name + description
- Member list (avatars)
- "Verified" badge if admin-verified
- Grid of their published series (filtered)
- External website link

#### [NEW] `frontend/src/pages/CreateScan.jsx`

Form for authenticated users to create their scan group:
- Name, slug (auto-generated), description, logo upload, website
- Preview of how the scan page will look

#### [NEW] `frontend/src/pages/ScanDashboard.jsx`

Scan management for owners/editors:
- Submit new series (reuse SeriesForm with scan context)
- View submitted series status (pending/approved/rejected)
- Manage members (invite/remove)

#### [MODIFY] `frontend/src/pages/Catalog.jsx`

- Add scan filter chip alongside type filters
- Show scan name badge on each series card
- New sidebar section: "Scans destacados"

#### [MODIFY] `frontend/src/App.jsx`

New routes:
- `/scan/:slug` → ScanProfile
- `/scan/create` → CreateScan  
- `/scan/:scanId/dashboard` → ScanDashboard

---

### Component 6: Frontend — Badge Equipment & Profile Customization

#### [MODIFY] `frontend/src/pages/ProfileSettings.jsx`

New section: **"Tu Insignia"**
- Grid of earned badges with radio-select to equip one
- Preview of how the badge looks next to the username
- "Quitar insignia" option

#### [MODIFY] `frontend/src/pages/PublicProfile.jsx`

- Show equipped badge next to the username in the banner
- Format: `"FxxMorgan · Comentarista"` or with badge icon

#### [MODIFY] Comments rendering (across NovelReader, SeriesDetail, PublicProfile)

- Display `badge_nombre` next to `nombre_visible` for every comment
- Styled as a small pill: `<span class="badge-pill">Comentarista</span>`

---

### Component 7: Frontend — Admin Moderation Queue

#### [NEW] `frontend/src/pages/admin/PendingApprovals.jsx`

Admin page showing series pending approval:
- Card grid with scan name, series title, cover, synopsis
- Quick approve/reject buttons
- Preview link to see the series detail

#### [MODIFY] `frontend/src/pages/admin/AdminLayout.jsx`

Add "Pendientes" nav item with a count badge (number of pending items).

---

### Component 8: Improvised Extras 🎁

1. **Scan Leaderboard widget on Landing page** — "Top Scans de la Semana" section showing the most active scan groups
2. **Scan verified badge** — Admin can verify scans, which adds a ✓ badge to their profile
3. **User scan membership on profile** — PublicProfile shows which scan the user belongs to
4. **Series card scan attribution** — Every series card in the catalog shows a small scan logo/name

---

## Verification Plan

### Automated Tests
```bash
# After implementation, test:
# 1. Create scan via API
curl -X POST /v1/scans -d '{"nombre":"Morgan Scans","slug":"morgan-scans"}'

# 2. Submit series via scan
curl -X POST /v1/scans/1/series -d '{"titulo":"Test","slug":"test","tipo":"novela"}'

# 3. Verify it's hidden (es_publica=0, aprobada=0)
curl /v1/mangas  # Should NOT include the pending series

# 4. Admin approve
curl -X PUT /v1/admin/series/X/approve

# 5. Verify it's now visible
curl /v1/mangas  # Should include it

# 6. Badge equipment
curl -X PUT /v1/profiles/badge -d '{"badge_slug":"comentarista"}'

# 7. Dark mode toggle
# Browser test: toggle theme, verify CSS variables change
```

### Manual Verification
- Browser test: Full flow of creating scan → submitting series → admin approval → public visibility
- Browser test: Dark mode toggle on Landing, Catalog, SeriesDetail, Profile pages
- Browser test: Equip badge → comment → verify badge shows next to name
- Browser test: Scan profile page at `/scan/morgan-scans`
