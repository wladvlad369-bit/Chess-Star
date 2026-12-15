# Chess Star — repo notes

Mobile-style chess arcade web game. Git root is this directory; the app lives in `chess-star/`.

## Run

```bash
cd chess-star && PORT=12000 node server.js     # http://localhost:12000
```

`DATABASE_URL` unset → in-memory storage (data lost on restart). Preview host: port 12000.

## Layout

- `chess-star/public/index.html` — the whole client (~10.3k lines: inline CSS, several `<script>` blocks, socket.io). Fixed `#root` frame 360×640, scaled by `scaleRoot()`.
- `chess-star/server.js` — Express + Socket.IO, memory/PostgreSQL dual storage, `APP_VERSION`.
- `chess-star/public/events/*.jpg` — event card art (833×468).

## Events screen

- `#evScroll` holds two `.evGroup` blocks ("Classics" = CChess/QOC, "Fun & Action" = LPS/GTS), each with a shared `.groupHead`.
- Cards show art + short code only (LPS, CChess, QOC, GTS). Long names live in `INFO_NAMES` and `INFO_CONTENT` (en/ro/ru) and render in the `i` popup, current language only.
- `renderEventState()` is the only writer of card badges and the `.sel` outline: the card whose id equals `pendingEvent` reads SELECTED, unseen events in `NEW_EVENTS` read NEW!, the rest AVAILABLE. `selectEv()` only moves `pendingEvent`; `confirmEv()` commits it to `currentEvent` + localStorage (`chessstar_event`, `chessstar_events_seen`); `closeEventsScreen()` throws the tap away.
- Badge and title strings are localized (`ev.*` keys in `I18N`). They are rendered at block-parse time when `window.tr` does not exist yet, so the startup `applyI18n()` timeout re-renders them.
- Modes are 1v1 and 2v2 only. 4v4 was removed; `csMode()` maps any stray `'4v4'` to `'2v2'` at the socket/team-lobby entry points.

## Gotchas

- Pushing needs a token with write scope; the sandbox `GITHUB_TOKEN` is read-only (403 on `git push`).
- Image cropping used Pillow (build-time only, not a runtime dependency).
