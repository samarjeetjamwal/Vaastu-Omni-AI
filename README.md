# VAASTU OMNI — The Grandmaster Spatial Intelligence Engine

A luxury heritage spatial consultation platform unifying **Classical Vaastu Shastra**, **Modern Environmental Science** (hemisphere-aware solar physics), and **Zero-Demolition Practical Remedies**, paired with an interactive **16-Zone MahaVaastu Compass**, multimodal **Floor-Plan Inspector**, and printable **Client-Grade Consultation Report**.

---

## Features

- **3-Lens Intelligence Framework:** Every consultation pairs classical treatises (*Manasara*, *Mayamatam*, *Samarangana Sutradhara*, *Vishwakarma Prakash*, *Brihat Samhita*) with architectural physics (solar azimuth, thermal comfort, cross-ventilation, circadian lighting) and non-destructive remedies.
- **Ask the Grandmaster:** Multi-variable scenario solver with quick-start chips and an **Expert Debate Mode** toggle comparing traditional strict Vaastu against practical modern urban adaptations.
- **Interactive 16-Zone Compass & Floor-Plan Inspector:** Upload any JPG/PNG/WebP floor plan or room photo (or try the built-in sample villa plan), overlay a rotatable/scalable 16-zone mandala compass, inspect element/deity/hemisphere-aware solar attributes, and run multimodal visual diagnostics.
- **Room & Property Profile Context Bar:** Sticky profile controls (*Property Type*, *Hemisphere*, *Primary Goal*, *Constraint Level*) that automatically adapt explanations for Northern vs. Southern Hemisphere solar arcs.
- **Exportable Client-Grade PDF Report:** Clean white architectural studio print layout (`Print / Save PDF Report`) featuring executive summary, elemental balance bars, prioritized action matrix, and interactive remedy checklist.

---

## Architecture & Security

No API keys are ever shipped to the browser or committed to GitHub:

- **Frontend (`src/`):** Sends all POST requests strictly to the relative endpoint `/api/vaastu`. Includes an explicit **Offline / Preview Mode** banner if no backend key is configured.
- **Local & Full-Stack Server (`server.ts`):** Express proxy using `@google/genai` server-side with `process.env.GEMINI_API_KEY`.
- **Cloudflare Pages Function (`functions/api/vaastu.js`):** Ready-to-deploy serverless proxy reading `env.GEMINI_API_KEY` from Cloudflare Pages Environment Variables, with CORS handling, payload size validation, and structured JSON output.

---

## Deploy to GitHub + Cloudflare Pages

### 1. Push this repository to GitHub
```bash
git init
git add .
git commit -m "Initial commit: VAASTU OMNI"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
Ensure `.env` is ignored (already configured in `.gitignore`).

### 2. Connect the repository to Cloudflare Pages
1. Open the **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select your GitHub repository.
3. Configure the build settings:
   - **Framework preset:** Vite
   - **Build command:** `npx vite build`
   - **Build output directory:** `dist`

Cloudflare Pages automatically detects and deploys `functions/api/vaastu.js` as the `/api/vaastu` serverless route.

### 3. Add `GEMINI_API_KEY` in Cloudflare Pages
1. Go to your Pages project → **Settings** → **Environment variables**.
2. Add a new **encrypted** variable:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** Your Google Gemini API key
3. Add it to both **Production** and **Preview** environments if desired.

### 4. Deploy live
Trigger a new deployment from the **Deployments** tab (or push to `main`). All AI requests flow securely through `/api/vaastu` with zero key exposure in the browser.

---

## Local Development

```bash
cp .env.example .env
# Add your GEMINI_API_KEY inside .env
npm install
npm run dev
```

Run pure domain unit tests:
```bash
npx --yes tsx --test src/lib/vaastuMath.test.ts
```
