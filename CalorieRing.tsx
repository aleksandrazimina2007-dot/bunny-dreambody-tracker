export default function CalorieRing({ eaten, goal, size = 140 }: { eaten: number; goal: number; size?: number }) {
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const pct = goal > 0 ? Math.min(eaten / goal, 1) : 0;
  const id = 'ringg' + size;
  return (
    <svg width={size} height={size} viewBox={'0 0 ' + size + ' ' + size} style={{ display: 'block', margin: '0 auto' }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f7a8c0" />
          <stop offset="100%" stopColor="#f4c4a0" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#fbe3ea" strokeWidth="12" />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none" stroke={'url(#' + id + ')'} strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        transform={'rotate(-90 ' + size / 2 + ' ' + size / 2 + ')'}
        style={{ transition: 'stroke-dashoffset .6s ease' }}
      />
      <text x="50%" y="47%" textAnchor="middle" fontSize={size * 0.17} fontWeight="700" fill="#5b4450">{eaten}</text>
      <text x="50%" y="63%" textAnchor="middle" fontSize={size * 0.09} fill="#b58e9b">из {goal} ккал</text>
    </svg>
  );
}
