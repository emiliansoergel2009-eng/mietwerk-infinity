// Testspieler für das Duell. Aufruf: node werkzeug/duellbot.js [Minuten] [Partien] [Art,Art,…]
// Arten: gut (plant), mittel (überlegt seltener), lahm (macht wenig), faul (macht nichts), wild (greift dauernd an)
const G=require('../game.js'),Runde=require('./runde.js');
const ART={gut:{t:5,f:.9,ang:.12},mittel:{t:10,f:.75,ang:.06},lahm:{t:22,f:.5,ang:.02},faul:{t:1e9,f:0,ang:0},wild:{t:5,f:.9,ang:.8}};
function zug(S,a,tu){const M=G.mine(S),H=M.filter(h=>G.bereit(h)&&!h.job),q=G.quest(S),L=S.leute,geg=Object.keys(L).filter(k=>k!==S.ich);
 if(q&&q.done)tu('claim');for(const o of S.off)if(Math.random()<.1&&S.cash>4000&&!G.weiss(S,S.h[o.h]).b)tu('pruefe',o.h,'b');if(S.kb)S.kb=null;if(S.ev)for(let j=0;j<4;j++)if(tu('decide',j).ok)break;for(const k of S.kl||[])tu('klZahl',k.id);
 const A=S.auk;if(A&&A.ph==='live'&&A.von!=='me'&&A.von!==S.ich){const h=S.h[A.h],g=G.grenze(S,h),p=G.minGebot(A);if(p<g.hi&&G.rechne(S,h,p).ek<S.cash*a.f)tu('bieten',p)}
 if(Math.random()<a.ang&&S.cash>12000){const z=geg.sort((x,y)=>(S.pkt[y]||0)-(S.pkt[x]||0))[0],k=['abw','klag','treib'].find(k=>{const i=G.angInfo(S,k,z);return i.c&&i.c<S.cash*.25});if(k)tu('angriff',k,z)}
 let akt=2;for(const h of H){if(akt<1)break;if(h.def&&!h.def.w)tu('fix',h.id);if(!h.re&&h.zu<70&&S.cash>G.alC(S,h)*1.6){tu('alles',h.id);akt--}
  else if(!h.re&&S.time>240){const k=Object.keys(G.EX).find(k=>!G.ex(h,k)&&S.lv>=G.EX[k].lv&&S.cash>G.exC(S,h,k)*5);if(k){tu('extra',h.id,k);akt--}}
  if(h.q<1&&h.l>62&&Math.random()<.2)tu('setQ',h.id,1)}
 if(G.upOk(S))tu('up');const n=G.upNeed(S),spar=n&&n.okH&&S.cash>n.c*.55&&S.cash<n.c;if(S.lv>=2&&S.debt<G.hw(S)*.25&&S.cash<G.hw(S)*.1)tu('loan');if(spar&&Math.random()<.7)return;
 if(M.length<G.ZEN[S.lv].max){for(const o of S.off.slice().sort((x,y)=>G.VI[S.h[y.h].v].w-G.VI[S.h[x.h].v].w)){const h=S.h[o.h],r=G.rechne(S,h,o.p);if(r.ek>S.cash*a.f||o.p>r.g.hi*1.03)continue;if(o.p>r.g.lo&&!o.fest&&Math.random()<.5){tu('handeln',o.h,Math.round(r.g.lo*.97));return}if(tu('buy',o.h).ok)return}}
 if(S.lv>2){const h=H.filter(h=>!h.re&&h.s<G.ZEN[S.lv].st).sort((x,y)=>G.we(y)-G.we(x)).find(h=>S.cash>G.stockC(S,h).c*1.2);if(h&&tu('stock',h.id).ok)return}
 if(M.length<G.ZEN[S.lv].max){const e=M.find(h=>!h.t),pl=e||G.sicht(S).filter(h=>h.o==='f').sort((x,y)=>G.preis(S,x)-G.preis(S,y))[0],B=Object.keys(G.T).filter(t=>G.T[t].neu&&G.T[t].lv<=S.lv);if(pl){const t=B.sort((x,y)=>G.neuC(S,pl,y).c-G.neuC(S,pl,x).c).find(t=>S.cash*a.f>G.neuC(S,pl,t).c+(e?0:G.preis(S,pl)));if(t){if(!e)tu('buy',pl.id);tu('build',pl.id,t)}}}}
function spiel(min,arten){const R=Runde({code:'TEST',platz:arten.map((a,i)=>({n:a+i})),modus:'duell',dauer:min});R.los();const W=R.W;W.warte=null;const DT=.5,N=arten.map(()=>Math.random()*5),K=[];let fuehr=0,vor=null,wechsel=0,fr=null;
 for(let i=0;i<min*120+9&&!W.schluss;i++){R.takt(DT);W.alle.forEach((P,j)=>{P.fx=[];const a=ART[arten[j]];if((N[j]-=DT)>0||P.over)return;N[j]=a.t*(.6+Math.random()*.8);R.sicht(P,()=>zug(P,a,(k,...x)=>R.tu(P.name,k,x)))});
  if(i%60===0){const L=G.stand(W);if(L[0].p>L[1].p&&L[0].k!==vor){if(vor)wechsel++;vor=L[0].k;fr=W.time/60}}if(i&&i%(min*24)===0)K.push(W.alle.map(P=>`${W.pkt[P.ich]||0}p/${W.leute[P.ich].h}H/${W.leute[P.ich].w}W/${Math.round(W.leute[P.ich].v/1000)}k${P.lv}`).join(' : '))}
 const L=W.schluss||G.stand(W);return{sieg:W.alle.findIndex(P=>P.ich===L[0].k),min:W.time/60,grund:W.du.sieg?W.du.sieg.w:'zeit',wechsel,fr,pkt:W.alle.map(P=>W.pkt[P.ich]||0),K,pleite:W.alle.filter(P=>P.over).length,ang:W.alle.map(P=>P.z.ang||0),quest:W.alle.map(P=>P.quest)}}
module.exports=spiel;
if(require.main===module){const min=+process.argv[2]||75,n=+process.argv[3]||6,arten=(process.argv[4]||'gut,gut').split(','),E=arten.map(()=>0);for(let i=0;i<n;i++){const s=spiel(min,arten);E[s.sieg]++;console.log(`Sieg ${arten[s.sieg]}${s.sieg} nach ${s.min.toFixed(0)} min (${s.grund}), ${s.pkt.join(':')}, Führung ab ${s.fr?.toFixed(0)} min, Wechsel ${s.wechsel}, Pleiten ${s.pleite}, Angriffe ${s.ang}, Aufgaben ${s.quest}`);if(i<2)console.log('   '+s.K.join('\n   '))}console.log(arten.join(','),'Siege',E.join(':'))}
