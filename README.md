# Production Planner

POC of a browser-based production planning application, built to replace a macro-driven Excel spreadsheet used for job scheduling across machining stations.

## What it is

A Gantt-style scheduling tool where machining stations are rows and time is the horizontal axis. Jobs are scheduled sequentially per station with automatic cascade-shifting — add, move, remove, or reassign a job and all subsequent jobs adjust automatically.

## Stack

React 18 · TypeScript · Vite · Zustand · Bootstrap 5 · @dnd-kit · CSS Grid

## Key features

- Drag-and-drop job scheduling (within station and across stations)
- Automatic cascade-shift on all operations
- Undo / redo (Ctrl+Z / Ctrl+Y)
- Zoom in / out via CSS variable (no geometry recalculation)
- Load and save schedule as a local JSON file (Browser File API)
- Station and project management within the app

