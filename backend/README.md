# Backend (Render)

## Tech
- Node.js + Express

## Scripts
- `npm start` (runs `node src/server.js`)

## Environment Variables
Set these in Render (or `.env` locally):
- `PORT` (Render injects this automatically)
- `MONGODB_URI`
- `JWT_SECRET`
- `API_KEY`
- `CORS_ORIGIN` = your Netlify site URL (e.g. `https://your-site.netlify.app`)

## Render Deployment
1. Root directory: `backend`
2. Build command: `npm install`
3. Start command: `npm start`
4. Add the environment variables above.
