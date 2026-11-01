# Deploy Chess Star with Render and Neon

This project needs a Node.js **Web Service** because it uses Express and Socket.IO. Do not deploy it as a GitHub Pages or Render Static Site project.

The Render service can start before a database is connected, but it will keep accounts in temporary memory. Connect Neon before creating any accounts you want to keep.

## Before you start

The GitHub repository must contain the game files and these deployment files:

```text
package.json
package-lock.json
server.js
render.yaml
render-nested.yaml
public/
```

The downloaded ZIP has a top-level `chess-star/` folder:

- If the repository root directly contains `package.json`, use `render.yaml`.
- If the repository root contains a `chess-star/` folder and the game files are inside it, use the Blueprint Path `chess-star/render-nested.yaml`.

Keep `package-lock.json` in GitHub; Render uses it with `npm ci`.

## 1. Deploy the GitHub repository to Render

On your phone, open [dashboard.render.com](https://dashboard.render.com/) in Safari or Chrome and sign in. The Render dashboard is browser-based; if a control is missing on a small screen, use the browser's **Request Desktop Site** option.

1. Tap **New** (sometimes shown as **+ New**) and choose **Blueprint**.
2. Connect your GitHub account if Render asks. Approve access to the repository that contains Chess Star. For a private repository, grant Render access to that repository.
3. Select the repository and its default branch.
4. Set **Blueprint Path**:
   - `render.yaml` when `package.json` is at the repository root.
   - `chess-star/render-nested.yaml` when the game files are inside the `chess-star/` folder.
5. Review the detected service, then tap **Deploy Blueprint**.
6. Wait for the web service to finish deploying. Open its `onrender.com` URL and check that the game loads.

The Blueprint sets the Node.js runtime, `npm ci` build command, `npm start` start command, Free service plan, and `/api/healthz` health check. It intentionally does **not** put a database password in the repository.

## 2. Create a Neon database

1. In another browser tab, open [console.neon.tech](https://console.neon.tech/) and create a Neon account/project.
2. Choose a region close to your Render service if the same region is available.
3. Open the project and tap **Connect**.
4. Choose the branch, database, and role. Leave **Connection pooling** on, then copy the connection string. A pooled hostname contains `-pooler`.
5. Treat the copied string like a password. Do not paste it into GitHub, a chat, or `render.yaml`.

Neon currently lists a Free plan with limited monthly compute, storage, and network transfer. Check its [current limits](https://neon.com/docs/introduction/plans) before using it for a busy public game.

## 3. Add Neon to the Render service

1. Return to [dashboard.render.com](https://dashboard.render.com/) and open the Chess Star **Web Service** (not just the Blueprint overview).
2. Open **Environment**.
3. Under **Environment Variables**, tap **+ Add Environment Variable**.
4. Enter:
   - **Key:** `DATABASE_URL`
   - **Value:** paste the pooled Neon connection string
5. Choose **Save and deploy** (or **Save, rebuild, and deploy** if that is the option shown). Do not choose **Save only**, because that does not activate the new value until a later deploy.

The server creates its database table automatically on startup. In Render's service logs, confirm you see `[storage] PostgreSQL (data persists across restarts)` and no `[storage] init failed` message. You can also open `https://YOUR-SERVICE.onrender.com/api/healthz`; it should return `{"status":"ok"}`.

## Important free-plan behavior

- Render Free Web Services sleep after 15 minutes without inbound traffic and can take about a minute to wake up.
- Neon Free compute scales to zero after inactivity. The first database request can take longer while it wakes.
- Neon stores account data; active multiplayer lobbies and online socket state remain in the Node server's memory. A Render restart or sleep can interrupt active lobbies.
- If you create game accounts before setting `DATABASE_URL`, those temporary accounts will not transfer automatically to Neon.
- Render automatically deploys future commits from the connected GitHub branch by default.

## Official setup references

- [Render: Your First Deploy](https://render.com/docs/your-first-deploy)
- [Render Blueprint setup](https://render.com/docs/infrastructure-as-code)
- [Render environment variables](https://render.com/docs/configure-environment-variables)
- [Neon: find a connection string](https://neon.com/faqs/where-find-database-connection-string)
- [Neon Free plan limits](https://neon.com/faqs/free-plan-limits-and-quotas)
