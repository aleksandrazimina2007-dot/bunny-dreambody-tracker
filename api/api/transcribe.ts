// Транскрипция голоса через OpenAI Whisper (если SpeechRecognition недоступен).
export const config = { runtime: 'nodejs18.x' };

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    Object.entries(CORS).forEach(([k, v]) => res.setHeader(k, v));
    return res.status(200).end();
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'OPENAI_API_KEY не задан' });

  try {
    const { audioBase64, mime } = req.body;
    const buf = Buffer.from(audioBase64, 'base64');
    const form = new FormData();
    form.append('file', new Blob([buf], { type: mime || 'audio/m4a' }), 'voice.m4a');
    form.append('model', 'whisper-1');
    form.append('language', 'ru');
    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey },
      body: form,
    });
    const j = await r.json();
    return res.status(200).json({ text: j.text || '' });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
}
