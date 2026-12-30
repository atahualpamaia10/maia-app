/* MAIA: robô da Garmin (função garmin-sync no Supabase).
   O agendador do banco chama todo dia às 8h30 de Brasília e, se a Garmin falhar, de novo a cada
   15 minutos até 20h45, parando quando o dia entra (tarefa garmin-manha). Cada passada relê os últimos
   7 dias, porque o relógio pode sincronizar depois, e grava um registro por dia em garmin_dias.
   Período maior, pra buscar histórico: ?de=AAAA-MM-DD&ate=AAAA-MM-DD (até 28 dias).
   Chave da Garmin e senha do agendador ficam no cofre do banco. */
import { createClient } from 'npm:@supabase/supabase-js@2';

const U = '6dc7d87a-b508-49f9-b722-805a38a39b73';
const G = 'https://personal.connectapi.garmin.com';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

// deno-lint-ignore no-explicit-any
type J = any;
const hoje = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // Brasília
const soma = (d: string, n: number) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const min = (s?: number | null) => s == null ? null : Math.round(s / 60);
const hora = (ms?: number | null) => ms == null ? null : new Date(ms).toISOString().slice(11, 16); // a hora local vem gravada como UTC
const limpa = (o: J) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined));

async function token(chave: string) {
  const r = await fetch(G + '/personalapitoken-service/personal-api/personal-api-key/token', { method: 'POST', headers: { Authorization: 'ApiKey ' + chave }, signal: AbortSignal.timeout(20000) });
  const t = (await r.text()).trim();
  if (!r.ok) throw new Error('chave da Garmin recusada: ' + r.status);
  try { return JSON.parse(t).access_token || t; } catch { return t; }
}

Deno.serve(async req => {
  const { data: sec, error: es } = await db.rpc('garmin_segredos');
  if (es || !sec?.garmin_robo_token || req.headers.get('x-robo') !== sec.garmin_robo_token) return new Response('não', { status: 401 });
  try {
    const q = new URL(req.url).searchParams, D = /^\d{4}-\d\d-\d\d$/;
    const ate = D.test(q.get('ate') || '') ? q.get('ate')! : hoje(), de = D.test(q.get('de') || '') ? q.get('de')! : soma(ate, -6);
    if (de > ate || soma(de, 27) < ate) return new Response('período de até 28 dias', { status: 400 });

    const t = await token(sec.garmin_api_key);
    const le = async (p: string) => {
      const r = await fetch(G + p, { headers: { Authorization: 'Bearer ' + t, Accept: 'application/json' }, signal: AbortSignal.timeout(25000) });
      if (r.status === 204) return null;
      if (!r.ok) throw new Error(`Garmin ${r.status} em ${p.split('?')[0].split('/').slice(0, 4).join('/')}`);
      const x = await r.text(); return x ? JSON.parse(x) : null;
    };
    const [sonos, resumo, hrv, vo2, ativ] = await Promise.all([
      le(`/sleep-service/sleep/dailySleepSummariesByDate?startDate=${de}&endDate=${ate}`),
      le(`/usersummary-service/v2/dailysummaries?startDate=${de}&endDate=${ate}`),
      le(`/hrv-service/hrv/daily/${de}/${ate}`),
      le(`/metrics-service/metrics/maxmet/daily/${de}/${ate}`),
      le(`/activitylist-service/activities/search/activities?start=0&limit=200&startDate=${de}&endDate=${ate}`),
    ]);

    const dias: Record<string, J> = {};
    const d = (k: string) => dias[k] ||= {};
    for (const n of (sonos || []) as J[]) if (n.sleepTimeSeconds && n.calendarDate) {
      const s = n.sleepScores || {};
      d(n.calendarDate).sono = limpa({
        nota: s.overall?.value, min: min(n.sleepTimeSeconds), prof: min(n.deepSleepSeconds), leve: min(n.lightSleepSeconds), rem: min(n.remSleepSeconds), acordado: min(n.awakeSleepSeconds),
        dormiu: hora(n.sleepStartTimestampLocal), acordou: hora(n.sleepEndTimestampLocal), despertares: n.awakeCount, fc: n.avgHeartRate, resp: n.averageRespirationValue, spo2: n.averageSpO2Value, estresse: n.avgSleepStress,
        cochilo: min(n.napTimeSeconds) || null, precisava: n.sleepNeed?.actual,
      });
    }
    for (const x of (resumo?.data || []) as J[]) {
      const m = x.movement || {}, c = x.calories || {}, f = x.heartRate || {}, b = x.bodyBattery || {}, i = x.intensityMinutes || {};
      const v = limpa({
        passos: m.steps?.value, metaPassos: m.steps?.goal, metros: m.steps?.distanceInMeters, andares: m.floorsAscended?.value, kcalAtiva: c.burnedActive, kcal: c.burnedTotal,
        fcRepouso: f.restingValue, fcMin: f.minValue, fcMax: f.maxValue, estresse: x.stress?.avgLevel > 0 ? x.stress.avgLevel : null, bbMax: b.maxValue, bbMin: b.minValue, bbAgora: b.latestValue, moderado: i.moderate, vigoroso: i.vigorous,
        ate: x.wellnessChronology?.endTimestampLocal?.slice(0, 16), // até que hora o relógio mandou dado
      });
      if (v.passos != null || v.fcRepouso != null) d(x.calendarDate).dia = v;
    }
    for (const h of (hrv?.hrvSummaries || []) as J[]) {
      const v = limpa({ noite: h.lastNightAvg, semana: h.weeklyAvg, status: h.status, baixo: h.baseline?.balancedLow, alto: h.baseline?.balancedUpper });
      if (v.noite != null || v.semana != null) d(h.calendarDate).hrv = v;
    }
    for (const w of (vo2 || []) as J[]) if (w.generic?.vo2MaxValue) d(w.generic.calendarDate).vo2 = w.generic.vo2MaxPreciseValue ?? w.generic.vo2MaxValue;
    for (const a of (ativ || []) as J[]) {
      const k = a.startTimeLocal?.slice(0, 10); if (!k) continue;
      (d(k).treinos ||= []).push(limpa({ id: a.activityId, tipo: a.activityType?.typeKey, hora: a.startTimeLocal.slice(11, 16), min: min(a.duration), km: a.distance ? +(a.distance / 1000).toFixed(2) : null, kcal: a.calories, fc: a.averageHR, fcMax: a.maxHR, carga: a.activityTrainingLoad ? Math.round(a.activityTrainingLoad) : null }));
    }

    /* o que a Garmin deixou de mandar não apaga o que já estava guardado */
    const ks = Object.keys(dias).filter(k => k >= de && k <= ate);
    const { data: tem, error: el } = await db.from('garmin_dias').select('dia,dados').eq('user_id', U).gte('dia', de).lte('dia', ate);
    if (el) throw el;
    const velho = Object.fromEntries(tem!.map(r => [r.dia, r.dados])), agora = new Date().toISOString();
    if (ks.length) {
      const { error } = await db.from('garmin_dias').upsert(ks.map(k => ({ user_id: U, dia: k, dados: { ...velho[k], ...dias[k] }, updated_at: agora })));
      if (error) throw error;
    }
    return Response.json({ de, ate, dias: ks.length, noites: ks.filter(k => dias[k].sono).length, treinos: ks.reduce((s, k) => s + (dias[k].treinos?.length || 0), 0) });
  } catch (e) {
    console.error('garmin-sync:', (e as Error).message || e);
    return Response.json({ erro: (e as Error).message || String(e) }, { status: 500 });
  }
});
