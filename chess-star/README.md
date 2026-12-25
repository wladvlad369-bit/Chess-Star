# Chess Star v0.13

Joc 2D de șah cu mai multe moduri (Last Piece Standing, Classic, Queens On Color, Grind The Safe), profil cu cod de 13 caractere, prieteni, replay-uri.

Tot codul este în acest folder. Un singur server Node + Express care servește atât jocul (HTML static) cât și API-ul.

---

## Pornire locală

```bash
npm install
npm start
```

Apoi deschide `http://localhost:8080` în browser.

Variabile opționale:
- `PORT` — port de ascultare (default `8080`)
- `DATABASE_URL` — string de conectare PostgreSQL. Dacă e setat, conturile se persistă în DB. Dacă nu, se țin în memorie și se șterg la restart.

---

## Deploy on Render + Neon

For the current free setup, use Render for the Node.js/Socket.IO web service and Neon for PostgreSQL. The ready-to-use Render configuration and phone-friendly steps are in [`DEPLOY_RENDER_NEON.md`](DEPLOY_RENDER_NEON.md).

---

## Structură

```
chess-star/
├── package.json       # express + scriptul start
├── server.js          # serverul Express (API + servire fișiere statice)
├── Procfile           # fallback pentru platforme tip Heroku
├── .gitignore
├── README.md
└── public/
    ├── index.html     # tot jocul (UI + engine + AI + i18n)
    ├── opengraph.jpg  # preview pentru share-uri
    └── events/        # cardurile evenimentelor: lps.jpg, classic.jpg, qoc.jpg, gts.jpg
```

## API

Toate sunt JSON pe același domeniu cu jocul (CORS nu e necesar).

| Metodă | Cale                          | Descriere                                  |
|--------|-------------------------------|--------------------------------------------|
| GET    | `/api/healthz`                | health check                               |
| GET    | `/api/version`                | versiunea curentă (`{latest, required}`)   |
| POST   | `/api/account/create`         | creează un cont nou (`{name, color}`)      |
| POST   | `/api/account/upsert`         | creează sau actualizează după cod          |
| POST   | `/api/account/login`          | login cu cod de 13 caractere               |
| GET    | `/api/account/me?code=...`    | datele contului                            |
| GET    | `/api/account/search?q=...`   | căutare jucători după nume                 |
| GET    | `/api/account/friends?code=...` | listă prieteni / cereri / online        |
| POST   | `/api/account/friend-request` | trimite cerere de prietenie                |
| POST   | `/api/account/friend-respond` | accept / refuz cerere                      |
| POST   | `/api/account/friend-remove`  | șterge prieten                             |
| POST   | `/api/account/replay`         | salvează un replay                         |

**Persistență**: dacă variabila `DATABASE_URL` este setată, serverul folosește PostgreSQL (creează automat tabelul `chess_accounts` la prima pornire). Altfel ține datele în memorie (utile pentru dezvoltare locală).

## Versiune

`v0.05` (April 2026).
