export type EngageEvent =
  | { t:'PAGE_VIEW'; url:string; ts:number }
  | { t:'SCROLL'; depth:number; ts:number }
  | { t:'KEY_INTERVAL'; ms:number; key?:string; ts:number }
  | { t:'BACKSPACE'; ts:number }
  | { t:'MOUSE_SAMPLE'; speed:number; dist:number; idle:boolean; ts:number }
  | { t:'FOCUS'; ts:number }
  | { t:'BLUR'; ts:number }
  | { t:'QUIZ_RESULT'; correct:boolean; latencyMs:number; itemId?:string; ts:number }
  | { t:'HINT_USED'; itemId?:string; ts:number };

export type EngageConfig = {
  userId?: string;
  sessionId?: string;
  featureWindowMs?: number;
  apiBase?: string;
  consent?: boolean;
};

export type EngageState = {
  engagement: number;
  confusion: number;
  focusLossRate: number;
  avgKeyInterval: number;
  mouseActiveRatio: number;
  recentAccuracy: number;
};

export type BanditContext = {
  engagement: number;
  confusion: number;
  recentAccuracy: number;
  speedIndex: number;
};

export type BanditArm = 'REVIEW'|'HINT'|'EXPLAIN'|'EASIER'|'HARDER'|'QUIZ'|'FLASHCARD';

export interface EventStore {
  save(events: Array<{userId:string;sessionId:string;ev:EngageEvent}>): Promise<void>;
  recentFeatures(userId:string, windowMs:number): Promise<EngageState>;
  recordBanditOutcome(userId:string, ctx:BanditContext, arm:BanditArm, reward:number): Promise<void>;
}

export interface LLMProvider {
  chat(system:string, user:string): Promise<string>;
}
