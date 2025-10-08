import { EventStore, EngageEvent, EngageState, BanditContext, BanditArm } from '../../types';

const evs: {userId:string; sessionId:string; ev:EngageEvent}[] = [];
const rewards: any[] = [];

export const MemoryStore = (): EventStore => ({
  async save(batch) { evs.push(...batch); },
  async recentFeatures(userId, windowMs) {
    const cutoff = Date.now() - windowMs;
    const rows = evs.filter(r => r.userId===userId && r.ev.ts >= cutoff).map(r => r.ev);
    const focusLoss = rows.filter(r => r.t==='BLUR').length;
    const focusGain = rows.filter(r => r.t==='FOCUS').length;
    const keyIntervals = rows.filter((r): r is Extract<EngageEvent,{t:'KEY_INTERVAL'}> => r.t==='KEY_INTERVAL');
    const backspaces = rows.filter(r => r.t==='BACKSPACE').length;
    const mouseSamples = rows.filter((r): r is Extract<EngageEvent,{t:'MOUSE_SAMPLE'}> => r.t==='MOUSE_SAMPLE');
    const quizzes = rows.filter((r): r is Extract<EngageEvent,{t:'QUIZ_RESULT'}> => r.t==='QUIZ_RESULT');

    const avgKeyInterval = keyIntervals.length ? keyIntervals.reduce((a:any,b:any)=>a+b.ms,0)/keyIntervals.length : 0;
    const mouseIdle = mouseSamples.length ? mouseSamples.filter(m=>m.idle).length / mouseSamples.length : 1;
    const recentAccuracy = quizzes.length ? quizzes.filter(q=>q.correct).length / quizzes.length : 0.5;

    const engagement = Math.max(0, Math.min(1,
      (1 - mouseIdle)*0.4 +
      (Math.min(3000, Math.max(50, avgKeyInterval))/3000)*0.2 +
      (recentAccuracy)*0.4
    ));

    const confusion = Math.max(0, Math.min(1,
      (backspaces>0 ? Math.min(1, backspaces/10) : 0)*0.3 +
      (1-recentAccuracy)*0.5 +
      (focusLoss>focusGain ? Math.min(1,(focusLoss-focusGain)/10) : 0)*0.2
    ));

    return {
      engagement,
      confusion,
      focusLossRate: focusLoss/(windowMs/60000),
      avgKeyInterval,
      mouseActiveRatio: 1-mouseIdle,
      recentAccuracy
    };
  },
  async recordBanditOutcome(userId, ctx, arm, rewardScore) {
    rewards.push({ userId, ctx, arm, reward: rewardScore, ts: Date.now() });
  }
});
