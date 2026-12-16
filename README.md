# Measure & Make

A lightweight interior work document builder. Create an estimate/quotation, invoice/bill, or receipt, add room dimensions, and preview a printable PDF as you work.

## Features

- Three document templates: Estimate / Quotation, Invoice / Bill, and Receipt.
- Enter length and width in inches. Area is calculated as (length × width) ÷ 144 to show square feet.
- Add quantity and rate per square foot. Line totals, measured area, tax, and grand total update automatically.
- Add business and client details, a logo, date, document number, and payment method.
- Live PDF preview with a print/download toolbar.
- Room Studio: upload a room photo, choose a style, add design notes, and generate a side-by-side concept image.
- Photo files are resized in the browser before submission; the AI design request sends the resized image to the configured Cloudflare Worker.

## GitHub Pages

The repository includes a GitHub Actions workflow at .github/workflows/pages.yml. In the repository settings, set Pages → Build and deployment → Source to GitHub Actions. Each push to main builds and publishes the app.

The Vite base path is configured for this repository name. The site URL will be:

    https://srivatsavprayaga.github.io/quotationMaker/

## Room Studio setup (optional)

GitHub Pages only serves static files. It cannot safely keep an AI provider credential private in browser code. Room Studio calls a small Cloudflare Worker, which keeps inference on the server side and uses Cloudflare Workers AI.

1. Create a Cloudflare account and install the Wrangler CLI.
2. From the repository root, authenticate with Cloudflare and deploy the Worker:

       npx wrangler login
       npx wrangler deploy

   The wrangler.toml file binds Cloudflare Workers AI to the Worker. The selected FLUX.2 [klein] 4B model supports editing an uploaded image. Cloudflare currently includes 10,000 Workers AI Neurons per day at no charge; model availability and quotas can change. See the [Workers AI pricing page](https://developers.cloudflare.com/workers-ai/platform/pricing/) and [FLUX.2 [klein] 4B model docs](https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/).

3. Copy the deployed Worker URL, then add a repository Actions variable named VITE_ROOM_AI_ENDPOINT with that URL as its value. In GitHub, open Settings → Secrets and variables → Actions → Variables. Do not put an API token in the Pages app.
4. Run the Pages workflow again. The Room Studio will call the Worker’s /design endpoint.

For local development, create a .env.local file with:

    VITE_ROOM_AI_ENDPOINT=https://your-worker-url.workers.dev

Then run:

    npm install
    npm run dev

## Privacy and limits

Room photos stay in the browser unless the user chooses Generate room concept. When generated, the resized image and style prompt are sent to Cloudflare Workers AI. The selected model is listed as zero data retention by Cloudflare. Generated concepts are visual inspiration and may alter room details; verify dimensions and construction requirements independently.

Documents are held in the active browser session and are not uploaded or stored by this app.
