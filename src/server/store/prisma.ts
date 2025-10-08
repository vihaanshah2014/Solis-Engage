import { PrismaClient } from '@prisma/client';
import { EventStore, EngageEvent, EngageState, BanditContext, BanditArm } from '../../types';

export const PrismaStore = (prisma = new PrismaClient()): EventStore => ({
  async save(batch) {
    await prisma.$transaction(batch.map(b => prisma.engageEvent.create({
      data:{ userId:b.userId, sessionId:b.sessionId, type:b.ev.t, ts: BigInt(b.ev.ts), payload:b.ev as any }
    })));
  },
  async recentFeatures(userId, windowMs) {
    const cutoff = BigInt(Date.now() - windowMs);
    const rows = await prisma.engageEvent.findMany({ where:{ userId, ts:{ gte: cutoff } } });
    // Aggregate similar to MemoryStore (kept simple)
    const focusLoss = rows.filter(r => r.type==='BLUR').length;
    const focusGain = rows.filter(r => r.type==='FOCUS').length;
    const keyIntervals = rows.filter(r => r.type==='KEY_INTERVAL').map(r => (r.payload as any).ms as number);
    const backspaces = rows.filter(r => r.type==='BACKSPACE').length;
    const mouseSamples = rows.filter(r => r.type==='MOUSE_SAMPLE').map(r => (r.payload as any).idle as boolean);
    const quizzes = rows.filter(r => r.type==='QUIZ_RESULT').map(r => (r.payload as any).correct as boolean);

    const avgKeyInterval = keyIntervals.length ? keyIntervals.reduce((a,b)=>a+b,0)/keyIntervals.length : 0;
    const mouseIdle = mouseSamples.length ? mouseSamples.filter(m=>m).length / mouseSamples.length : 1;
    const recentAccuracy = quizzes.length ? quizzes.filter(q=>q).length / quizzes.length : 0.5;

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
  async recordBanditOutcome(userId, ctx, arm, reward) {
    await prisma.banditReward.create({ data:{ userId, arm, reward, ts: BigInt(Date.now()), ctx: ctx as any }});
  }
});
