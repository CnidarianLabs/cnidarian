# US-10-001: Dashboard Shell and Navigation

**Story**: As a user, I want a clean, responsive dashboard layout, so that I can navigate between different features easily.

**Sprint**: 06 - API Foundation
**Points**: 3
**Status**: COMPLETED

---

## Deliverables

### Files Created
- `/apps/web/package.json` - Next.js app configuration
- `/apps/web/tsconfig.json` - TypeScript configuration
- `/apps/web/next.config.js` - Next.js configuration
- `/apps/web/tailwind.config.ts` - Tailwind CSS configuration
- `/apps/web/postcss.config.js` - PostCSS configuration
- `/apps/web/src/app/globals.css` - Global styles with CSS variables
- `/apps/web/src/app/layout.tsx` - Root layout with sidebar
- `/apps/web/src/app/page.tsx` - Dashboard home page
- `/apps/web/src/app/providers.tsx` - Client providers
- `/apps/web/src/app/agents/page.tsx` - Agents list placeholder
- `/apps/web/src/app/memory/page.tsx` - Memory browser placeholder
- `/apps/web/src/app/settings/page.tsx` - Settings page
- `/apps/web/src/components/layout/sidebar.tsx` - Responsive sidebar
- `/apps/web/src/components/layout/theme-toggle.tsx` - Theme toggle
- `/apps/web/src/stores/theme.ts` - Zustand theme store
- `/apps/web/src/lib/utils.ts` - Utility functions (cn)

### Acceptance Criteria Met
- [x] Next.js 14 App Router setup
- [x] Responsive sidebar navigation (collapsible on mobile)
- [x] Dark/light theme toggle with localStorage persistence
- [x] Navigation items: Dashboard, Agents, Memory, Settings
- [x] Active route indicator
- [x] Basic loading states
- [x] Placeholder pages for all routes

---

## Implementation

### Technology Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 14 (App Router) |
| Styling | Tailwind CSS |
| State | Zustand (theme store) |
| Icons | Lucide React |
| Utilities | clsx, tailwind-merge |

### Theme System

```typescript
// CSS Variables for theming
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 221.2 83.2% 53.3%;
  // ... more variables
}

.dark {
  --background: 222.2 84% 4.9%;
  --foreground: 210 40% 98%;
  // ... dark mode overrides
}
```

### Zustand Theme Store

```typescript
interface ThemeState {
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

// Persisted to localStorage as 'cnidarian-theme'
```

### Sidebar Navigation

```typescript
const navItems = [
  { href: '/', label: 'Dashboard', icon: Home },
  { href: '/agents', label: 'Agents', icon: Bot },
  { href: '/memory', label: 'Memory', icon: Brain },
  { href: '/settings', label: 'Settings', icon: Settings },
];

// Features:
// - Active route highlighting
// - Collapsible on desktop
// - Slide-out drawer on mobile
// - Theme toggle in footer
```

### Dashboard Home

- Stats cards: Agents, Sessions, Messages, Memories
- Quick actions: Create Agent, Browse Memories
- Recent activity feed (placeholder)
- System status indicators

### Settings Page

- API Key management (placeholder)
- Database configuration (placeholder)
- Default agent settings
- Security settings (placeholder)

---

## Build Output

```
Route (app)                    Size     First Load JS
┌ ○ /                         149 B    87.4 kB
├ ○ /_not-found               871 B    88.1 kB
├ ○ /agents                   149 B    87.4 kB
├ ○ /memory                   149 B    87.4 kB
└ ○ /settings                 149 B    87.4 kB
+ First Load JS shared        87.3 kB
```

---

## Notes

- All pages are statically generated (prerendered)
- Hydration-safe theme toggle (waits for mount)
- Mobile-first responsive design
- System theme detection supported
- Future: Add TanStack Query for API data fetching
