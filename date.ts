export function rigaToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Riga' }).format(new Date());
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function lastNDays(n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDays(rigaToday(), -i));
  return out;
}

export function humanDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00Z');
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  }).format(d);
}

export function shortDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00Z');
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', timeZone: 'UTC' }).format(d);
}

export function greeting(): string {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Europe/Riga' }).format(new Date()));
  if (h < 5) return 'Тихая ночь';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
}

type AnyEntry = Record<string, any>;

const pickNum = (o: AnyEntry, keys: string[]): number => {
  for (const k of keys) {
    const v = o?.[k];
    if (v != null && !Number.isNaN(Number(v))) return Number(v);
  }
  return 0;
};

export function summarizeDay(entries: AnyEntry[]): {
  kcal: number; protein: number; carbs: number; fat: number;
} {
  const list = Array.isArray(entries) ? entries : [];
  let kcal = 0, protein = 0, carbs = 0, fat = 0;
  for (const e of list) {
    kcal += pickNum(e, ['kcal', 'calories', 'cal', 'kcal_total']);
    protein += pickNum(e, ['protein', 'protein_g', 'p', 'proteins']);
    carbs += pickNum(e, ['carbs', 'carbohydrates', 'carbs_g', 'c']);
    fat += pickNum(e, ['fat', 'fat_g', 'f', 'fats']);
  }
  return { kcal, protein, carbs, fat };
}
