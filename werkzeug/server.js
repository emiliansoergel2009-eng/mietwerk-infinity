/* Spielserver ohne Abhängigkeiten: node werkzeug/server.js [Port]
   Liefert das Spiel aus und führt beliebig viele Runden. Jede Runde hat einen Code aus vier Buchstaben und eine Datei in runden/.
   Die Regeln stehen in game.js, eine Runde in runde.js, hier geht es nur um Verbindungen. */
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),G=require('../game.js'),Runde=require('./runde.js'),{WELT,MAX}=Runde;
const root=path.resolve(__dirname,'..'),port=+process.argv[2]||8123,ORT=process.env.RUNDEN||path.join(root,'runden'),ALT=path.join(root,'partie.json');
const FREI={'/':'index.html','/index.html':'index.html','/game.js':'game.js','/haeuser.js':'haeuser.js','/scene.js':'scene.js','/ui.js':'ui.js','/app.webmanifest':'app.webmanifest','/symbol.svg':'symbol.svg','/symbol.png':'symbol.png'},TYP={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'};
const runden=new Map(),VOLL=30; // Code → Runde. R.netz: Name → {res, id, alt}
const heim=()=>{const L=[];for(const N of Object.values(os.networkInterfaces()))for(const i of N)if(i.family==='IPv4'&&!i.internal&&!i.address.startsWith('169.254'))L.push('http://'+i.address+':'+port);return L.sort((a,b)=>(b.includes('//192.168.')?1:0)-(a.includes('//192.168.')?1:0))};

/* ---------- Runden ---------- */
const datei=R=>path.join(ORT,R.code+'.json');
function code(){for(let i=0;i<999;i++){const z=s=>s[Math.floor(Math.random()*s.length)],c=z('BDFGKLMNRSTW')+z('AEIOU')+z('BDFGKLMNRSTW')+z('AEIOU');if(!runden.has(c))return c}}
function anlegen(d){const R=Runde(d);R.netz=new Map();R.vor=new Map();runden.set(R.code,R);return R}
function sichern(R){if(!R.W)return;try{fs.writeFileSync(datei(R)+'.neu',JSON.stringify(R.pack()));fs.renameSync(datei(R)+'.neu',datei(R))}catch(e){console.error('Speichern ging nicht:',e.message)}}
function weg(R){runden.delete(R.code);try{fs.unlinkSync(datei(R))}catch(e){}}
function laden(){fs.mkdirSync(ORT,{recursive:true});for(const f of fs.readdirSync(ORT))if(/^[A-Z]{4}\.json$/.test(f))try{const d=JSON.parse(fs.readFileSync(path.join(ORT,f),'utf8'));if(d.w&&d.w.v===G.fresh().v){anlegen(d);console.log('Runde geladen:',d.code,d.platz.map(p=>p.n).join(', '))}}catch(e){console.error(f,'nicht lesbar:',e.message)}
 // Eine Partie aus der Zeit vor den Codes wird zur Runde
 if(fs.existsSync(ALT))try{const d=JSON.parse(fs.readFileSync(ALT,'utf8'));if(d.w.v===G.fresh().v){const R=anlegen({code:code(),platz:d.alle.map(P=>({n:P.name,ok:1})),modus:d.w.modus,dauer:0,w:d.w,alle:d.alle});sichern(R);fs.renameSync(ALT,ALT.replace('.json','-alt.json'));console.log('Alte Partie übernommen als',R.code)}}catch(e){console.error('partie.json nicht lesbar:',e.message)}}
const phase=R=>!R.W?'warte':R.W.schluss?'ende':'laeuft';
const kopf=R=>({r:R.code,ph:phase(R),modus:R.modus,dauer:R.dauer,max:MAX,leute:R.platz.map((p,i)=>({n:p.n,da:R.netz.has(p.n),ok:!!p.ok,wirt:!i})),rest:R.W&&R.W.ende?Math.max(0,Math.ceil((R.W.ende-R.W.time)/60)):0,offen:offen(R)});
// Mitmachen geht im Warteraum immer, später nur, solange es noch fair ist
const offen=R=>R.platz.length<MAX&&(!R.W||!R.W.schluss&&(R.W.modus!=='duell'||G.duPhase(R.W)<2));
const saal=R=>{for(const v of R.netz.values())if(!R.W)schreibe(v.res,{raum:kopf(R),adr:heim()})};

/* ---------- Zeit ---------- */
let letzt=Date.now(),nr=0;
function takt(){const t=Date.now(),dt=Math.min(.25,(t-letzt)/1000);letzt=t;nr++;
 for(const R of [...runden.values()]){try{if(R.netz.size)R.zu=t;const vor=R.W&&R.W.schluss;R.takt(dt,P=>R.netz.has(P.name));if(R.W&&!vor&&R.W.schluss)sichern(R)}catch(e){console.error(R.code,e)}
  if(nr%2===0&&R.W)for(const P of R.W.alle)sende(R,P);if(nr%60===0&&R.netz.size)sichern(R);
  // Aufräumen: leere Warteräume nach zehn Minuten, fertige Runden nach einem Tag, liegen gebliebene nach zwei Monaten
  if(nr%80===0&&!R.netz.size&&t-R.zu>({warte:6e5,ende:864e5,laeuft:5184e6})[phase(R)])weg(R)}}

/* ---------- Übertragung: beim ersten Mal alles, danach nur, was sich geändert hat ---------- */
const kurz=(k,v)=>k==='auk'&&v?{...v,lim:undefined,nx:undefined}:v,schreibe=(res,o)=>{try{res.write('data: '+JSON.stringify(o)+'\n\n')}catch(e){}};
function sende(R,P){const n=R.netz.get(P.name),W=R.W;if(!n)return;const o={};if(n.alt.nr!==W.nr){n.alt={nr:W.nr,k:{},h:[]};o.neu=1;o.raum=kopf(R)}
 R.sicht(P,()=>{for(const k of[...Object.keys(P),...WELT]){if(k==='h'||k==='fx')continue;const j=JSON.stringify(kurz(k,P[k]))??'null';if(n.alt.k[k]!==j){n.alt.k[k]=j;(o.s||(o.s={}))[k]=JSON.parse(j)}}
  for(const h of W.h){const j=JSON.stringify(h);if(n.alt.h[h.id]!==j){n.alt.h[h.id]=j;(o.h||(o.h=[])).push(h)}}
  if(P.fx.length){o.fx=P.fx;P.fx=[]}schreibe(n.res,o)})}

/* ---------- Befehle ---------- */
const nein=m=>({ok:false,m}),ja=(m='')=>({ok:true,m}),DAU=[45,75,90],spielart=(R,x)=>{const[m,d]=x||[];if(Object.hasOwn(G.MOD,m)){R.modus=m;R.dauer=m==='duell'?(DAU.includes(d)?d:75):([5,10].includes(d)?d:0)}};
function befehl(R,name,b){const a=b.a,i=R.platz.findIndex(p=>p.n===name),wirt=i===0;if(i<0)return nein('Du sitzt nicht in dieser Runde.');
 if(!R.W){
  if(a==='bereit'){R.platz[i].ok=b.x&&b.x[0]?1:0;saal(R);return ja()}
  if(a==='art'){if(!wirt)return nein('Das stellt ein, wer die Runde eröffnet hat.');spielart(R,b.x);saal(R);return ja()}
  if(a==='raus'){R.platz.splice(i,1);const v=R.netz.get(name);R.netz.delete(name);if(v)v.res.end();if(!R.platz.length)weg(R);else saal(R);return ja()}
  if(a==='start'){if(!wirt)return nein('Das startet, wer die Runde eröffnet hat.');R.platz=R.platz.filter(p=>R.netz.has(p.n));if(R.platz.length<2)return nein('Es fehlt noch jemand zum Mitspielen.');const w=R.platz.filter((p,j)=>j&&!p.ok);if(w.length)return nein(`${w.map(p=>p.n).join(' und ')} ${w.length>1?'sind':'ist'} noch nicht bereit.`);R.los();sichern(R);return ja()}
  return nein('')}
 if(a==='nochmal'){if(!R.W.schluss)return nein('Die Runde läuft noch.');R.W=null;for(const p of R.platz)p.ok=0;R.platz=R.platz.filter(p=>R.netz.has(p.n));try{fs.unlinkSync(datei(R))}catch(e){}for(const v of R.netz.values())v.alt={};saal(R);return ja()}
 if(a==='ende'){if(!wirt)return nein('Das kann nur, wer die Runde eröffnet hat.');if(!R.W.schluss){R.fertig();sichern(R)}return ja()}
 return R.tu(name,a,b.x)}

/* ---------- Webserver ---------- */
const sauber=n=>String(n||'').replace(/[^\p{L}\p{N} .\-]/gu,'').trim().slice(0,16),kenn=n=>String(n||'').replace(/[^a-z0-9]/gi,'').slice(0,24),fach=c=>runden.get(String(c||'').toUpperCase());
const lies=(q,a,json,max,f)=>{// Nur Anfragen vom Spiel selbst, nicht von fremden Webseiten
 if(!/^application\/json/.test(q.headers['content-type']||''))return json({},415);const T=[];let n=0;q.on('data',c=>{n+=c.length;if(n>max)q.destroy();else T.push(c)});q.on('end',()=>{const d=Buffer.concat(T).toString('utf8');let o;try{o=JSON.parse(d)}catch(e){return json({},400)}if(!o||typeof o!=='object')return json({},400);f(o,d)})};
const S=http.createServer((q,a)=>{let u;try{u=new URL(q.url,'http://x')}catch(e){a.writeHead(400);return a.end()}
 const json=(o,c=200)=>{a.writeHead(c,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});a.end(JSON.stringify(o))};
 if(u.pathname==='/api/da')return json({mw:2,runden:[...runden.values()].filter(R=>phase(R)!=='ende').map(kopf),adr:heim()});
 // Sicherung für das Spiel allein, je Gerät eine Datei
 if(u.pathname==='/api/stand'){const ip=(q.socket.remoteAddress||'').replace('::ffff:',''),D=path.join(root,'stand-'+(ip==='::1'||ip==='127.0.0.1'?'hier':ip.replace(/[^\w]/g,'-'))+'.json');
  if(q.method!=='POST')return fs.readFile(D,'utf8',(e,d)=>{a.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});a.end(e?'null':d)});
  return lies(q,a,json,4e6,(o,d)=>{try{if(o.weg)fs.rmSync(D,{force:true});else if(o.v&&Array.isArray(o.h)){try{const v=JSON.parse(fs.readFileSync(D,'utf8'));if(v.time>o.time+60)fs.copyFileSync(D,D.replace('.json','-vorher.json'))}catch(e){}fs.writeFileSync(D+'.neu',d);fs.renameSync(D+'.neu',D)}json({ok:true})}catch(e){json({},500)}})}
 if(u.pathname==='/api/neu'&&q.method==='POST')return lies(q,a,json,2000,o=>{const n=sauber(o.n);if(!n)return json(nein('Bitte gib einen Namen ein.'));if(runden.size>=VOLL)return json(nein('Hier laufen schon sehr viele Runden.'));const R=anlegen({code:code(),platz:[{n,id:kenn(o.id),ok:1}]});spielart(R,o.x);json({ok:true,r:R.code})});
 if(u.pathname==='/api/strom'){const n=sauber(u.searchParams.get('n')),id=kenn(u.searchParams.get('id')),R=fach(u.searchParams.get('r'));if(!n)return json({},400);
  a.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store','X-Accel-Buffering':'no'});a.write('retry: 1500\n\n');const halt=m=>{schreibe(a,{halt:m});a.end()};
  if(!R)return halt('Diese Runde gibt es nicht mehr.');let p=R.platz.find(p=>p.n===n);const v0=R.netz.get(n);
  // Derselbe Name auf einem anderen Gerät: nur, wenn dort gerade niemand spielt
  if(v0&&v0.id!==id)return halt(`${n} spielt hier schon. Nimm bitte einen anderen Namen.`);
  if(!p){if(!offen(R))return halt(R.platz.length>=MAX?'Diese Runde ist voll.':'Diese Runde ist schon zu weit. Mitmachen geht nur am Anfang.');p={n,id,ok:0};R.platz.push(p);if(R.W){R.dazu(n);R.W.warte=[...(R.W.warte||[]),n]}}
  p.id=id;if(v0)try{schreibe(v0.res,{raus:1});v0.res.end()}catch(e){}
  const v={res:a,id,alt:{}};R.netz.set(n,v);q.on('close',()=>{if(R.netz.get(n)===v){R.netz.delete(n);saal(R)}});if(R.W)sende(R,R.W.alle.find(P=>P.name===n));else saal(R);return}
 if(u.pathname==='/api/tu'&&q.method==='POST')return lies(q,a,json,2000,b=>{const R=fach(b.r),n=sauber(b.n),v=R&&R.netz.get(n);if(!v||v.id!==kenn(b.id))return json(nein('Die Verbindung war weg. Bitte kurz warten.'));const r=befehl(R,n,b);json({ok:!!r.ok,m:r.m||'',p:r.p});const P=R.W&&R.W.alle.find(P=>P.name===n);if(P)sende(R,P)});
 const f=FREI[u.pathname];if(!f){a.writeHead(404);return a.end('Nicht gefunden')}
 fs.readFile(path.join(root,f),(e,d)=>{if(e){a.writeHead(404);return a.end()}a.writeHead(200,{'Content-Type':TYP[path.extname(f)],'Cache-Control':'no-store'});a.end(d)})});
laden();setInterval(takt,125);
setInterval(()=>{for(const R of runden.values())for(const v of R.netz.values())try{v.res.write(': da\n\n')}catch(e){}},15000);
S.on('error',e=>{console.error(e.code==='EADDRINUSE'?`Port ${port} ist schon belegt. Läuft das Spiel schon?`:e.message);process.exit(1)});
S.listen(port,()=>{console.log('Mietwerk läuft.\n  Hier:            http://localhost:'+port);for(const x of heim())console.log('  Im Heimnetz:     '+x)});
for(const s of['SIGINT','SIGTERM'])process.on(s,()=>{for(const R of runden.values())sichern(R);process.exit(0)});
