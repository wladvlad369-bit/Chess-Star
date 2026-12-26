# Box drop rates (saved reference)

Transcribed from the handwritten "Drop rate chances" table.

- `%` = chance that the item is picked for one slot.
- `(a–b)` = number of pieces given when the item is picked.
- `[a–b]` = number of items (picks) inside one box.
- `[n + 1*]` = n normal picks, then one extra roll for a starred bonus: `%*` chance of that many emeralds.
- The same item can be picked more than once in one box; each pick is its own entry.

## Box — `[2–4]` items

| Item | Chance | Pieces |
|---|---|---|
| amethyst | 25% | 1–4 |
| coal | 25% | 1–3 |
| stellar p. | 23% | 1–3 |
| marble | 15% | 3–6 |
| paper | 10% | 3–8 |
| bronze | 2% | 2–4 |

## Big Box — `[6–9]` items

| Item | Chance | Pieces |
|---|---|---|
| amethyst | 17% | 2–6 |
| coal | 17% | 2–5 |
| stellar p. | 16% | 2–5 |
| marble | 13% | 5–9 |
| pfp | 10% | 1 |
| paper | 10% | 6–12 |
| bronze | 7% | 3–5 |
| key | 5.5% | 1–2 |
| silver | 4.5% | 1–3 |

## Giant Box — `[12–16]` items

| Item | Chance | Pieces |
|---|---|---|
| amethyst | 14% | 5–10 |
| coal | 14% | 5–9 |
| stellar p. | 13.5% | 5–9 |
| paper | 10% | 10–16 |
| pfp | 9.5% | 1 |
| sticker | 9.25% | 1 |
| marble | 9% | 8–14 |
| bronze | 7.5% | 6–9 |
| key | 6% | 2–4 |
| silver | 4% | 2–5 |
| matter | 2% | 1–2 |
| gold | 1% | 1–2 |
| power key | 0.25% | 1 |

## Makeup Pouch — `[2 + 1*]` items — `10%*` emerald `(3–5)`

| Item | Chance | Pieces |
|---|---|---|
| pfp | 40% | 1 |
| sticker | 38% | 1 |
| marble | 22% | 5–9 |

## Cosmetic Bag — `[5 + 1*]` items — `15%*` emerald `(4–8)`

| Item | Chance | Pieces |
|---|---|---|
| pfp | 35.5% | 1 |
| sticker | 30.5% | 1 |
| marble | 20% | 10–16 |
| ornament | 10% | 1 |
| skin | 4% | 1 |

## Use in the game (`public/index.html`, claim-box script)

- Tiers **10, 20, 30, 40, …** (every multiple of 10) give a **Big Box**.
- All other tiers give the simple **Box**.
- The full drop tables for Box, Big Box and Giant Box live in `BOX_DROPS`, `BIG_DROPS` and `GIANT_DROPS` in `public/index.html`.
- **Giant Box** is active as a box type (`csOpenBox('giant', kind, norm)`). It is 35% bigger than Big Box (scale 1.485 = 1.1 * 1.35) and uses 5 firework shots. No reward tier gives it yet.
- **Makeup Pouch** (`makeup-pouch`) and **Cosmetic Bag** (`cosmetic-bag`) are active box types too. Their closed/open frames (`box-closed.webp` = the pouch/bag icon, `box-open.webp` = top unfolded / zipped open) are made by `tools/gen_cosmetic_box_icons.py`. One tap opens them: the icon splits open, bright light with rays comes out, then the drop menu appears. The test account named `oh` or `ohio` gets 5 Makeup Pouches, 5 Cosmetic Bags and a **New pieces** parcel (Rook + Knight) as packages. Opened packages stay in the Package tab as history (`OPENED` / `CLAIMED`) — they are never removed. Claiming **New pieces** unlocks the piece types on that account (`unlocked_pieces` on the server, mirrored in `localStorage` as `chessstar_unlocked_pieces_<code>`).
- The emerald bonus is rolled **once per box** (whole pouch = 10%, whole bag = 15%), not per pick.
- **1v1 events** (Classic, GTS, Queens On Color and future ones) have no piece-type picker: you control every piece. Instead a readiness gate shows how many required pieces are unlocked (`?/total`); Play is enabled when all required pieces are unlocked. Play for Fun writes that all pieces are unlocked for the match and is always playable.
- In **GTS** the safe is drawn lower on its square (same drop as the pieces), so its HP bar stays inside the safe's own square and pieces from the row above never hide it.

## Cosmetic drops and fallbacks (`csResolveDrops` in `public/index.html`)

- A cosmetic drop only gives a still-locked item: PFP, sticker, ornament or skin.
- When every item of that kind is already unlocked, the drop becomes marbles instead:
  **PFP = 10**, **sticker = 15**, **ornament = 35**, **skin = 100**.
- **Skin** drops give the Wyrdwood skin for one piece type (Main is always unlocked and never drops):
  first for the unlocked piece types, and only when all of those already have it, for the locked piece types.
  Unlocked skins are stored per piece in `localStorage` (`chessstar_unlocked_skins`, e.g. `"P:wood"`).
- Sticker drops show the sticker's own art and its catalog name in the reward menu.
