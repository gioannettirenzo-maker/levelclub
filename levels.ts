export const LEVEL_XP: Record<number, number> = {
  1:0,2:50,3:105,4:165,5:230,6:300,7:375,8:455,9:540,10:630,11:725,12:825,13:930,14:1040,15:1155,16:1275,17:1400,18:1530,19:1665,20:1805,21:1950,22:2100,23:2255,24:2415,25:2580,26:2750,27:2925,28:3105,29:3290,30:3480,31:3675,32:3875,33:4080,34:4290,35:4505,36:4725,37:4950,38:5180,39:5415,40:5655,41:5900,42:6150,43:6405,44:6665,45:6930,46:7200,47:7475,48:7755,49:8040,50:8330,51:8580,52:8865,53:9185,54:9540,55:9930,56:10355,57:10815,58:11310,59:11840,60:12405,61:13005,62:13640,63:14310,64:15015,65:15755,66:16530,67:17340,68:18185,69:19065,70:19980,71:20930,72:21915,73:22935,74:23990,75:25080,76:26205,77:27365,78:28560,79:29790,80:31055,81:32355,82:33690,83:35060,84:36465,85:37905,86:39380,87:40890,88:42435,89:44015,90:45630,91:47280,92:48965,93:50685,94:52440,95:54230,96:56055,97:57915,98:59810,99:61740,100:63705,
};

export function titleForLevel(level: number): string {
  if (level >= 100) return "LEVEL LEGEND";
  if (level >= 90) return "HALL OF FAME";
  if (level >= 80) return "ICON";
  if (level >= 70) return "LEGEND";
  if (level >= 60) return "CHAMPION";
  if (level >= 50) return "MASTER";
  if (level >= 40) return "ELITE";
  if (level >= 30) return "PRO";
  if (level >= 20) return "COMPETITOR";
  if (level >= 10) return "RISING";
  return "ROOKIE";
}

export function levelForXp(xp: number): number {
  let lvl = 1;
  for (let l = 1; l <= 100; l++) {
    if (xp >= LEVEL_XP[l]) lvl = l;
    else break;
  }
  return Math.min(lvl, 100);
}

export function progressForXp(xp: number) {
  const level = levelForXp(xp);
  const current = LEVEL_XP[level];
  const next = level >= 100 ? null : LEVEL_XP[level + 1];
  const missing = next === null ? 0 : next - xp;
  const pct = next === null ? 100 : Math.min(100, Math.max(0, ((xp - current) / (next - current)) * 100));
  return { level, title: titleForLevel(level), current, next, missing, pct };
}

export const DEFAULT_POINTS: Record<number, number> = {
  1:100,2:90,3:85,4:80,5:75,6:70,7:68,8:66,9:64,10:62,11:60,12:58,13:56,14:54,15:52,16:50,17:48,18:46,19:44,20:42,21:40,22:38,23:36,24:34,25:32,26:30,27:27,28:24,29:21,30:20,
};

export function pointsForPosition(pos: number, table?: Record<number, number>): number {
  const t = table ?? DEFAULT_POINTS;
  if (pos >= 30) return t[30] ?? 20;
  return t[pos] ?? 20;
}
