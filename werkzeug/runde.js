/* Eine Runde: eine Stadt (W), die allen gehört, und je Mitspieler ein eigener Teil (P).
   In der Stadt heißen Besitzer s0, s1 …; bevor Regeln für jemanden laufen, wird sein Kürzel auf 'me' umgestellt und danach zurück (sicht).
   Weiß nichts vom Netz: server.js hängt Leitungen daran, duellbot.js spielt sie ohne Browser durch. */
const G=require('../game.js'),MAX=4;
const FARBE=['#8a56c9','#1f9e9a','#c2578f','#7d6a4f'],START=['3,2','4,3','2,3','4,2','3,4'];
// Diese Felder gehören der Stadt und sind für alle gleich. Neue gemeinsame Felder hier eintragen
const WELT=['time','h','off','nOff','idx','zins','firm','welt','nWelt','auk','nAuk','leute','ende','schluss','pause','modus','pkt','wv','kurs','du','warte'];
const SPRUCH=['Gut gekauft!','Viel zu teuer!','Den schnappe ich mir.','Schöne Grüße vom Notar.','Pause für Kaffee?','Das wird knapp für dich.'];
module.exports=function Runde(r){
 // r = {code, name:[Plätze: {n,id,ok}], modus, dauer, W}
 const R={code:r.code,platz:r.platz||[],modus:r.modus||'duell',dauer:r.dauer??75,W:null,zu:r.zu||Date.now(),drin:null};let fehlt0=0,nr=0;const zuletzt={};
 const aktiv=()=>R.W.alle.filter(P=>!P.weg);
 function binde(P){const W=R.W;for(const k of WELT)Object.defineProperty(P,k,{get:()=>W[k],set:v=>{W[k]=v},enumerable:false,configurable:true});
  Object.defineProperty(P,'fuer',{value:f=>sicht(P,f),enumerable:false});Object.defineProperty(P,'rund',{get:()=>W,enumerable:false});return P}
 function rahme(){const W=R.W;Object.defineProperty(W,'vo',{get:()=>W.wv,enumerable:false});Object.defineProperty(W,'lv',{get:()=>Math.max(1,...W.alle.map(P=>P.lv)),enumerable:false});Object.defineProperty(W,'cash',{get:()=>Math.max(2000,...W.alle.map(P=>P.cash)),enumerable:false});W.alle.forEach(binde)}
 const tausch=(a,b)=>{for(const h of R.W.h)if(h.o===a)h.o=b};
 function sicht(P,f){if(R.drin===P)return f();const vor=R.drin;if(vor)tausch('me',vor.ich);tausch(P.ich,'me');R.drin=P;try{return f()}finally{tausch('me',P.ich);R.drin=vor;if(vor)tausch(vor.ich,'me')}}
 function dazu(n){const W=R.W,i=W.alle.length,F=G.fresh(),P={};for(const k in F)if(!WELT.includes(k))P[k]=F[k];P.ich='s'+i;P.auf=W.modus==='auftrag'?G.zieh():null;P.name=n;P.log=[];P.feed=0;P.fx=[];
  // Wer später kommt, startet so stark wie der Durchschnitt der anderen
  const spaet=W.modus==='duell'&&W.time>60?W.alle.reduce((a,Q)=>a+(W.leute[Q.ich].v||0),0)/W.alle.length:0;W.alle.push(P);binde(P);
  // Jeder startet gleich, jeder in seinem eigenen Block
  const b=START.find(b=>W.h.filter(h=>h.b===b).length===4&&!W.h.some(h=>h.b===b&&(W.leute[h.o]||h.o==='s'+i)))||START[0],alt=W.h.filter(h=>h.b===b);W.off=W.off.filter(o=>!alt.some(h=>h.id===o.h));if(W.auk&&alt.some(h=>h.id===W.auk.h))W.auk=null;
  W.leute[P.ich]={n,c:FARBE[i],v:0,da:false};const h=G.startHaus(W,b);h.o=P.ich;P.start=h.id;P.log=[{t:'Du hast eine Bruchbude geerbt. Dein Büro ist der Küchentisch.',k:'i',h:h.id,d:W.time}];
  if(W.modus==='duell')sicht(P,()=>{G.duStart(P);for(const k in W.wv)P.vo[k]=1;if(spaet)P.cash+=Math.max(0,spaet-G.verm(P))});werte(P);return P}
 const werte=P=>sicht(P,()=>Object.assign(R.W.leute[P.ich],{v:Math.round(G.verm(P)),a:G.aufN(P),lv:P.lv,h:G.hz(P),w:G.units(P),ruf:Math.round(P.ruf)}));
 R.los=()=>{const S=G.fresh(),W=R.W={v:S.v,fr:1,alle:[],nr:Date.now()};for(const k of WELT)W[k]=S[k]??null;Object.assign(W,{leute:{},modus:R.modus,pkt:{},schluss:null,pause:null,ende:R.modus==='duell'?(R.dauer||75)*60:R.dauer?R.dauer*12*G.MON:0,nAuk:200});
  if(R.modus==='duell'){W.wv={};for(const k of G.DU.ph[0][1])W.wv[k]=1;W.nAuk=1e9;W.du={ph:1,n:150,w:null,a:'w',ko:null,sieg:null}}
  S.h[S.start].o='p';rahme();for(const p of R.platz)dazu(p.n);W.warte=W.alle.map(P=>P.name)};
 R.dazu=dazu;R.sicht=sicht;R.binde=binde;R.aktiv=aktiv;
 const amZiel=()=>{const W=R.W;return W.modus==='duell'?!!(W.du&&W.du.sieg):W.modus==='auftrag'?aktiv().some(P=>W.leute[P.ich].a>=3):W.modus==='rennen'?aktiv().some(P=>P.lv>=3):W.modus==='team'&&!!W.firm.hai.weg};
 function fertig(){const W=R.W;for(const P of W.alle)werte(P);W.schluss=G.stand(W).map(x=>({...x,...(W.leute[x.k]?{w:W.leute[x.k].w,ruf:W.leute[x.k].ruf}:{})}));if(W.modus==='duell'&&W.du.sieg&&W.du.sieg.w==='alle')W.schluss.sort((a,b)=>(b.k===W.du.sieg.k)-(a.k===W.du.sieg.k))}
 R.fertig=fertig;
 // da(P): ist diese Person gerade verbunden?
 R.takt=(dt,da=()=>true)=>{const W=R.W;if(!W)return;nr++;for(const P of W.alle){W.leute[P.ich].da=da(P);if(da(P))P.weg=0}
  const fehlen=aktiv().filter(P=>!P.over&&!da(P)),wer=W.alle.some(da);fehlt0=fehlen.length?fehlt0+dt:0;W.pause=wer?fehlt0>6?fehlen.map(P=>P.name):null:['alle'];
  if(W.warte){W.warte=W.warte.filter(n=>W.alle.some(P=>P.name===n&&!P.weg));if(!W.warte.length)W.warte=null}
  if(W.pause||W.warte||W.schluss||!wer)return;
  G.weltTick(W,dt);for(const P of aktiv()){sicht(P,()=>G.ichTick(P,dt));if(nr%8===0)werte(P)}
  // Ist im Duell nur noch einer übrig, hat er gewonnen
  if(W.modus==='duell'&&W.alle.length>1&&!W.du.sieg){const L=aktiv().filter(P=>!P.over);if(L.length===1&&W.alle.some(P=>P.over))W.du.sieg={k:L[0].ich,w:'pleite'}}
  if(W.ende&&W.time>=W.ende||amZiel())fertig()};
 R.tu=(name,a,x0)=>{const W=R.W,P=W&&W.alle.find(P=>P.name===name);if(!P)return{ok:false,m:'Du spielst in dieser Runde nicht mit.'};
  if(a==='ohne'){for(const Q of W.alle)if(!W.leute[Q.ich].da)Q.weg=1;return{ok:true,m:'Es geht ohne die anderen weiter. Ihre Häuser ruhen solange.'}}
  if(a==='tourok'){if(W.warte)W.warte=W.warte.filter(n=>n!==name);if(W.warte&&!W.warte.length)W.warte=null;return{ok:true,m:''}}
  if(a==='jetzt'){if(R.platz[0]&&R.platz[0].n!==name)return{ok:false,m:'Das kann nur, wer die Runde eröffnet hat.'};W.warte=null;return{ok:true,m:''}}
  if(a==='gruss'){const t=SPRUCH[+(x0||[])[0]];if(!t||Date.now()-(zuletzt[name]||0)<4000)return{ok:false,m:'Einen Moment noch.'};zuletzt[name]=Date.now();for(const Q of W.alle)if(Q!==P){Q.log.unshift({t:`${name}: „${t}“`,k:'h',h:null,d:W.time});Q.feed++}return{ok:true,m:'Abgeschickt.'}}
  if(!G.AKT.includes(a)||W.pause||W.warte||W.schluss||P.over)return{ok:false,m:W.pause?'Gerade ist Pause.':W.warte?'Es geht gleich los.':''};
  const x=(Array.isArray(x0)?x0:[]).slice(0,4);if(!x.every(v=>v===null||typeof v==='number'&&isFinite(v)||typeof v==='string'&&/^[a-z0-9.\-]{1,14}$/i.test(v)))return{ok:false,m:''};
  try{return sicht(P,()=>G[a](P,...x.map(v=>v===null?undefined:v)))||{ok:true,m:''}}catch(e){console.error('Befehl',a,x,e.message);return{ok:false,m:'Das ging gerade nicht.'}}};
 R.pack=()=>{const o={code:R.code,platz:R.platz,modus:R.modus,dauer:R.dauer,zu:R.zu};if(R.W){const{alle,...w}=R.W;o.w=w;o.alle=alle}return o};
 if(r.w){R.W={...r.w,alle:r.alle};const W=R.W;for(const P of W.alle){P.fx=[];W.leute[P.ich].da=false}if(!W.fr)G.auffrischen(W);rahme();for(const P of W.alle)if(!P.fr)G.auffrischen(P,1)}
 return R};
Object.assign(module.exports,{WELT,MAX});
