# TaskFlow Pro - Enterprise Todo Application

## Overview

A production-grade task management application with real-time collaboration, advanced filtering, keyboard-driven workflow, and offline-first architecture. This is NOT a simple todo app - it's a professional productivity tool.

## Tech Stack (Non-negotiable)

- **Frontend**: React 18 with TypeScript (strict mode)
- **Build**: Vite 5
- **Styling**: Tailwind CSS with custom design tokens
- **State**: Zustand for global state, React Query for server state
- **Storage**: IndexedDB via Dexie.js for offline-first, with localStorage fallback
- **Testing**: Vitest + React Testing Library + Playwright for E2E
- **Forms**: React Hook Form with Zod validation

## Core Features

### 1. Task Model (Complex)

Each task has:
- `id`: UUID v4
- `title`: string (1-200 chars, required)
- `description`: markdown string (optional, max 5000 chars)
- `status`: 'inbox' | 'today' | 'upcoming' | 'someday' | 'done' | 'archived'
- `priority`: 'p1' | 'p2' | 'p3' | 'p4' (P1 = urgent, P4 = low)
- `dueDate`: ISO date string (optional)
- `dueTime`: HH:mm string (optional, only if dueDate set)
- `tags`: string[] (max 10 tags per task, each tag max 30 chars)
- `project`: string (optional, project name)
- `recurrence`: RecurrenceRule | null
- `subtasks`: Subtask[] (max 20 subtasks)
- `notes`: Note[] (timestamped notes/comments)
- `createdAt`: ISO timestamp
- `updatedAt`: ISO timestamp
- `completedAt`: ISO timestamp | null
- `order`: number (for manual sorting within views)

### 2. Subtask Model

- `id`: UUID v4
- `title`: string (1-100 chars)
- `completed`: boolean
- `order`: number

### 3. Recurrence Rules

Support these patterns:
- Daily (every N days)
- Weekly (specific days of week)
- Monthly (specific day of month, or "last day", or "first Monday", etc.)
- Custom: cron-like expression

When a recurring task is completed, automatically create next occurrence.

### 4. Views (Smart Filters)

- **Inbox**: All tasks with status 'inbox' (unsorted/unprocessed)
- **Today**: Tasks due today + tasks with status 'today' + overdue tasks (highlighted red)
- **Upcoming**: Tasks with due dates in next 7 days, grouped by date
- **Someday**: Tasks with status 'someday' (no urgency)
- **Projects**: Tasks grouped by project field
- **Tags**: Tasks grouped by tags
- **All Tasks**: Everything except archived
- **Completed**: Tasks with status 'done' (last 30 days)
- **Search**: Full-text search across title, description, notes

### 5. Keyboard Navigation (Critical)

The app MUST be fully keyboard-navigable:

| Key | Action |
|-----|--------|
| `j` / `k` | Move selection down / up |
| `Enter` | Open task detail panel |
| `Escape` | Close panel, clear selection |
| `n` | New task (focus input) |
| `e` | Edit selected task |
| `d` | Toggle done on selected |
| `Delete` / `Backspace` | Delete selected (with confirmation) |
| `1-4` | Set priority P1-P4 |
| `t` | Add to Today |
| `s` | Move to Someday |
| `i` | Move to Inbox |
| `/` | Focus search |
| `?` | Show keyboard shortcuts modal |
| `Cmd+K` / `Ctrl+K` | Command palette |

### 6. Command Palette

Fuzzy-searchable command palette (like VS Code) for:
- Switching views
- Creating tasks with natural language ("Buy milk tomorrow p1 #groceries")
- Bulk operations
- Settings access
- Keyboard shortcut reference

Natural language parsing for quick capture:
- "Call mom tomorrow at 3pm" → task with dueDate + dueTime
- "Weekly report every friday" → recurring task
- "Fix bug p1 #work @backend" → priority + tag + project

### 7. Drag and Drop

- Reorder tasks within a view
- Drag between views (e.g., from Inbox to Today)
- Drag to reorder subtasks
- Drag files to attach (store as base64 in IndexedDB, max 5MB per file)

### 8. Offline First

- All data in IndexedDB
- App works fully offline
- Show sync status indicator when online features are used
- Conflict resolution: last-write-wins with undo capability

### 9. Data Export/Import

- Export all data as JSON
- Export as CSV (for spreadsheet users)
- Import from JSON (merge or replace)
- Import from Todoist format
- Import from plain text (one task per line)

