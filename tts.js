export default async function handler(req, res) {
  const allowedOrigins = (process.env.ALLOWED_ORIGIN || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  const requestOrigin = req.headers.origin || "";
  const originAllowed =
    allowedOrigins.length === 0 ||
    allowedOrigins.includes("*") ||
    allowedOrigins.includes(requestOrigin);

  if (originAllowed && requestOrigin) {
    res.setHeader(
      "Access-Control-Allow-Origin",
      allowedOrigins.includes("*") ? "*" : requestOrigin
    );
    res.setHeader("Vary", "Origin");
  }

  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Max-Age", "86400");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (!originAllowed) {
    return res.status(403).json({ error: "Origin not allowed." });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(405).json({
      error: "Method not allowed. Send a POST request to /api/tts."
    });
  }

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "Missing ELEVENLABS_API_KEY environment variable."
    });
  }

  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  const voiceId =
    typeof req.body?.voiceId === "string" ? req.body.voiceId.trim() : "";

  if (!text) {
    return res.status(400).json({ error: "Text is required." });
  }

  if (text.length > 5000) {
    return res.status(413).json({ error: "Text is too long. Maximum 5000 characters." });
  }

  // Only allow known voice IDs used by the demo. This prevents arbitrary voice selection.
  const allowedVoiceIds = new Set([
    "21m00Tcm4TlvDq8ikWAM",
    "onwK4e9ZLuTAKqWW03F9",
    "IKne3meq5aSn9XLyUdCD",
    "29vD33N1CtxCmqQRPOHJ",
    "XB0fDUnXU5powFXDhCwa",
    "JBFqnCBsd6RMkjVDRZzb"
  ]);

  if (!allowedVoiceIds.has(voiceId)) {
    return res.status(400).json({ error: "Unsupported voice selection." });
  }

  try {
    const upstream = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.42,
            similarity_boost: 0.8,
            style: 0.22,
            use_speaker_boost: true
          }
        })
      }
    );

    if (!upstream.ok) {
      const detail = await upstream.text();
      console.error("ElevenLabs upstream error:", upstream.status, detail);
      const status = upstream.status === 401 || upstream.status === 403
        ? upstream.status
        : upstream.status === 429
          ? 429
          : 502;
      return res.status(status).json({
        error: `ElevenLabs request failed (${upstream.status}).`,
        providerStatus: upstream.status
      });
    }

    const audio = Buffer.from(await upstream.arrayBuffer());
    if (!audio.length) {
      return res.status(502).json({ error: "ElevenLabs returned an empty audio file." });
    }

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", String(audio.length));
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send(audio);
  } catch (error) {
    console.error("TTS function error:", error);
    return res.status(502).json({ error: "Unable to reach ElevenLabs. Please try again." });
  }
}
