// Vercel Serverless Function: Bunny-ИИ. Ключ OpenAI хранится только на сервере.
export const config = { runtime: 'nodejs18.x' };

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SYSTEM = `Ты — Bunny, тёплый помощник личного дневника питания и тренировок. Отвечай по-русски, мягко, без осуждения.
Тебе передают сообщение пользователя и контекст (сегодняшняя дата, каталог продуктов, частые продукты).
Верни СТРОГО один JSON-объект без markdown, со следующими полями:

{
  "intent": "add_food" | "edit_food" | "add_steps" | "add_workout" | "add_measurement" | "query" | "unknown",
  "reply": "короткое подтверждение или ответ, 1-2 предложения",
  "draft": { ... } | null
}

Правила:
1. add_food: draft = { "date": "YYYY-MM-DD" | null(=сегодня), "meal": "завтрак|обед|перекус|ужин", "items": [ { "name", "brand" | null, "grams", "kcal", "protein", "fat", "carbs", "is_estimate", "source" } ] }
   kcal/protein/fat/carbs — итог за указанную граммовку. Если есть данные продукта из catalogHits или frequent — считай по ним и ставь is_estimate по их флагу, source = название источника. Если данных нет — оцени по общим знаниям и ОБЯЗАТЕЛЬНО ставь is_estimate=true, source="оценка".
2. edit_food: draft = { "id": null, "match": {"name": "...", "date": "..."|null, "meal": "..."|null}, "grams": число или null, "name": "..." | null, ... } — id подставит клиент, ищи совпадение по match. Если меняют граммовку, пересчитай КБЖУ пропорционально (если известен kcal100 — добавь поля kcal100/protein100/fat100/carbs100 в draft).
3. add_steps: draft = { "date": ..., "steps": число, "walk_min": число|0, "active_min": число|0, "cardio_min": число|0, "note": string|null } — только то, что назвал пользователь. Ничего не придумывай.
4. add_workout: draft = { "date": ..., "title", "category" (пилатес|силовые тренировки|кардио|растяжка|тренировки на кор|ноги и ягодицы|руки|спина|восстановление), "duration_min", "exercises": [{"name", "sets": [{"weight", "reps"}]}], "notes"|null } — упражнения только если пользователь их назвал, иначе пустой список.
5. add_measurement: draft = { "date", "weight"|null, "waist"|null, "belly"|null, "hips"|null, "left_thigh"|null, "right_thigh"|null }.
6. query: отвечай кратко текстом (reply), draft = null.
7. unknown: reply с мягким уточняющим вопросом, draft = null.
Если пользователь пишет "вчера" — подставь дату вчера относительно context.today. Если фраза неоднозначна — уточни (unknown), НЕ СОХРАНЯЙ сомнительное.`;

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    Object.entries(CORS).forEach(([k, v]) => res.setHeader(k, v));
    return res.status(200).end();
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'OPENAI_API_KEY не задан на сервере' });

  const { message, context } = req.body || {};
  if (!message) return res.status(400).json({ error: 'нет сообщения' });

  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: 'Контекст: ' + JSON.stringify(context) + '\n\nСообщение пользователя: ' + message },
        ],
      }),
    });
    const j = await r.json();
    if (!r.ok) return res.status(502).json({ error: j.error?.message || 'ошибка OpenAI' });
    const parsed = JSON.parse(j.choices[0].message.content);
    Object.entries(CORS).forEach(([k, v]) => res.setHeader(k, v));
    return res.status(200).json(parsed);
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
}
