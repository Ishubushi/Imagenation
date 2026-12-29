# Imagenation (Vercel Setup)

Turn your daughter's drawings into lifelike art from her iPad in Safari — no API key needed on her device.

## Deploy to Vercel

1. Push this folder to a GitHub repo (or drag/import it with the Vercel CLI: `vercel`).
2. In your Vercel project go to **Settings → Environment Variables** and add:
   - `GEMINI_API_KEY` = your Gemini API key from Google AI Studio
   - *(Optional)* `FAMILY_PIN` = a short passcode so only your family can use your quota
   - *(Optional)* `GEMINI_MODEL` = defaults to `gemini-2.5-flash-image`
3. Deploy (or redeploy after adding variables).

## Use on iPad in Safari

1. Open your Vercel URL in Safari on the iPad.
2. Tap **Share → Add to Home Screen** so it opens like a real app.
3. Upload or snap a photo of her drawing and tap **Recreate Drawing**!
