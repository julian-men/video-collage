# Control panel, phone drawer and smooth dragging — design (short)

Status: approved 2026-12-22.

**Why:** the control panel is long, gives every button equal weight, and covers over half the workspace on phones. Dragging re-renders the whole app on every pointer movement. The collage should stay in view, and move smoothly, while it's being edited.

**Hard constraint (owner):** don't take away from the main aesthetic. Keep the Frutiger Aero look: sky scenery, frosted glass, glossy gel buttons, bubbles, title orb, rounded shapes. New UI reuses the existing CSS variables; no flat restyle and no new palette.

## Approaches
- **Existing React + CSS (chosen):** collapsible sections, drawer and drag handling built in the app. No new dependency; matches the current look exactly.
- Drawer/accordion library: less code to write, but a dependency to restyle for little gain.
- One-section-at-a-time accordion: shorter panel, but Soundtrack and Reveal are used together.

## Design
1. **Sections:** Media, Selected tile, Soundtrack, Reveal, Export as collapsible glass sections, each with a summary when closed ("4 media", "120 BPM", "Music sync · Ping-pong", "MP4 · High · Full song"). Several can be open. Media starts open. Selecting a tile opens Selected tile on desktop; it never raises the phone drawer. Undo, Redo and Presentation stay outside the sections.
2. **Buttons:** green gel = Start, Play, Export, Presentation. Pale aqua glass = Undo, Redo, Reset, Randomize, uploads, Pause, ½×/2×, reorder. Red gel = Remove, Cancel, Clear all.
3. **Width:** 330px on desktop.
4. **Uploads:** styled Add media / Set background / Add soundtrack buttons. Real file inputs stay focusable and labelled but visually hidden. Filename or media count is shown separately.
5. **Export:** one card with a summary line ("MP4 · High · 16:9 · Full soundtrack"). Codec notes and normal size estimates sit under "Export details". Warnings and anything blocking export are always visible in the section; progress also shows in the closed section's summary.
6. **Phone drawer (max-width 640px):** bottom drawer with closed, half and expanded states, by dragging or tapping the handle, or by keyboard. Starts closed when there is media. Credit bar, notices, shortcut help and the empty message move clear of it.
7. **Resize handle:** focusable, labelled, same appearance. Arrow keys resize by 10px, Shift+arrow by 50px, within the pointer resize's limits. It claims the arrow keys, so → doesn't also reveal the next item. A burst of presses is one undo step.
8. **Dragging:** at most one visual update per frame, applied to the tile itself; the normalized position is committed once on release, as one undo step. Media tiles are memoized. Playback time is isolated so only the time display and seek bar follow it.

## Must keep working
Autosave and restore, undo/redo, reveal timing, music sync, exports (video and PNG), presentation mode, keyboard shortcuts, drag-and-drop uploads, reduced-motion support.

## Checks
Unit tests for new logic (summaries, resize limits, drawer states); lint, tests and build; browser check at desktop and phone sizes.

## Non-goals
New collage features, a visual redesign, remembering open sections across reloads.

## Left to the builder
File layout, animation timing, exact drawer heights, summary wording for unusual states.
