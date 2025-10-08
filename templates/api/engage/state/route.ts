import { NextRequest, NextResponse } from 'next/server';
import { MemoryStore } from '@solis-ai/next-engage';
const store = MemoryStore();

export async function POST(req: NextRequest) {
  const { userId, windowMs = 5*60*1000 } = await req.json();
  const state = await store.recentFeatures(userId, windowMs);
  return NextResponse.json(state);
}
