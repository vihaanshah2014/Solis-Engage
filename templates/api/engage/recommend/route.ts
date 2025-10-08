import { NextRequest, NextResponse } from 'next/server';
import { MemoryStore, selectArm, updateArm } from '@solis-ai/next-engage';
const store = MemoryStore();

export async function POST(req: NextRequest) {
  const { userId } = await req.json();
  const s = await store.recentFeatures(userId, 5*60*1000);
  const ctx = {
    engagement: s.engagement,
    confusion: s.confusion,
    recentAccuracy: s.recentAccuracy,
    speedIndex: Math.max(0, 1 - Math.min(1, s.avgKeyInterval/1500)),
  };
  const arm = selectArm(ctx);
  return NextResponse.json({ action: arm, context: ctx });
}

export async function PUT(req: NextRequest) {
  const { userId, context, action, reward } = await req.json();
  updateArm(context, action, reward);
  return NextResponse.json({ ok:true });
}