## UI/UX Requirements

### Layout

```
+------------------+--------------------------------+------------------+
|     Sidebar      |          Main List             |   Detail Panel   |
|   (collapsible)  |                                |   (optional)     |
+------------------+--------------------------------+------------------+
```

- Sidebar: 240px, collapsible to 60px (icons only)
- Main list: flexible, min 400px
- Detail panel: 400px, slides in from right when task selected

### Design Tokens

```css
/* Colors */
--color-bg-primary: #ffffff
--color-bg-secondary: #f8fafc
--color-bg-tertiary: #f1f5f9
--color-text-primary: #0f172a
--color-text-secondary: #475569
--color-text-muted: #94a3b8
--color-accent: #3b82f6
--color-accent-hover: #2563eb
--color-danger: #ef4444
--color-warning: #f59e0b
--color-success: #22c55e

/* Priority colors */
--color-p1: #ef4444 (red)
--color-p2: #f59e0b (orange)
--color-p3: #3b82f6 (blue)
--color-p4: #94a3b8 (gray)

/* Spacing scale */
--space-1: 4px
--space-2: 8px
--space-3: 12px
--space-4: 16px
--space-6: 24px
--space-8: 32px

/* Border radius */
--radius-sm: 4px
--radius-md: 8px
--radius-lg: 12px

/* Shadows */
--shadow-sm: 0 1px 2px rgba(0,0,0,0.05)
--shadow-md: 0 4px 6px rgba(0,0,0,0.07)
--shadow-lg: 0 10px 15px rgba(0,0,0,0.1)
```

### Responsive Breakpoints

- Mobile: < 640px (single column, swipe gestures)
- Tablet: 640px - 1024px (sidebar collapses by default)
- Desktop: > 1024px (full three-column layout)

### Animations

- List items: 150ms ease-out for add/remove
- Panels: 200ms slide transitions
- Checkboxes: satisfying "pop" animation on complete
- Drag: smooth 60fps with drop shadow on dragged item

### Dark Mode

Full dark mode support with system preference detection and manual toggle.

```css
/* Dark mode overrides */
--color-bg-primary: #0f172a
--color-bg-secondary: #1e293b
--color-bg-tertiary: #334155
--color-text-primary: #f8fafc
--color-text-secondary: #cbd5e1
--color-text-muted: #64748b
```

## Accessibility Requirements

- WCAG 2.1 AA compliance
- Proper ARIA labels on all interactive elements
- Focus visible states (2px outline, never hidden)
- Screen reader announcements for list changes
- Reduced motion support (@media prefers-reduced-motion)
- Minimum touch target 44x44px on mobile
- Color not sole indicator of state (use icons + text)

## Error Handling

- Form validation: inline errors, shake animation on submit with errors
- Storage errors: toast notification with retry option
- Crash recovery: save state every 30 seconds, restore on reload
- Empty states: helpful illustration + CTA for each view

## Performance Requirements

- First Contentful Paint: < 1.5s
- Time to Interactive: < 3s
- Bundle size: < 200KB gzipped (code split by route)
- 60fps scrolling with 1000+ tasks
- Virtual list for main task list when > 100 items

## Testing Requirements

- Unit tests: all utility functions, Zustand stores, form validation
- Integration tests: key user flows (CRUD tasks, filtering, search)
- E2E tests: happy path through main features
- Accessibility tests: axe-core integration
- Visual regression: Playwright screenshots for key views

## File Structure

```
src/
├── components/
│   ├── ui/           # Reusable UI primitives (Button, Input, Modal, etc.)
│   ├── task/         # Task-specific components
│   ├── layout/       # Sidebar, Header, Panels
│   └── views/        # View containers (Today, Inbox, etc.)
├── hooks/            # Custom React hooks
├── stores/           # Zustand stores
├── lib/
│   ├── db/           # Dexie database setup
│   ├── nlp/          # Natural language parsing
│   └── utils/        # Utility functions
├── types/            # TypeScript types
└── styles/           # Global styles, Tailwind config
```

## Non-Functional Requirements

- No external API calls (fully local app)
- No user accounts (single-user, local storage)
- Works in latest Chrome, Firefox, Safari, Edge
- Progressive Web App (installable, works offline)
- No analytics or tracking

## Out of Scope

- Collaboration/sharing
- Cloud sync
- Mobile native apps
- Email/calendar integration
- Time tracking
- Gantt charts
