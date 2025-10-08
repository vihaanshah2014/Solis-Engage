import { NextRequest, NextResponse } from 'next/server';
import { MemoryStore } from '@solis-ai/next-engage';
const store = MemoryStore();

export async function POST(req: NextRequest) {
  const body = await req.json();
  await store.save(body.events.map((ev:any)=>({ userId: body.userId, sessionId: body.sessionId, ev })));
  return NextResponse.json({ ok:true });
}
