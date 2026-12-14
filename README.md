# Sunlit Barista

Vercel-ready project for the 晴日吧台 single-page site, with a Gemini-backed prescription endpoint and the original in-page generator as a fallback.

## Deploy

1. Create a GitHub repository and upload the contents of this folder (`index.html`, `.gitignore`, and `api/brew.js`).
2. Import that repository in Vercel.
3. Add `GEMINI_API_KEY` under the Vercel project's Environment Variables, then deploy or redeploy.
4. Open the generated deployment URL. The API key stays in Vercel's server environment and is never included in the page.

The front end requests `/api/brew` and waits up to 6 seconds. If the endpoint is unavailable, times out, or returns unusable data, the existing local prescription generator supplies the card.

## Local preview

The page can be opened directly as a file to use its local generator. To exercise `/api/brew`, run it through Vercel's local development server with `GEMINI_API_KEY` configured in the local environment; do not put a real key in `index.html` or commit it.
