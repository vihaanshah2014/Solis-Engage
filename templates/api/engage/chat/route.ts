import { NextRequest, NextResponse } from 'next/server';
import { MemoryStore, makeLLM } from '@solis-ai/next-engage';
const store = MemoryStore(); const llm = makeLLM();

export async function POST(req: NextRequest) {
  const { userId, userMessage } = await req.json();
  const s = await store.recentFeatures(userId, 5*60*1000);
  const system = [
    'You are a patient tutor. Use simple language if confusion is high.',
    `Context: engagement=${s.engagement.toFixed(2)}, confusion=${s.confusion.toFixed(2)}, accuracy=${s.recentAccuracy.toFixed(2)}.`,
    s.confusion>0.6 ? 'Provide step-by-step guidance and encouragement.' : 'Offer concise explanations and challenge mildly.'
  ].join(' ');
  const answer = await llm.chat(system, userMessage);
  return NextResponse.json({ answer });
}
