import { LLMProvider } from '../types';

export function makeLLM(): LLMProvider {
  const prov = process.env.LLM_PROVIDER ?? 'openai';
  if (prov === 'openrouter') {
    const key = process.env.OPENROUTER_API_KEY!;
    return {
      async chat(system, user) {
        const res = await fetch('https://openrouter.ai/api/v1/chat/completions',{
          method:'POST', headers:{
            'Content-Type':'application/json',
            'Authorization': `Bearer ${key}`,
          }, body: JSON.stringify({
            model:'openrouter/auto',
            messages:[{role:'system',content:system},{role:'user',content:user}]
          })
        });
        const json = await res.json();
        return json.choices?.[0]?.message?.content ?? '';
      }
    };
  } else {
    const key = process.env.OPENAI_API_KEY!;
    return {
      async chat(system, user) {
        const res = await fetch('https://api.openai.com/v1/chat/completions',{
          method:'POST', headers:{
            'Content-Type':'application/json',
            'Authorization': `Bearer ${key}`,
          }, body: JSON.stringify({
            model:'gpt-4o-mini',
            messages:[{role:'system',content:system},{role:'user',content:user}]
          })
        });
        const json = await res.json();
        return json.choices?.[0]?.message?.content ?? '';
      }
    };
  }
}
