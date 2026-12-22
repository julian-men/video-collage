# Control Panel, Phone Drawer and Smooth Dragging Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A shorter, clearer control panel, a usable phone drawer, and dragging that doesn't re-render the app.

**Architecture:** Pure logic (summaries, resize limits, drawer states) lives in tested utils. Gestures write to the tile's DOM once per frame and commit to React on release. Playback time leaves `useSoundtrack` and lives in the seek bar component only.

**Tech Stack:** React 19, plain CSS, Vitest. No new dependencies.

**Spec:** docs/superpowers/specs/2026-12-22-panel-and-drag-design.md

## Global Constraints
- Don't take away from the main aesthetic: reuse the existing CSS variables, glass surfaces and gel buttons.
- Commit to `main`. No Claude co-author, contributor or "generated with" text anywhere.
- Desktop panel 330px. Phone = `max-width: 640px`. Resize steps 10px / 50px with Shift.

## Review Focus
- A reveal hides a tile mid-drag: its position is still committed (browser check, Task 1).
- Something else changes during a drag (aspect ratio arrives, file dropped): undo restores only the drag (test, Task 1).
- Arrow key at the size limit: no empty undo step, and → never reveals the next item (test + browser, Task 1).
- Export fails, is cancelled, or is running while its section is closed: the summary says so (test, Task 3).
- Closed phone drawer: hidden controls can't be reached with Tab (browser check, Task 4).

### Task 1: Smooth gestures and keyboard resizing
**Files:** modify `src/utils/tileLayout.js` (+test), `src/utils/history.js` (+test), `src/hooks/useMediaItems.js`, `src/components/{MediaTile,Workspace}.jsx`, `src/App.css`
**Produces:** `resizeTile(start: {width,left,top}, proposedWidth, aspectRatio, workspace: {width,height}) → {width,left,top,x,y}`; `beforeGesture(items, start: {id,zIndex}) → items`; `media.beginGesture(id)`, `media.nudgeSize(id, width, x, y)`.
- [ ] Failing tests: grows from the top-left; stops at the workspace edge; never below 80px; `beforeGesture` restores only that item's zIndex and leaves other changes.
- [ ] Implement. Tiles are `memo`ized with stable actions; the handle is a focusable `role="slider"`.
- [ ] `npm test && npm run lint`; commit.

### Task 2: Isolate playback time
**Files:** modify `src/hooks/{useSoundtrack,useMusicSync}.js`; create `src/components/PlaybackPosition.jsx`; modify `SoundtrackControls.jsx`
**Produces:** `<PlaybackPosition audioRef trackId duration onSeek />`; `useSoundtrack` no longer returns `currentTime`.
- [ ] Implement; `armIfStarted` reads `audioRef.current.currentTime`.
- [ ] `npm test && npm run lint`; commit.

### Task 3: Sections, uploads, export card, button hierarchy
**Files:** create `src/utils/panelSummary.js` (+test), `src/components/{PanelSection,UploadButton,ExportControls}.jsx`; modify `ControlPanel.jsx`, `App.jsx`, the control components, `App.css`, `index.css`
**Produces:** `mediaSummary`, `soundtrackSummary`, `revealSummary`, `exportSettingsSummary`, `exportSummary` → strings; `<PanelSection id title summary isOpen onToggle>`; `<UploadButton accept multiple onFiles>`.
- [ ] Failing tests with the spec's strings: "4 media", "120 BPM", "Music sync · Ping-pong", "MP4 · High · 16:9 · Full soundtrack".
- [ ] Implement. Open sections are held in `App`, so presentation mode doesn't reset them.
- [ ] `npm test && npm run lint`; commit.

### Task 4: Phone drawer
**Files:** create `src/utils/drawer.js` (+test), `src/hooks/{useMediaQuery,useDrawerDrag}.js`; modify `ControlPanel.jsx`, `App.jsx`, `App.css`
**Produces:** `drawerHeight(state, available)`, `nearestDrawerState(height, available)`, `nextDrawerState(state)`, `stepDrawerState(state, delta)`.
- [ ] Failing tests: snapping, tap cycle closed → half → expanded → closed, arrow steps clamp at the ends.
- [ ] Implement; the closed body is `inert`.
- [ ] `npm test && npm run lint`; commit.

### Task 5: Browser check and docs
**Files:** modify `README.md`, `src/components/ShortcutHelp.jsx`
- [ ] Drive the built app in Chrome at 1280×800 and 390×844: screenshots, uploads, drag, undo, keyboard resize, drawer, render counts, console errors.
- [ ] Update docs; `npm test && npm run lint && npm run build`; commit.
