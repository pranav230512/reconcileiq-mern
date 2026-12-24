# ReconcileIQ deployment

## Local persistent run

```powershell
cd ReconcileIQ
copy .env.example backend\.env
# Set MONGODB_URI to your Atlas SRV URI or local MongoDB URI.
# Set JWT_SECRET to a different long random value from DeployLens.
npm run install:all
npm run dev:backend
npm run dev:frontend
```

The Vite dev server proxies `/api` to `http://localhost:5002`.

## Production build

```powershell
npm run build   # outputs ReconcileIQ\frontend\dist
```

## Vercel (combined frontend + API)

Root `vercel.json`:

- install: root + backend (`--omit=dev`) + frontend;
- build: `npm run build` → `frontend/dist`;
- rewrite `/api/(.*)` → `api/index.js`;
- rewrite all non-API paths → `index.html`;
- serverless entry root `api/index.js` shim → `backend/api/index.js`, 30s max duration.

Steps:

1. Import `ReconcileIQ` as a **separate** Vercel project, root directory `ReconcileIQ`.
2. Add environment variables:

   | Variable | Example | Notes |
   | --- | --- | --- |
   | `MONGODB_URI` | `mongodb+srv://user:pass@cluster.mongodb.net/` | Atlas connection string. |
   | `JWT_SECRET` | long random string | Different from DeployLens. |
   | `NODE_ENV` | `production` | Secure sameSite=none cookies. |
   | `CLIENT_ORIGIN` | `https://your-reconcileiq.vercel.app` | Own deployment URL. |
   | `MONGODB_DB` | `reconcileiq` | Separate from `deploylens`. |

3. Deploy, then request `https://<project>/api/health`.
4. Register a user, load the employees sample, run and resolve one discrepancy.

## Operational notes

- `multer.memoryStorage()` is required because Vercel has no persistent writable disk.
- Keep uploads under 2 MB to stay within serverless request limits.
- If both apps share one Atlas cluster, use different database users for strongest separation.

## Status

No Vercel deployment was performed here because no account/credentials were available. Configuration is ready for the owner to import.
