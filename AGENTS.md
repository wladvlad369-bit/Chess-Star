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

## Piece preview (v0.12)

- `#pieceDetailScreen` layers: `#pdTint` (category gradient at 30% opacity), `#pdFx` (360×640 canvas, stars for unlocked pieces flowing top-right→bottom-left, locks for locked pieces rising from the bottom), `#pdMain`, then `.pdModal` tabs.
- `i` button → `#pdInfoTab`: `openPdInfo()`/`closePdInfo()` run a looping move/capture demo on a 3×3 (pawn/king) or 9×9 board. Orange = pawn's classic push, green = general movement, red = capture (one enemy per direction, two squares out for sliding pieces).
- `TRY` button → `#pdTrySheet`: Training Table (`#trainScreen`, 7×7, 8 statues at a4/a6/c4/c6/e4/e6/g4/g6, statues return after 5 moves without a capture) or an LPS match simulation.
- The LPS simulation sets `window._lpsSim` + `window._lpsSimSkin`: `lpsEnd()` shows `#lpsSimEnd` instead of the real result (no wins/streaks/replays), the `goTo` wrapper clears the flag when leaving `lpsScreen`.
- All of it lives in the last `<script>` block of `index.html`; it calls into the main block's globals (`getPal`, `drawPieceShape`, `initLPS`, `lpsAiTurn`, `openPieceDetail`).
- Lock badges are `<img class="lockIco" src="img/pd-lock-{open,closed}.png">` everywhere (pieces menu, prepick, skin drawer, skins, catalog, LPS picker). `PIECE_UNLOCK_WINS` is the single unlock table, also exported as `window.PIECE_UNLOCK_WINS`.

## LPS rules touched in v0.12

- `lpsGetMoves` gives the king real chess movement (one square, 8 directions); it used to fall through to the diagonal branch and slide like a bishop.
- Every LPS piece carries `home:{x,y}`. After `LPS_HOME_RESET_ROUNDS` (5) rounds with no capture, `lpsSendPiecesHome()` returns every piece to its spawn square; a piece whose square is taken keeps `pendingHome` and is flushed by `lpsFlushPiecesHome()` as soon as it frees up. `lpsDoMove` zeroes `lpsCapMoves` on a capture.
- `lpsNextTurn` passes for the human (`pd.noMoves`) when player 0 has no legal move, so a boxed-in king can't freeze the match.

## Gotchas

- Pushing needs a token with write scope; the sandbox `GITHUB_TOKEN` is read-only (403 on `git push`).
- Image cropping used Pillow (build-time only, not a runtime dependency).
