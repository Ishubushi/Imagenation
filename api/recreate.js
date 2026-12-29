export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "Server is missing GEMINI_API_KEY. Add it in your Vercel project settings.",
    });
  }

  const familyPin = process.env.FAMILY_PIN;
  if (familyPin) {
    const providedPin = req.headers["x-family-pin"];
    if (!providedPin || providedPin !== familyPin) {
      return res.status(401).json({ error: "Family PIN required.", pinRequired: true });
    }
  }

  const { prompt, mimeType, base64Data } = req.body || {};
  if (!prompt || !base64Data) {
    return res.status(400).json({ error: "Missing drawing data or prompt." });
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash-image";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType || "image/png",
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["IMAGE", "TEXT"],
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const errMsg = data?.error?.message || `Gemini API failed (${response.status}).`;
      return res.status(response.status).json({ error: errMsg });
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find((part) => part.inlineData && part.inlineData.data);

    if (!imagePart) {
      const textPart = parts.find((part) => part.text);
      return res.status(422).json({
        error: textPart?.text || "No image was returned by the model. Try again!",
      });
    }

    const outMime = imagePart.inlineData.mimeType || "image/png";
    const imageDataUrl = `data:${outMime};base64,${imagePart.inlineData.data}`;

    return res.status(200).json({ imageDataUrl });
  } catch (err) {
    return res.status(500).json({
      error: err.message || "Unexpected error while recreating the drawing.",
    });
  }
}
