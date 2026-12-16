# REVIEWER 1.0

A mobile-first school study helper built with plain HTML, CSS and JavaScript.

## Features
- Personal local profile (display name and bio)
- Blue, midnight, violet and emerald themes
- Background styles and a custom background image
- Attach image, audio, text, Markdown, CSV, JSON and selected other files
- Offline study helper for text-based summaries, Q&A prompts, flashcards and quizzes
- Quiz scoring, accuracy, highest score and recent history
- PWA manifest and service worker for installability and basic offline app shell
- Developed by @EUKENRUANO · 2026

## Important capability notes
- The built-in offline helper is a lightweight text-based study aid, not a full AI model. It creates basic outputs from supplied text and does not guarantee factual accuracy.
- Image/audio files can be attached and previewed by the workflow, but automatic OCR, speech-to-text, and full PDF/DOCX extraction require an AI or parsing backend. Audio playback is not transcription.
- For advanced AI, configure a private server endpoint in Profile → AI backend settings. The endpoint receives JSON:
  `{ "action": "summary|qa|flashcards|quiz", "prompt": "...", "materials": [{ "name": "...", "type": "...", "text": "...", "dataUrl": "..." }] }`
  and should return JSON such as `{ "text": "Your generated study material..." }`.
- Do not put a provider API key in this public front-end. Keep credentials on your server.
- Profile, quiz statistics, settings and attached study material are stored locally in the browser/device. There is no cloud account, cross-device sync, or authentication in this starter.
- The service worker caches the app shell. Online AI features need an internet connection. Google Fonts are optional and may not load offline.

## Deploy to GitHub + Vercel
1. Upload the contents of this folder to the root of a GitHub repository.
2. Import the repository into Vercel.
3. Framework preset: Other. Build command: empty. Output directory: `.`.
4. Deploy and test the HTTPS URL.

## PWA packaging
1. Open https://www.pwabuilder.com/ and enter your deployed HTTPS URL.
2. Fix manifest/service-worker warnings.
3. Package for Android and download the generated package.
4. For Trusted Web Activity full-screen verification, follow PWABuilder's current instructions for hosting `/.well-known/assetlinks.json` with the exact package ID and signing-certificate fingerprint from your generated package.
5. Keep your signing key safe; future updates must use the same signing identity.

## File layout
- index.html
- style.css
- script.js
- manifest.json
- service-worker.js
- icons/icon-192.png
- icons/icon-512.png
