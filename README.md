<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.
https://ai.studio/apps/bcda2c95-53c9-4958-8a09-3dd82df6ff44

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Validation

- `npm run lint` runs the TypeScript check.
- `npm test` runs the server-side model-output and API tests.
- `npm run build` creates the production client bundle.

The API limits run creation/reset to 20 requests per minute, tutor messages and
solution reveals to 10 per minute, and state reads to 60 per minute per client
IP. These limits and tutoring sessions are held in process memory. For
multi-instance deployments, use a shared rate limiter and session store so
limits and run state are consistent across instances.

## Deploying on Vercel

The `api/[...path].ts` function exposes the Express API at `/api/*`. Configure
`GEMINI_API_KEY` in the Vercel project's server-side environment variables, then
redeploy. Verify the deployment at `/api/health`; it should return
`{"status":"ok","aiReady":true}`.

Tutoring run state is currently held in memory. Serverless instances can restart
or differ between requests, so reliable multi-instance Vercel usage requires
moving run state to shared persistent storage.