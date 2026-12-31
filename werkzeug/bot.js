// Automatischer Testspieler für die Balance. Aufruf: node werkzeug/bot.js   oder   node werkzeug/bot.js 10,60
// "klug" spielt überlegt, "gierig" dreht Mieten hoch, renoviert kaum und nimmt jeden Mieter.
// Beide handeln nur alle paar Sekunden, etwa so schnell wie ein Mensch.
const EVZ={},BU={ein:0};const G=require('../game.js');
function run(klug,mins){const S=G.fresh(),lv=[],DT=.5;let L=1,deckel=0,zwang=0,h2=0,auk=0,bau=0,minusK=0;
 for(let i=0;i<mins*60/DT&&!S.over;i++){G.tick(S,DT);S.fx=[];if(!h2&&G.hz(S)>1)h2=(S.time/60).toFixed(1);if(S.dk)deckel++;if(S.log[0]&&/Zwangsverkauf/.test(S.log[0].t)&&S.log[0].d===S.time)zwang++;if(S.lv!==L){L=S.lv;lv.push((S.time/60).toFixed(0))}
  const t=G.ich(S);if(t&&S.lv<3&&i%2)G.tap(S,t.id);
  if(i%(klug?8:14))continue; // eine Runde Entscheidungen alle 4 bzw. 7 Sekunden
  if(S.auk&&S.auk.ph==='live'&&S.auk.von!=='me'){const h=S.h[S.auk.h],g=G.grenze(S,h),p=G.minGebot(S.auk),r=G.rechne(S,h,p);if(p<=(klug?g.lo:g.hi*1.35)&&r.ek<S.cash*(klug?.85:1)&&(!klug||r.freiGut>0)&&G.bieten(S,p).ok)auk++}
  if(S.auk&&S.auk.ph==='vor'&&klug)for(const k of['b','g'])if(!G.weiss(S,S.h[S.auk.h])[k]&&S.cash>2500)G.pruefe(S,S.auk.h,k);
  for(const p of S.post)if(p.th){const o=G.TH[p.th].o,h=S.h[p.h],m=G.absender(S,p);let i=klug?0:o.length-1;if(klug&&o[0].c&&o[0].c(S,h,m)>S.cash*.3)i=1;if(p.th==='kaufen')i=2;G.antwort(S,p.id,i);break}
  if(S.kb){if(S.kb.p>S.kb.g.hi)minusK++;S.kb=null}
  if(S.ev){const o=G.EV[S.ev.k].o,h=S.h[S.ev.h];EVZ[S.ev.k]=(EVZ[S.ev.k]||0)+1;let j=klug?0:o.length-1;while(j<o.length-1&&o[j][2]&&o[j][2](S,h)>S.cash*.6)j++;if(!G.decide(S,j).ok)G.decide(S,o.length-1)}if(klug)for(const h of G.mine(S))h.mt.forEach((m,j)=>{if(G.schl(m)&&m.wiss&&!m.kl&&(m.st||0)>0&&!(m.mz>S.time)&&S.cash>2500){if(m.ab)G.klage(S,h.id,j);else G.mahn(S,h.id,j)}});if(klug)for(const h of G.mine(S))if(h.wk&&S.cash>G.wkC(S,h)*1.5)G.wohn(S,h.id);const q=G.quest(S);if(q&&q.done)G.claim(S);const C=G.cash(S),M=G.mine(S),H=M.filter(h=>G.bereit(h)&&!h.job);let akt=klug?3:2;
  for(const h of H){if(akt<1)break;if(h.def&&S.cash>h.def.c*1.2){G.fix(S,h.id);akt--}
   if(G.frei(h)&&!h.ad){if(G.inserat(S,h.id).ok)akt--}
   if(h.bw&&(h.bw.length>1||i%40===0)){if(klug&&S.cash>700)for(let j=0;j<h.bw.length;j++)G.pruef(S,h.id,j,2);const b=h.bw.map((b,i)=>[i,klug?G.note(S,h,b)-(b.r?6:0)-(b.wx&&b.x!=='perle'?12:0):G.BW[b.k].m]).sort((a,b)=>b[1]-a[1])[0];G.nimm(S,h.id,b[0]);akt--}
   if(klug&&!h.re){const k=Object.keys(h.mb||{})[0];if(k&&S.cash>G.maC(h,k)*1.5){G.mangel(S,h.id,k);akt--}}
   if(!h.re){const k=G.BK.reduce((a,b)=>h.b5[b]<h.b5[a]?b:a);if(h.b5[k]<(klug?65:30)){if(!G.ich(S)&&G.we(h)<9){G.reno(S,h.id,k,'ich');akt--}else if(S.cash>G.btC(S,h,k,'firma')*(klug?3:8)){G.reno(S,h.id,k,'firma');akt--}}
    else if(klug&&S.quest>11){const k=Object.keys(G.EX).find(k=>!G.ex(h,k)&&S.lv>=G.EX[k].lv&&S.cash>G.exC(S,h,k)*(S.quest===12?1.1:4));if(k){G.extra(S,h.id,k);akt--}else if(S.lv>1&&h.zu>82&&!(h.lux>1)&&S.cash>G.luxC(S,h)*5){G.luxus(S,h.id);akt--}}}
   if(klug&&i%80===0){let b=h.q,bv=-1;for(let q=-2;q<=4;q++){if(G.laune(S,h,q)<(S.ruf<(G.upNeed(S)?.ruf||0)+3?60:50)||G.andrang(S,h,q)<.45)continue;if(q>bv){bv=q;b=q}}if(b!==h.q)G.setQ(S,h.id,Math.sign(b-h.q))}
   if(!klug&&h.q<4&&i%84===0)G.setQ(S,h.id,1)}
  for(const p of G.PR)if(!S.pj[p.id]&&S.lv>=p.lv&&(!p.c||S.cash>p.c*(klug?2.5:1.1)))G.proj(S,p.id);
  const u=G.units(S);if(S.lv>1){const mag=(k,n,f)=>S.st[k]<n&&S.cash>G.hireCost(S,k)*3&&C.sum>G.STAFF[k].w*f&&G.hire(S,k);mag('hw',Math.min(12,u/30+.7),2);mag('hm',u/25+(klug?.5:-1),2.5);mag('mk',u/40+.3,2.5);if(S.lv>2)mag('pl',S.lv-1,4)}
  if(S.lv>1)for(const r in G.BUE)if(!(S.bu||{})[r]&&S.cash>G.bA(S)*4&&C.sum>G.bL(S,r)*(klug?2.5:1.2)){if(!S.bk)G.stelle(S,r);if(S.bk){const L=S.bk.L;if(klug)L.forEach((b,i)=>G.zeugnis(S,i));const w=x=>({gold:9,fleiss:5,nett:4,ruppig:2,schussel:1,lang:0})[x.ch];G.einst(S,klug?L.indexOf(L.slice().sort((a,b)=>w(b)-w(a))[0]):0);BU.ein++}break}
  for(const k of G.VK)if(!S.vo[k]&&G.VI[k].r<=G.ZEN[S.lv].r&&(S.vt||S.cash>G.VI[k].c*(klug?2:1.2))){G.oeffne(S,k);break}
  if(G.upOk(S))G.up(S);const n=G.upNeed(S),spar=n&&n.okH&&n.okR&&S.cash>n.c*.5;
  if(S.lv>2&&S.debt<(klug?.3:.49)*G.hw(S)&&S.cash<G.verm(S)*.2&&C.sum>S.debt*.012)G.loan(S);
  if(spar)continue;
  if(G.hz(S)<G.ZEN[S.lv].max&&(!klug||S.quest>6)){let was=false;for(const o of S.off.slice()){const h=S.h[o.h],r=G.rechne(S,h,o.p),w=G.weiss(S,h);if(r.ek>S.cash*(klug?.8:1))continue;
    if(!klug){G.buy(S,o.h);was=true;break}
    if(!w.b){if(o.p<r.g.hi)G.pruefe(S,o.h,'b');continue}if(!w.g){if(o.p<r.g.hi*1.05)G.pruefe(S,o.h,'g');continue}
    if(o.p>r.g.lo&&!o.fest){G.handeln(S,o.h,Math.round(r.g.lo*.96));continue}
    if(o.p<=r.g.lo*1.01&&r.freiGut>0){G.buy(S,o.h);was=true;break}}if(was)continue}
  if(S.lv>2){const h=H.filter(h=>!h.re&&h.s<G.ZEN[S.lv].st).sort((a,b)=>G.we(b)-G.we(a)).find(h=>S.cash>G.stockC(S,h).c*1.4);if(h){G.stock(S,h.id);continue}}
  // Grund kaufen und selbst bauen: Bauplatz plus Haus muss locker drin sein
  if(S.lv>1&&G.hz(S)<G.ZEN[S.lv].max){const e=M.find(h=>!h.t),B=Object.keys(G.T).filter(t=>G.T[t].neu&&G.T[t].lv<=S.lv),pl=e||G.sicht(S).filter(h=>h.o==='f').sort((a,b)=>G.preis(S,a)-G.preis(S,b))[0];if(pl){const t=B.sort((a,b)=>G.neuC(S,pl,b).c-G.neuC(S,pl,a).c).find(t=>S.cash>(G.neuC(S,pl,t).c+(e?0:G.preis(S,pl)))*(klug?1.25:1.02));if(t){if(!e)G.buy(S,pl.id);if(G.build(S,pl.id,t).ok)bau++;continue}}}
  if(S.lv>=4){const h=G.sicht(S).filter(h=>h.o!=='me').sort((a,b)=>G.preis(S,a)/Math.max(1,G.we(a))-G.preis(S,b)/Math.max(1,G.we(b)))[0];if(h&&G.preis(S,h)<S.cash*.6)G.buy(S,h.id);if(S.lv>=5)for(const k in G.FIRM)if(!S.firm[k].weg)G.take(S,k)}}
 const s=G.share(S);return`${S.over?'PLEITE@'+(S.time/60).toFixed(0)+' ':''}2.Haus ${h2} Büro@min ${lv.join('/')} | Häuser ${G.hz(S)} Whg ${G.bew(S)}/${G.units(S)} Verm ${G.eur(G.verm(S))} Kasse ${G.eur(S.cash)} mtl ${G.eur(G.cash(S).sum)} Ruf ${S.ruf|0} Aufg ${S.quest} Stadt ${s.me}/${s.all} Viertel ${Object.keys(S.vo).length} Bau ${bau} Auk ${S.z.zuschlag} teuer ${minusK} Hyp ${G.eur(G.hyp(S))} Post ${S.z.post} AZ ${Object.keys(S.az).length}${zwang?' Zwangsverkauf×'+zwang:''}${deckel?' Deckel '+(deckel*DT/60).toFixed(0)+'min':''}${S.won?' SIEG':''} Büro ${Object.values(S.bu||{}).map(e=>e.ch+Math.round(e.s)+'/'+e.z).join(' ')} Themen ${Object.values(S.ge||{}).reduce((a,b)=>a+b[1],0)}`}
module.exports=run;run.EVZ=EVZ;
if(require.main===module){const[z,wer]=[process.argv[2]||'10,60',process.argv[3]];for(const m of z.split(',').map(Number))for(const k of wer==='klug'?[1]:wer==='gierig'?[0]:[1,0])for(let i=0;i<3;i++)console.log(m+'min',k?'klug  ':'gierig',run(k,m))}
