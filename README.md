# Bin Sort

Demo web app for the ProjectUX recycling brief: upload or capture a photo of a **banana** or **bottle**, identify it with **MobileNet** (pretrained ImageNet, open source), and show which bin to use.

## Quick start

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually `http://localhost:5173`).

The first load downloads the MobileNet weights from the TensorFlow.js CDN (a few MB). After that, the browser can cache them.

## Demo tips

- Bring a banana and a bottle.
- Use **Upload photo** or **Use camera** → **Capture**.
- Bin colours are a NSW-style demo mapping (banana → green/FOGO, bottle → yellow).

## Deploy

```bash
npm run build
```

Host the `dist/` folder (Netlify, Cloudflare Pages, Vercel, etc.). Build: `npm run build`, publish: `dist`.

## How recognition works

1. MobileNet scores the image against ImageNet classes.
2. We **only compare banana vs bottle** class scores (forced 2-way choice for the demo).
3. Unrelated top guesses (e.g. “bolete”) are ignored so you always get a bin colour.
4. A small rule table maps the winner to a bin (`src/bins.ts`).
