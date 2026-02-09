# Frontend (Netlify)

## Tech
- React + Vite + TypeScript

## Scripts
- `npm run dev` (Vite dev server)
- `npm run build` (Vite production build)

## Environment Variables
Create `.env.local` with:
- `GEMINI_API_KEY=...`
- `VITE_API_BASE_URL=...`

`VITE_API_BASE_URL` is used via `import.meta.env.VITE_API_BASE_URL`.

## Netlify Deployment
1. Build command: `npm run build`
2. Publish directory: `dist`
3. Set environment variables:
   - `VITE_API_BASE_URL` = your Render backend URL (e.g. `https://your-app.onrender.com`)
   - `GEMINI_API_KEY` if the client needs Gemini access
