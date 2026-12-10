# BharatBullion — Full-Stack Monorepo (Spring Boot + React)

## Structure
- `backend/` — Spring Boot 3 (Java 17) REST API + `@Scheduled` MetalpriceAPI fetcher + `Dockerfile` + `render.yaml`
- `frontend/` — React 18 + Vite + Tailwind CSS + Recharts dashboard

## Free Deployment
1. Push this repository to GitHub.
2. **Backend (Render.com):** Create a Web Service from this repo, set **Root Directory** = `backend`, **Runtime** = `Docker`, add env var `METALPRICE_API_KEY`.
3. **Frontend (Vercel.com):** Import the same repo, set **Root Directory** = `frontend`, add env var `VITE_API_URL` = your Render backend URL, and deploy.
