import { BanditArm, BanditContext } from '../types';

type ArmState = { A:number[][]; b:number[] };
const ARMS: BanditArm[] = ['REVIEW','HINT','EXPLAIN','EASIER','HARDER','QUIZ','FLASHCARD'];
const d = 4; const lambda = 1.0;

function identity(n:number, lambda:number){ const M = Array.from({length:n}, (_,i)=>Array(n).fill(0)); for(let i=0;i<n;i++) M[i][i]=lambda; return M; }
function mul(A:number[][], x:number[]){ return A.map(r => r.reduce((s, v, j)=> s + v * x[j], 0)); }
function dot(a:number[], b:number[]){ return a.reduce((s,v,i)=>s+v*b[i],0); }

function inv(A:number[][]){
  const n = A.length;
  const M = A.map(row => row.slice());
  const I = identity(n, 1);
  for (let i=0;i<n;i++){
    // pivot
    let pivot = M[i][i];
    if (Math.abs(pivot) < 1e-8){
      // find row to swap
      for (let r=i+1;r<n;r++){
        if (Math.abs(M[r][i])>1e-8){ [M[i],M[r]]=[M[r],M[i]]; [I[i],I[r]]=[I[r],I[i]]; pivot = M[i][i]; break; }
      }
    }
    const invp = 1/pivot;
    for (let j=0;j<n;j++){ M[i][j]*=invp; I[i][j]*=invp; }
    for (let r=0;r<n;r++){
      if (r===i) continue;
      const f = M[r][i];
      for (let c=0;c<n;c++){ M[r][c]-=f*M[i][c]; I[r][c]-=f*I[i][c]; }
    }
  }
  return I;
}

const arms = new Map<BanditArm, ArmState>(
  ARMS.map(a => [a, { A: identity(d, lambda), b: Array(d).fill(0) }])
);

const toX = (c:BanditContext): number[] => [
  c.engagement, c.confusion, c.recentAccuracy, c.speedIndex
];

export function selectArm(ctx:BanditContext, alpha=0.3): BanditArm {
  const x = toX(ctx);
  let best: { arm:BanditArm; ucb:number } = { arm:'REVIEW', ucb:-Infinity };
  for (const [arm, st] of arms) {
    const invA = inv(st.A);
    const theta = mul(invA, st.b);
    const p = dot(theta, x);
    // compute x^T invA x
    const invA_x = mul(invA, x);
    const xAx = dot(x, invA_x);
    const ucb = p + alpha * Math.sqrt(Math.max(0, xAx));
    if (ucb > best.ucb) best = { arm, ucb };
  }
  return best.arm;
}

export function updateArm(ctx:BanditContext, arm:BanditArm, reward:number) {
  const x = toX(ctx);
  const st = arms.get(arm)!;
  for (let i=0;i<d;i++) for (let j=0;j<d;j++) st.A[i][j] += x[i]*x[j];
  for (let i=0;i<d;i++) st.b[i] += reward * x[i];
}
