/* Mietwerk Infinity – Spielregeln ohne Oberfläche. Läuft auch in Node (werkzeug/bot.js).
   Ein Monat dauert MON Sekunden. Aktionen geben {ok,m} zurück, m ist die Meldung für den Spieler. */
var Game=(()=>{
const MON=30,rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)],chance=p=>Math.random()<p,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const nice=x=>{const p=Math.pow(10,Math.max(0,Math.floor(Math.log10(Math.max(1,x)))-2));return Math.round(x/p)*p};
const eur=n=>{const a=Math.abs(n);if(a>=1e9)return(n/1e9).toLocaleString('de-DE',{maximumFractionDigits:2})+' Mrd. €';if(a>=1e6)return(n/1e6).toLocaleString('de-DE',{maximumFractionDigits:2})+' Mio. €';return Math.round(n).toLocaleString('de-DE')+' €'};

/* ---------- Häuser ---------- */
// we = Wohnungen je Stufe, p = Preisfaktor, m = Mietfaktor
// b = Baukosten-Faktor, neu = darf man selbst bauen, uni = gibt es nur einmal in der Stadt (Wahrzeichen)
const T={
 klein:{n:'Häuschen',we:2,fl:1,add:1,neu:1,lv:2,b:.42,p:.5},
 doppel:{n:'Doppelhaus',we:4,fl:2,add:1,neu:1,lv:2,b:.58,p:.62},
 reihe:{n:'Reihenhäuser',we:5,fl:2,add:1,neu:1,lv:3,b:.68,p:.74},
 alt:{n:'Altbau',we:6,fl:3,add:1,neu:0,p:.85},
 fach:{n:'Fachwerkhaus',we:3,fl:2,add:1,neu:0,m:1.35,p:.8,bes:'Unter Denkmalschutz: Die Fassade kostet mehr, dafür zahlen die Leute gern etwas drauf'},
 giebel:{n:'Kaufmannshaus',we:4,fl:4,add:1,neu:0,m:1.15,p:.92,bes:'Großes Ladenlokal unten: Läden zahlen hier ein Viertel mehr'},
 hof:{n:'Hofhaus',we:9,fl:3,add:1,neu:0,p:.95,bes:'Grüner Innenhof: Alle Mieter sind zufriedener'},
 arkade:{n:'Arkadenhaus',we:6,fl:3,add:1,neu:0,m:1.1,p:1,bes:'Unter den Bögen flanieren alle vorbei: Läden laufen am besten'},
 mfh:{n:'Mehrfamilienhaus',we:8,fl:3,add:2,neu:1,lv:3,p:.98},
 loft:{n:'Speicherhaus',we:10,fl:4,add:1,neu:0,m:1.15,p:1.1},
 block:{n:'Wohnblock',we:16,fl:4,add:2,neu:1,lv:4,p:1.12},
 villa:{n:'Architektenhaus',we:2,fl:2,add:1,neu:1,lv:4,m:2.4,p:1.2},
 anwesen:{n:'Seevilla',we:2,fl:2,add:1,neu:1,lv:4,m:4.2,p:1.3},
 terr:{n:'Terrassenhaus',we:12,fl:4,add:2,neu:1,lv:4,m:1.35,p:1.25},
 hoch:{n:'Hochhaus',we:30,fl:13,add:5,neu:1,lv:5,p:1.35},
 turm:{n:'Wolkenkratzer',we:64,fl:30,add:8,neu:1,lv:5,m:1.1,p:1.45},
 muehle:{n:'Alte Windmühle',we:3,fl:4,add:0,uni:1,lv:2,m:1.7,p:.9,d:'Steht seit 1781 am Dorfrand. Dreht sich noch'},
 gruender:{n:'Gründervilla',we:6,fl:3,add:0,uni:1,lv:2,m:1.6,p:1,d:'Mit Turm, Stuck und einem sehr alten Garten'},
 eck:{n:'Goldenes Eck',we:16,fl:5,add:0,uni:1,lv:3,m:1.3,p:1.1,d:'Das bekannteste Eckhaus der Altstadt'},
 leucht:{n:'Leuchtturm',we:2,fl:8,add:0,uni:1,lv:3,m:4,p:1.1,d:'Zwei Wohnungen, 114 Stufen, kein Aufzug'},
 speicher:{n:'Großer Speicher',we:40,fl:6,add:0,uni:1,lv:3,m:1.2,p:1.15,d:'Hundert Jahre Kaffee, heute Lofts'},
 schloss:{n:'Schloss Hohenstein',we:8,fl:3,add:0,uni:1,lv:4,m:5,p:1.4,d:'Vier Türme, ein Hof, Gespenst inklusive'},
 rund:{n:'Rundhaus am See',we:36,fl:6,add:0,uni:1,lv:4,m:1.5,p:1.25,d:'Ein Ring aus Wohnungen, jede mit Seeblick'},
 gruen:{n:'Grüner Turm',we:60,fl:18,add:0,uni:1,lv:4,m:1.35,p:1.35,d:'Auf jedem Balkon wächst ein Baum'},
 zwill:{n:'Zwillingstürme',we:140,fl:38,add:0,uni:1,lv:5,m:1.2,p:1.5,d:'Zwei Türme, verbunden durch eine Brücke im 18. Stock'},
 nadel:{n:'Weiße Nadel',we:180,fl:54,add:0,uni:1,lv:5,m:1.4,p:1.6,d:'Das höchste Haus der Stadt'}};
const tm=h=>T[h.t]&&T[h.t].m||1;
// Besondere Gebäude wirken auf die direkten Nachbarn
const X={park:{n:'Park',c:90000,lv:4,e:0,k:400,d:'Nachbarhäuser: deutlich mehr Bewerber',i:'baum'},cafe:{n:'Café',c:70000,lv:3,e:2900,k:900,d:'Bringt etwas Geld, Nachbarn sind zufriedener',i:'topf'},laden:{n:'Supermarkt',c:190000,lv:4,e:7800,k:1500,d:'Bringt selbst Geld, Nachbarn sind zufriedener',i:'korb'},kita:{n:'Kita',c:240000,lv:4,e:0,k:400,d:'Nachbarn sind viel zufriedener und bleiben',i:'herz'},hotel:{n:'Hotel',c:2.6e6,lv:5,e:95000,k:38000,d:'Bringt viel Geld, braucht keine Mieter',i:'koffer'}};
// h = nötige Häuser, ruf = nötiger Ruf, c = Kosten für den Ausbau
const ZEN=[null,
 {n:'Küchentisch',max:3,r:1,st:1,neu:['Renovieren','Mieter aussuchen','Häuser kaufen']},
 {n:'Kellerbüro',max:7,r:2,st:1,c:15000,h:2,ruf:0,neu:['Personal einstellen: Handwerker, Hausmeister, Maklerin','Bis zu 7 Häuser','Ein neues Viertel deiner Wahl','Grundstücke kaufen und selbst bauen']},
 {n:'Ladenbüro',max:14,r:3,st:2,c:85000,h:5,ruf:45,neu:['Ein neues Viertel deiner Wahl','Reihenhäuser, Mehrfamilienhäuser, Cafés','Bank und Kredite','Häuser aufstocken','Planer und große Projekte']},
 {n:'Bürohaus',max:32,r:4,st:3,c:950000,h:10,ruf:52,neu:['Ein neues Viertel deiner Wahl','Wohnblocks, Villen, Terrassenhäuser','Firmen Häuser abkaufen','Parks, Läden, Kitas']},
 {n:'Firmenzentrale',max:90,r:5,st:4,c:1.4e7,h:22,ruf:60,neu:['Die City steht dir offen','Hochhäuser, Wolkenkratzer, Hotels','Ganze Firmen übernehmen']},
 {n:'Konzernturm',max:999,r:5,st:5,c:9e7,h:50,ruf:66,neu:['Keine Grenze mehr','Häuser auf Stufe 5']}];
const FIRM={hai:{n:'Immo-Hai',c:'#cf5540'},kron:{n:'Kronberg Invest',c:'#dba52c'},gen:{n:'Genossenschaft',c:'#55a06e'}};
/* Bauteile: jedes hat seinen eigenen Zustand (0–100) und genau eine Aufgabe. c = Preis je Wohnung bei der Firma.
   Das Haus zeigt sie: Dachlöcher, fleckige Fassade, zugenagelte Fenster, Rauch aus dem Schornstein. */
const BT={
 dach:{n:'Dach',c:460,i:'dach',gut:'Dicht. Es geht kaum etwas kaputt',weh:'Undicht. Ständig geht etwas kaputt',z:'schützt vor Schäden'},
 fass:{n:'Fassade',c:330,i:'pinsel',gut:'Frisch. Lockt viele Bewerber an',weh:'Schäbig. Wenige wollen hier wohnen',z:'bringt mehr Bewerber'},
 fen:{n:'Fenster',c:380,i:'fenster',gut:'Dicht. Du sparst Hauskosten',weh:'Es zieht. Die Hauskosten sind hoch',z:'senkt die Hauskosten'},
 bad:{n:'Bäder',c:480,i:'bad',gut:'Schön. Du bekommst die volle Miete',weh:'Eklig. Dafür zahlt keiner viel',z:'bringt mehr Miete'},
 heiz:{n:'Heizung',c:360,i:'feuer',gut:'Warm. Die Mieter sind zufrieden',weh:'Kalt. Die Mieter ärgern sich',z:'hebt die Laune'}};
const BK=Object.keys(BT);
// Versteckte Mängel: Von außen sieht man sie nicht. c = Kosten je Wohnung
const MA={keller:{n:'Feuchter Keller',c:1500},elek:{n:'Alte Elektrik',c:1200},rohr:{n:'Marode Leitungen',c:1700},asbest:{n:'Asbest im Boden',c:2100},schwamm:{n:'Hausschwamm im Dachstuhl',c:2600},riss:{n:'Riss im Fundament',c:3200}};
const MK=Object.keys(MA),maC=(h,k)=>nice(MA[k].c*menge(h)*h.la*((h.mb||{})[k]===2?1.35:1));
// Extras: einmal je Haus einbauen, c = Preis je Wohnung
const EX={
 kueche:{n:'Einbauküchen',c:1900,lv:1,i:'topf',d:'10 % mehr Miete'},
 daemm:{n:'Dämmung',c:1500,lv:1,i:'schild',d:'Ein Drittel weniger Hauskosten'},
 balkon:{n:'Balkone',c:2000,lv:2,i:'balkon',d:'Mehr Bewerber, bessere Laune'},
 aufzug:{n:'Aufzug',c:2600,lv:3,i:'aufzug',d:'8 % mehr Miete, mehr Bewerber'},
 dach:{n:'Dachgarten',c:2800,lv:3,i:'baum',d:'Sehr gute Laune, 4 % mehr Miete'},
 garage:{n:'Tiefgarage',c:4400,lv:4,i:'auto',d:'90 € extra je Wohnung im Monat'}};
// Sets: zwei passende Extras zusammen bringen einen Bonus
const SET={wohl:{n:'Wohlfühlhaus',a:['kueche','balkon'],d:'Laune +8'},oeko:{n:'Öko-Haus',a:['daemm','dach'],d:'Ruf steigt mit'},komf:{n:'Komforthaus',a:['aufzug','garage'],d:'7 % mehr Miete'}};
const LUX={c:5200,z:70,lv:2};
// Für wen die Anzeige gedacht ist. f = Tempo, mit dem Bewerber kommen
const MG={
 alle:{n:'Alle',lv:1,i:'pers',f:1,d:'Bunt gemischt, am schnellsten'},
 stud:{n:'Studenten',lv:1,i:'idee',f:.95,d:'Kommen schnell, feiern gern, wohnen viel ab'},
 fam:{n:'Familien',lv:1,i:'herz',f:.75,d:'Bleiben lange, mögen es ruhig'},
 senior:{n:'Senioren',lv:2,i:'sonne',f:.7,d:'Schonen das Haus, mögen es ruhig'},
 reich:{n:'Gutverdiener',lv:2,i:'ruf',f:.55,d:'Zahlen viel, kommen nur in gepflegte Häuser'},
 ferien:{n:'Kurzzeit',lv:3,i:'koffer',f:.8,d:'Viel Geld, schadet aber deinem Ruf'}};
/* Mieter: s = einer, n = mehrere, m = Miete, l = Laune, v = Verschleiß, r = Risiko nicht zu zahlen,
   w = Wunsch ans Haus, k = laut (1) oder ruhebedürftig (-1) */
const BW=[
 {s:'Junges Paar',n:'Junge Paare',g:'alle',m:1,l:3,v:1,r:.1,w:'balkon',k:0,t:'Streiten nur über Zimmerpflanzen'},
 {s:'Studenten-WG',n:'Studenten-WGs',g:'stud',m:.97,l:5,v:1.6,r:.17,w:'billig',k:1,t:'Kochen nachts Nudeln, feiern gern'},
 {s:'Familie',n:'Familien',g:'fam',m:1.02,l:6,v:1.25,r:.06,w:'gruen',k:-1,t:'Bobbycar im Flur, bleiben aber ewig'},
 {s:'Rentnerpaar',n:'Rentnerpaare',g:'senior',m:.96,l:5,v:.5,r:.02,w:'warm',k:-1,t:'Fegen freiwillig den Hof'},
 {s:'Ärztin',n:'Ärztinnen',g:'reich',m:1.18,l:0,v:.7,r:.02,w:'gepflegt',k:-1,t:'Nie da, zahlt pünktlich'},
 {s:'Band „Nachtschicht“',n:'Bands',g:'stud',m:1.14,l:0,v:1.5,r:.25,w:'dach',k:1,t:'Die Proben sind wirklich nur leise'},
 {s:'Tischler',n:'Handwerker',g:'alle',m:.96,l:2,v:.3,r:.06,w:'billig',k:0,t:'Repariert vieles gleich selbst'},
 {s:'Influencerin',n:'Influencer',g:'reich',m:1.26,l:-3,v:1.1,r:.28,w:'schick',k:1,t:'Ringlicht im Treppenhaus'},
 {s:'Katzenfreundin',n:'Katzenfreunde',g:'senior',m:1.06,l:2,v:1.3,r:.07,w:'balkon',k:0,t:'Elf Katzen. Offiziell zwei'},
 {s:'Monteur auf Zeit',n:'Monteure auf Zeit',g:'ferien',m:1.34,l:-7,v:1.5,r:.1,w:'kueche',k:1,t:'Zahlt gut, grüßt selten'},
 {s:'Alleinerziehende',n:'Alleinerziehende',g:'fam',m:.98,l:6,v:1,r:.05,w:'warm',k:0,t:'Sucht schon lange, sehr dankbar'},
 {s:'Messegast',n:'Messegäste',g:'ferien',m:1.45,l:-9,v:1.2,r:.05,w:'gepflegt',k:0,t:'Lässt den Rollkoffer um fünf Uhr rollen'}];
const WU={balkon:'einen Balkon',billig:'höchstens übliche Miete',gruen:'Park, Kita oder Balkon',warm:'eine gute Heizung',gepflegt:'ein gepflegtes Haus',dach:'ein dichtes Dach',schick:'Dachgarten oder Luxus',kueche:'eine Einbauküche'};
const NAM='Weber Yilmaz Schmitt Kowalski Hoffmann Nguyen Becker Demir Krüger Rossi Vogel Petrovic Lang Haas Öztürk Brandt Kaya Winter Sommer Novak Fuchs Peters Engel Roth Kaiser Ali Busch Sauer Pohl Arslan Horn Jansen Lorenz Keller Franke Simon Baumann Ludwig Otto Marino Seidel Kuhn Maier Santos Graf Dietz Ziegler Bauer Klein Wolf Popescu Thiel Beck Linde Sahin Ernst Kraus Voss Heinz Moser'.split(' ');
const STAFF={
 hw:{n:'Handwerker',w:700,lv:2,i:'hammer',d:'Repariert von allein das schlechteste Bauteil'},
 hm:{n:'Hausmeister',w:600,lv:2,i:'schl',d:'Betreut 25 Wohnungen: bessere Laune, weniger Verschleiß'},
 mk:{n:'Maklerin',w:950,lv:2,i:'mega',d:'Betreut 40 Wohnungen: inseriert und sucht Mieter aus'},
 pl:{n:'Planer',w:2600,lv:3,i:'idee',d:'Sammelt Ideen für Projekte'}};
const DECK={hm:25,mk:40};
const hireCost=(S,k)=>nice({hw:1500,hm:1500,mk:3000,pl:12000}[k]*Math.pow(1.13,S.st[k]));
const PR=[
 {id:'werk',t:'Gutes Werkzeug',d:'Mithelfen bringt doppelt so viel',c:900,i:'hammer',lv:1},
 {id:'inserat',t:'Stammplatz in der Zeitung',d:'Bewerber kommen ein Viertel schneller',c:2600,i:'mega',lv:1},
 {id:'gross',t:'Großkundenkarte Baumarkt',d:'Renovieren kostet 15 % weniger',c:9000,i:'box',lv:2},
 {id:'stamm',t:'Fester Handwerksbetrieb',d:'Firmen arbeiten ein Drittel schneller',c:16000,i:'zu',lv:2},
 {id:'vers',t:'Gebäudeversicherung',d:'Zahlt bei Feuer und Sturm. Kostet 15 € je Wohnung im Monat',c:15000,i:'schild',lv:2},
 {id:'app',t:'Mieter-App',d:'Alle Mieter sind zufriedener',p:150,i:'handy',lv:3},
 {id:'solar',t:'Solardächer',d:'Hauskosten sinken um ein Viertel',p:320,c:90000,i:'sonne',lv:3},
 {id:'modul',t:'Modulbau',d:'Aufstocken und Bauen 20 % billiger',p:520,i:'kran',lv:3},
 {id:'werbung',t:'Große Werbekampagne',d:'Noch mehr Bewerber, Ruf +8',p:800,c:250000,i:'mega',lv:4},
 {id:'druck',t:'Häuser aus dem 3D-Drucker',d:'Baustellen gehen doppelt so schnell',p:1200,c:600000,i:'kran',lv:4},
 {id:'anwalt',t:'Eigene Rechtsabteilung',d:'Weniger Ärger, kein Mietstreik mehr',p:1700,i:'schild',lv:4},
 {id:'smart',t:'Schlaue Häuser',d:'Alle Mieten bringen 10 % mehr',p:3600,c:4e6,i:'handy',lv:5}];

/* ---------- Stadtplan: ein Raster, weich verbogen. So entstehen krumme Straßen und fließende Viertel ---------- */
const BP=26,W=(u,v)=>[u+13*Math.sin(v/52+.6)+4*Math.sin(u/44+v/70),v+12*Math.sin(u/50-.4)+3.5*Math.sin(v/42+1.3)],dreh=(u,v)=>{const a=W(u-1,v),b=W(u+1,v);return Math.atan2(a[1]-b[1],b[0]-a[0])};
// Neun Viertel liegen wie Inseln aneinander, dazwischen Grün, im Osten der See. R = Größe, r = ab welcher Bürostufe,
// c = was die Pläne kosten, bo = Preis für ein Grundstück, leer = Anteil unbebauter Grundstücke, w = Punkte im Viertelkampf
const VI={dorf:{n:'Altdorf',x:3.4,z:3.2,R:2.45,r:1,c:0,bo:19000,leer:.07,w:1,la:.92,d:'Hier hast du angefangen. Kleine Häuser, kleine Preise.',p:['klein','klein','klein','klein','doppel','doppel','fach','alt']},
 garten:{n:'Gartenstadt',x:3.9,z:-.9,R:2.3,r:2,c:6000,bo:32000,leer:.08,w:1,la:1,d:'Doppelhäuser im Grünen. Familien bleiben hier ewig.',p:['doppel','doppel','doppel','reihe','reihe','klein','mfh','villa']},
 neu:{n:'Neuland',x:-1.4,z:4.6,R:2.4,r:2,c:6000,bo:12000,leer:.72,w:1,la:.86,d:'Leere Wiesen, billiger Grund. Hier baust du selbst.',p:['klein','doppel','reihe','mfh']},
 alt:{n:'Altstadt',x:-.6,z:.4,R:2.6,r:3,c:30000,bo:62000,leer:.03,w:2,la:1.1,d:'Hohe Decken, alte Leitungen, viele Bewerber.',p:['alt','alt','fach','fach','giebel','giebel','hof','arkade','mfh']},
 hafen:{n:'Hafen',x:2.6,z:-4.9,R:2.35,r:3,c:35000,bo:48000,leer:.2,w:2,la:1.05,d:'Alte Speicher werden zu Lofts. Viel Platz am Kai.',p:['loft','loft','loft','giebel','mfh','block','alt']},
 park:{n:'Parkstadt',x:-5.6,z:.6,R:2.6,r:4,c:240000,bo:75000,leer:.1,w:3,la:.98,d:'Große Wohnblocks rund um den Volkspark. Viele Wohnungen auf einmal.',p:['block','block','block','mfh','mfh','terr','hoch']},
 sonne:{n:'Sonnenhang',x:-6.2,z:4.8,R:2.3,r:4,c:260000,bo:95000,leer:.12,w:3,la:1.3,d:'Architektenhäuser vor den Hügeln. Wenige Mieter, hohe Mieten.',p:['villa','villa','villa','terr','terr','doppel']},
 see:{n:'Seeufer',x:8.3,z:2.2,R:2.35,r:4,c:320000,bo:130000,leer:.16,w:3,la:1.45,d:'Seevillen mit Pool und Steg. Teurer wird es nirgends.',p:['anwesen','anwesen','villa','villa','terr']},
 city:{n:'City',x:-3.2,z:-4.2,R:2.9,r:5,c:4e6,bo:280000,leer:.06,w:5,la:1.3,d:'Türme aus Glas. Hier kaufst du ganze Hochhäuser.',p:['hoch','hoch','turm','turm','turm','turm','block']}};
const VK=Object.keys(VI),abst=(k,x,z)=>Math.hypot(x-VI[k].x,z-VI[k].z)/VI[k].R*2.4,seeIn=(x,z)=>Math.hypot((x-7.6)*.9,z+3.3)<2.9,XR=[-10,12],ZR=[-8,8];
const zelle=(x,z)=>!seeIn(x,z)&&VK.some(k=>abst(k,x,z)/2.4*(1+.06*Math.sin(3*Math.atan2(z-VI[k].z,x-VI[k].x)+k.length))<1),vierV=(x,z)=>VK.reduce((a,k)=>abst(k,x,z)<abst(a,x,z)?k:a);
const SP={'2,2':'kirche','0,0':'markt','-5,0':'park','-5,1':'park','4,-2':'see','-7,1':'stadion','-3,-4':'platz','-2,-2':'bahnhof','4,-4':'kai','-1,5':'park','-6,5':'park'};
const UNI={'5,4,1':'muehle','5,-1,3':'gruender','-1,1,3':'eck','4,-6,1':'leucht','2,-6,2':'speicher','-7,6,1':'schloss','7,1,0':'rund','-6,2,3':'gruen','-2,-5,1':'zwill','-4,-5,3':'nadel'};
const STR=['Lindenweg','Marktgasse','Gartenstraße','Schillerstraße','Mühlweg','Rosenweg','Bergstraße','Kirchgasse','Birkenallee','Bahnhofstraße','Uferweg','Goethestraße','Sonnenweg','Parkstraße','Kronenweg','Wiesengrund','Ahornweg','Turmstraße','Fliederweg','Hafenstraße','Amselweg','Ringstraße','Brunnenweg','Waldstraße','Dorfstraße','Schulgasse','Nelkenweg','Kastanienallee','Mozartstraße','Hopfenweg','Industriestraße','Börsenplatz','Sternwarte','Am Hang','Weinbergweg','Eichenweg','Bachstraße','Postgasse','Tulpenweg','Kaiserallee'];
const teile=(a,b)=>Object.fromEntries(BK.map(k=>[k,ri(a,b)]));
const zus=h=>{h.zu=h.b5?BK.reduce((a,k)=>a+h.b5[k],0)/5:0};
function mk(id,bx,bz,k){const v=vierV(bx,bz),L=VI[v],un=UNI[bx+','+bz+','+k],hx=bx+(k%2?.23:-.23),hz=bz+(k>1?.23:-.23);
 // Typen mischen sich zu den Nachbarvierteln hin
 let w=VK.map(q=>Math.exp(-(abst(q,hx,hz)**2)/2.4)),s=rnd(0,w.reduce((a,b)=>a+b)),m=v;for(let i=0;i<w.length;i++)if((s-=w[i])<=0){m=VK[i];break}
 const t=un||(chance(L.leer)?null:pick(VI[m].p)),j=un?0:v==='dorf'||v==='garten'?.7:0,u=bx*BP+(k%2?5.9:-5.9)+rnd(-j,j),q=bz*BP+(k>1?5.9:-5.9)+rnd(-j,j),P=W(u,q),nah=Math.max(0,1-abst('city',hx,hz)/2.4),g=ri(20,72);
 const h={id,b:bx+','+bz,v,r:L.r,x:+P[0].toFixed(2),z:+P[1].toFixed(2),ry:+(dreh(u,q)+(k>1?0:Math.PI)+rnd(-j,j)*.1).toFixed(3),gx:bx*2+(k%2),gz:bz*2+(k>1?1:0),t,s:t==='hoch'||t==='turm'?1+Math.round(nah*2*rnd(.5,1.2)):t==='mfh'||t==='block'||t==='alt'||t==='hof'?(chance(.35)?2:1):1,b5:t?Object.fromEntries(BK.map(k=>[k,clamp(g+ri(-24,24),6,92)])):null,la:+(L.la*rnd(.9,1.12)).toFixed(2),o:t?'p':'f',n:0,mt:[],q:0,l:62,def:null,job:null,seed:ri(1,9999),ma:[]};if(t){let q=.26+(g<45?.24:0);while(!un&&chance(q)&&h.ma.length<2){const k=pick(MK);if(!h.ma.includes(k))h.ma.push(k);q*=.4}}if(egOk(h)&&chance(EGQ[v]||.12))h.eg={k:egWahl(h),g:ri(45,80)};zus(h);return h}
function fresh(){const S={v:9,vo:{dorf:1},vt:0,wv:{dorf:1},vw:{},modus:'frei',pkt:{},auf:null,ich:'me',time:0,cash:2600,ruf:38,lv:1,h:[],off:[],nOff:20,st:{hw:0,hm:0,mk:0,pl:0},pj:{},pp:0,debt:0,zins:.006,idx:1,firm:{hai:{geld:70000},kron:{geld:90000},gen:{geld:60000}},ev:null,nEv:170,welt:null,nWelt:420,quest:0,log:[],hist:[],hT:0,minus:0,over:false,won:false,du:null,warte:null,zj:null,feed:0,m:{},start:0,vk:{},z:{ad:0,ein:0,q:0,reno:0,ex:0,firma:0,pruef:0,hand:0,schnapp:0,bot:0,zuschlag:0,post:0},fx:[],fin:.8,wi:{},wl:[],post:[],nP:1,nPost:75,sp:[],auk:null,nAuk:330,az:{}};
 let id=0,sn=0,nr=0,lv=null;for(let bz=ZR[0];bz<=ZR[1];bz++){lv=null;for(let bx=XR[0];bx<=XR[1];bx++){if(!zelle(bx,bz)||SP[bx+','+bz])continue;for(let k=0;k<4;k++){const h=mk(id++,bx,bz,k);if(h.v!==lv||nr>30){lv=h.v;sn++;nr=0}h.st=STR[sn%STR.length];h.adr=h.st+' '+(nr+=1+(k===0?1:0));h.n=h.t?Math.round(we(h)*rnd(.4,1)):0;S.h.push(h)}}}
 S.start=startHaus(S,'3,2').id;
 for(const k in FIRM)for(let i=0;i<2;i++){const f=S.h.filter(n=>n.r===1&&n.o==='p'&&n.b!=='3,2'&&woh(n)&&!T[n.t].uni).sort(()=>Math.random()-.5)[0];if(f)f.o=k}
 for(let i=0;i<3;i++)offer(S);kursStart(S);S.fr=1;say(S,'Du hast eine Bruchbude geerbt. Dein Büro ist der Küchentisch.','i',S.start);S.fx=[];return S}
// Die geerbte Bruchbude: immer gleich schlecht, damit alle gleich anfangen
function startHaus(S,b){const h=S.h.filter(h=>h.b===b)[3],[bx,bz]=b.split(',').map(Number);S.h.filter(n=>n.b===b&&n!==h).forEach((n,i)=>{n.t=['klein','doppel','klein'][i];n.eg=null;n.s=1;n.o='p';n.b5=n.b5||teile(30,60);zus(n);n.n=Math.max(1,we(n)-1);n.mt=[]});
 Object.assign(h,{t:'klein',s:1,o:'me',eg:null,rx:0,la:1,q:0,l:56,ry:+dreh(bx*BP+5.9,bz*BP+5.9).toFixed(3),seed:4242,b5:{dach:14,fass:24,fen:46,bad:22,heiz:58},mt:[{k:3,n:1,r:0,nm:'Weber',v:60}],n:1,ma:[],gp:1,mb:{}});zus(h);return h}
function say(S,t,k,h){if(S.alle){for(const p of S.alle)say(p,t,k,h);return}S.log.unshift({t,k:k||'i',h:h??null,d:S.time});if(S.log.length>40)S.log.length=40;S.feed++}
// Signale an die Stadt: was gerade sichtbar passieren soll
function fx(S,k,h,n){if(S.alle){for(const p of S.alle)fx(p,k,h,n);return}if(!S.fx)S.fx=[];S.fx.push({k,h:h.id,n});if(S.fx.length>60)S.fx.shift()}

/* ---------- Formeln ---------- */
const we=h=>h.t&&T[h.t]?T[h.t].we*h.s-(h.eg?1:0):0,mine=S=>S.h.filter(h=>h.o==='me'),woh=h=>!!(h.t&&T[h.t]),bereit=h=>woh(h)&&!(h.job&&h.job.k==='neu');
const ex=(h,k)=>h.ex&&h.ex[k]?1:0,exN=h=>h.ex?Object.keys(h.ex).length:0,set=(h,k)=>SET[k].a.every(x=>ex(h,x));
// Nur offene Viertel zählen. Im Mehrspieler sieht die Stadt selbst alles, was irgendwer geöffnet hat
const duell=S=>S.modus==='duell',zf=S=>duell(S)?.45:1,auf=(S,h)=>!!S.vo[h.v],sicht=S=>S.h.filter(h=>S.vo[h.v]),uni=h=>!!(T[h.t]&&T[h.t].uni);
// Zwischenspeicher während tick(), sonst wird es mit 300 Häusern langsam
let DC=null,NC=null;
const nach=(S,h,x)=>(NC||S.h).some(n=>n.t===x&&n.o==='me'&&!n.job&&Math.abs(n.gx-h.gx)+Math.abs(n.gz-h.gz)===1);
const units=S=>mine(S).reduce((a,h)=>a+we(h),0),bew=S=>mine(S).reduce((a,h)=>a+(woh(h)?h.n:0),0),hz=S=>mine(S).length;
const frei=h=>bereit(h)?Math.max(0,we(h)-h.n-(h.wk||0)):0;
const deck=(S,k)=>{if(duell(S)&&(k==='hm'||k==='mk'))return 1;if(DC&&DC[k]!==undefined)return DC[k];const u=units(S);return u?Math.min(1,S.st[k]*DECK[k]/u):0};
const mF=h=>1+h.q*.1; // Mietstufe −2 bis +4, je 10 %
// Miete je Wohnung bei normalen Mietern
const miete=(S,h)=>840*h.la*(.6+.4*h.b5.bad/100)*(S.pj.smart?1.1:1)*(1+ex(h,'kueche')*.1+ex(h,'aufzug')*.08+ex(h,'dach')*.04)*tm(h)*(1+(h.lux||0)*.12)*(set(h,'komf')?1.07:1)*(S.vk[h.v]?1.06:1)*(S.vw[h.v]?1.05:1)*mF(h);
const wunsch=(S,h,k)=>({balkon:()=>ex(h,'balkon'),billig:()=>h.q<=0,gruen:()=>ex(h,'balkon')||nach(S,h,'park')||nach(S,h,'kita'),warm:()=>h.b5.heiz>=55,gepflegt:()=>h.zu>=68,dach:()=>h.b5.dach>=55,schick:()=>ex(h,'dach')||h.lux,kueche:()=>ex(h,'kueche')})[BW[k].w]()?1:0;
// Laut und ruhig unter einem Dach gibt Krach. 0 = Frieden, 1 = Höchststand
const krach=h=>{let a=0,b=0;for(const m of h.mt||[]){const k=BW[m.k].k;if(k>0)a+=m.n;if(k<0)b+=m.n}return h.n?Math.min(1,Math.min(a,b)/h.n*2.2):0};
const mix=(S,h)=>{let n=0,l=0,v=0;for(const m of h.mt||[]){const B=BW[m.k];n+=m.n;l+=m.n*(B.l+(wunsch(S,h,m.k)?6:-3)+((m.v??55)-55)*.22);v+=m.n*B.v}return n?{l:l/n,v:v/n}:{l:0,v:.6}};
// Wie gern wollen Leute hier wohnen? 1 = normal
function andrang(S,h,q=h.q){return clamp(1+(S.ruf-40)/110-q*.2-Math.max(0,q-1)*.09+(h.b5.fass-55)/130+(h.b5.bad-55)/400+(S.pj.werbung?.15:0)+(nach(S,h,'park')?.35:0)+(S.welt?.k==='zuzug'?.45:0)-(S.welt?.k==='flaute'?.35:0)-(h.def?.25:0)+ex(h,'balkon')*.15+ex(h,'aufzug')*.12+(h.lux||0)*.08+(eg(h)?.a||0),.06,2.6)}
const adZeit=(S,h,q)=>15/andrang(S,h,q)/MG[h.g||'alle'].f/(S.pj.inserat?1.25:1)/(h.g==='reich'&&h.zu<68?.35:1);
function laune(S,h,q=h.q){return clamp(66-q*9-Math.max(0,60-h.b5.heiz)*.45-Math.max(0,45-h.zu)*.3-(h.def?20:0)+deck(S,'hm')*9+(S.pj.app?6:0)+(nach(S,h,'laden')?6:0)+(nach(S,h,'cafe')?4:0)+(nach(S,h,'kita')?12:0)+ex(h,'balkon')*5+ex(h,'dach')*10+(set(h,'wohl')?8:0)+mix(S,h).l-krach(h)*16-aerger(h)-(h.re?5:0)-Object.keys(h.mb||{}).length*4+(h.t==='hof'?8:0)+(eg(h)?.l||0),0,100)}
// Im Winter wird das Heizen teuer, gute Fenster und Dämmung helfen
const kosten=(S,h)=>woh(h)?we(h)*150*(1.45-.45*h.b5.fen/100)*(jz(S)===0?1.4:jz(S)===2?.85:1)*(S.pj.solar?.75:1)*(ex(h,'daemm')?.67:1)*(S.en&&S.en.t>S.time?S.en.f:1)+(S.pj.vers?we(h)*15:0):X[h.t]?X[h.t].k:0;
const zahler=h=>{let a=0;for(const m of h.mt||[])a+=m.n*BW[m.k].m*(m.r?.35:1);return a};
const ein=(S,h)=>(duell(S)?DU.f:1)*ein0(S,h),ein0=(S,h)=>h.job&&h.job.k==='neu'?0:X[h.t]?X[h.t].e:woh(h)?zahler(h)*miete(S,h)*(h.streik?.35:1)+ex(h,'garage')*h.n*90+egM(S,h)-(h.nw>S.time&&h.n?miete(S,h):0):0;
const netto=(S,h)=>ein(S,h)-kosten(S,h);
// wertO = was die Bank sieht. wert = die Wahrheit, versteckte Mängel abgezogen
const wertO=(S,h)=>nice(h.t?woh(h)?(we(h)+(h.eg?1.2:0))*54000*T[h.t].p*h.la*(h.rx==='last'&&h.rw?.94:1)*(.6+.4*h.zu/100+exN(h)*.045+(h.lux||0)*.09)*tm(h)*S.idx:X[h.t].c*.8:VI[h.v].bo*S.idx*(h.la/VI[h.v].la)),wert=(S,h)=>h.ma&&(h.ma.length||h.wk)&&woh(h)?nice(Math.max(wertO(S,h)*.4,wertO(S,h)-h.ma.reduce((a,k)=>a+maC(h,k),0)*1.15-(h.wk||0)*6500*h.la)):wertO(S,h);
const hw=S=>mine(S).reduce((a,h)=>a+wert(S,h),0);
const lohn=S=>Object.keys(STAFF).reduce((a,k)=>a+S.st[k]*STAFF[k].w,0)+(S.bu?bLohn(S):0)+(S.be?BEV[S.be.k].w*(1+S.lv*.15):0);
// Verwaltung wird mit jedem Büro teurer
const buero=S=>[0,0,120,900,9000,110000,900000][S.lv];
const cash=S=>{const r={miete:0,kosten:0,lohn:lohn(S),buero:buero(S),zins:S.debt*S.zins,rate:0};for(const h of mine(S)){if(h.kr)r.rate+=h.kr.r;r.miete+=ein(S,h);r.kosten+=kosten(S,h)}if(S.bu&&S.bu.bh)r.kosten*=.94;r.biz=bizE(S);r.sum=r.miete+r.biz-r.kosten-r.lohn-r.buero-r.zins-r.rate;return r};
const verm=S=>S.cash-S.debt-hyp(S)+hw(S)+depot(S)+bizW(S),limit=S=>-(2500+hw(S)*.06),rahmen=S=>Math.max(0,hw(S)*.55-S.debt-hyp(S));
const bauP=S=>(S.pj.modul?.8:1)*(S.welt?.k==='bau'?1.4:1);
const stockC=(S,h)=>({c:nice(T[h.t].we*42000*Math.max(.8,T[h.t].p)*tm(h)*h.la*Math.pow(1.12,h.s-1)*bauP(S)*S.idx),z:(45+h.s*14)*zf(S)});
const neuC=(S,h,t)=>X[t]?{c:X[t].c,z:(t==='hotel'?95:45)*zf(S)}:{c:nice(T[t].we*43000*(T[t].m||1)*(T[t].b||Math.max(.8,T[t].p))*h.la*bauP(S)*S.idx),z:(46+T[t].we*1.3)*zf(S)};
const rab=S=>(S.pj.gross?.85:1)*(S.welt?.k==='bau'?1.3:1);
const menge=h=>we(h)*(1-Math.min(.3,we(h)/300));
// Bauteil erneuern: w = 'ich' (billig, langsam, nur eine Baustelle), 'hw' (eigene Leute) oder 'firma'
const btC=(S,h,k,w)=>nice(Math.max(40,BT[k].c*menge(h)*h.la*Math.sqrt(tm(h))*rab(S)*(1.12-h.b5[k]/100)*(w==='firma'?(S.biz&&S.biz.hand?.88:1):.4)*(k==='fass'&&h.t==='fach'?1.6:1)));
const btZ=(S,h,k,w)=>zf(S)*btZ0(S,h,k,w),btZ0=(S,h,k,w)=>w==='firma'?(20+Math.min(36,we(h)*.8))*(S.pj.stamm?.67:1):w==='hw'?30+Math.min(90,we(h)*2):34+we(h)*5;
const alC=(S,h)=>nice(BK.reduce((a,k)=>a+(h.b5[k]<85?btC(S,h,k,'firma'):0),0)*.9),alZ=(S,h)=>zf(S)*(36+Math.min(55,we(h)*1.2))*(S.pj.stamm?.67:1);
const luxC=(S,h)=>nice(LUX.c*menge(h)*h.la*Math.sqrt(tm(h))*rab(S)*(1+(h.lux||0)*.35));
const exC=(S,h,k)=>nice(EX[k].c*menge(h)*h.la*rab(S));
const adC=h=>nice(40+we(h)*25),festC=h=>nice(160*we(h)),abC=h=>nice(2600*we(h)),prC=b=>nice(60+b.n*40),rausC=(S,h,n)=>nice(miete(S,h)*n*2.2);
const vAnt=(S,k)=>{let a=0,b=0;for(const h of S.h)if(h.v===k&&h.t){b++;if(h.o==='me')a++}return a/Math.max(1,b)};
// Anteil an allen Häusern der Stadt, auch an denen in Vierteln, die man noch nicht kennt
const stadtA=S=>{let a=0,b=0;for(const h of S.h)if(h.t){b++;if(h.o==='me')a++}return a/b};
const share=S=>{const v=sicht(S).filter(h=>h.t),r={me:0,hai:0,kron:0,gen:0,p:0};v.forEach(h=>r[h.o]=(r[h.o]||0)+1);r.all=v.length;return r};
// Ab 30 % der Stadt schaut der Stadtrat hin: ohne guten Ruf gilt der Mietendeckel
const deckel=S=>S.lv>=4&&!!S.dk;

/* ---------- Aktionen ---------- */
const ok=m=>({ok:true,m}),no=m=>({ok:false,m}),fehlt=(S,c)=>no(`Dir fehlen ${eur(c-S.cash)}.`);
function pay(S,c,t){S.cash-=c;S.m[t]=(S.m[t]||0)+c}
const ich=S=>mine(S).find(h=>h.re&&h.re.w==='ich');
function frei4(S,h){if(h.o!=='me'||!woh(h))return'';if(h.re||h.job)return'Hier wird schon gearbeitet.';return null}
function reno(S,id,k,w){const h=S.h[id],e=frei4(S,h);if(e!==null)return no(e);if(h.b5[k]>=92)return no(`${BT[k].n}: Hier gibt es nichts zu tun.`);if(w==='ich'&&ich(S))return no(`Du arbeitest gerade in ${ich(S).adr}. Du kannst nur auf einer Baustelle sein.`);const c=btC(S,h,k,w);if(S.cash<c)return fehlt(S,c);pay(S,c,'Renovieren');h.re={k,w,t:0,z:btZ(S,h,k,w)};S.z.reno++;fx(S,'start',h);return ok(w==='ich'?`Ärmel hoch! Tippe auf „Mithelfen“, dann geht es schneller.`:`${BT[k].n}: Die Arbeit in ${h.adr} beginnt.`)}
function alles(S,id){const h=S.h[id],e=frei4(S,h);if(e!==null)return no(e);if(BK.every(k=>h.b5[k]>=85))return no('Hier ist schon alles in Schuss.');const c=alC(S,h);if(S.cash<c)return fehlt(S,c);pay(S,c,'Renovieren');h.re={k:'alles',w:'firma',t:0,z:alZ(S,h)};S.z.reno++;S.z.alles=(S.z.alles||0)+1;fx(S,'start',h);return ok(`Komplettsanierung in ${h.adr} beginnt.`)}
function luxus(S,id){const h=S.h[id],e=frei4(S,h);if(e!==null)return no(e);if(S.lv<LUX.lv)return no('Luxus gibt es ab dem Kellerbüro.');if((h.lux||0)>=3)return no('Edler geht es nicht.');if(h.zu<80)return no('Bring erst alle Bauteile auf Vordermann.');const c=luxC(S,h);if(S.cash<c)return fehlt(S,c);pay(S,c,'Renovieren');h.re={k:'lux',w:'firma',t:0,z:LUX.z*zf(S)};fx(S,'start',h);return ok('Marmor, Messing, Fischgrät. Es geht los.')}
function extra(S,id,k){const h=S.h[id],x=EX[k],e=frei4(S,h);if(ex(h,k))return no('');if(e!==null)return no(e);if(S.lv<x.lv)return no(`${x.n} gibt es ab: ${ZEN[x.lv].n}.`);const c=exC(S,h,k);if(S.cash<c)return fehlt(S,c);pay(S,c,'Extras');h.re={k:'ex',x:k,w:'firma',t:0,z:(18+Math.min(24,we(h)*.6))*zf(S)};fx(S,'start',h);return ok(`${x.n}: Der Einbau läuft.`)}
function renoFertig(S,h){const{k,x,w}=h.re;h.re=null;
 if(k==='alles')for(const q of BK)h.b5[q]=Math.max(h.b5[q],96);else if(k==='lux'){h.lux=(h.lux||0)+1;for(const q of BK)h.b5[q]=100}else if(k==='wo')h.wk=Math.max(0,(h.wk||0)-1);else if(k==='ma'){h.ma=h.ma.filter(q=>q!==x);delete h.mb[x]}else if(k==='ex'){(h.ex||(h.ex={}))[x]=1;S.z.ex++}else h.b5[k]=w==='ich'?Math.max(h.b5[k],90):100;
 zus(h);h.l=Math.min(100,h.l+6);fx(S,'fertig',h);if(w!=='hw')say(S,`${h.adr}: ${k==='alles'?'Komplettsanierung fertig':k==='lux'?'Luxussanierung fertig, 12 % mehr Miete':k==='wo'?'Die ruinierte Wohnung ist wieder bewohnbar':k==='ma'?MA[x].n+' beseitigt':k==='ex'?EX[x].n+' eingebaut':BT[k].n+' wie neu'}.`,'g',h.id)}
// Mithelfen: jeder Tipp bringt die eigene Baustelle voran
function tap(S,id){const h=S.h[id];if(!h.re||h.re.w!=='ich')return no('');h.re.t+=S.pj.werk?1.5:.75;fx(S,'hau',h);return ok()}
function setQ(S,id,d){const h=S.h[id],q=clamp(h.q+d,-2,4);if(q===h.q)return no(d>0?'Mehr geht nicht.':'Weniger geht nicht.');if(q>0&&d>0&&h.fair>S.time)return no('Du hast der Genossenschaft faire Mieten versprochen.');if(q>0&&d>0&&deckel(S))return no('Der Stadtrat hat einen Mietendeckel beschlossen. Erst muss dein Ruf wieder auf 65.');if(d>0){h.l=Math.max(0,h.l-6*(h.n?1:0));S.z.q++}h.q=q;return ok()}
function allQ(S,d){let n=0;for(const h of mine(S))if(woh(h)&&setQ(S,h.id,d).ok)n++;return n?ok(d>0?'Alle Mieten erhöht. Behalte die Laune im Blick.':'Alle Mieten gesenkt.'):no(deckel(S)&&d>0?'Der Mietendeckel gilt noch.':'Mehr geht nicht.')}

/* ---------- Mieter ---------- */
function inserat(S,id,g){const h=S.h[id];if(!frei(h))return no('Hier ist keine Wohnung frei.');if(g){if(S.lv<MG[g].lv)return no('');h.g=g}if(h.ad)return ok('');const c=adC(h);if(S.cash<c)return fehlt(S,c);pay(S,c,'Werbung');h.ad=1;h.adT=.45;S.z.ad++;fx(S,'ad',h);return ok('Die Anzeige läuft. Gleich kommen die ersten Bewerber.')}
function ziel(S,id,g){const h=S.h[id];if(S.lv<MG[g].lv)return no(`${MG[g].n} erreichst du ab: ${ZEN[MG[g].lv].n}.`);h.g=g;return ok('')}
function inserAlle(S){let n=0;for(const h of mine(S))if(frei(h)&&!h.ad&&inserat(S,h.id).ok)n++;return n?ok(`${n} ${n>1?'Anzeigen laufen':'Anzeige läuft'} jetzt.`):no('Nichts zu inserieren, oder das Geld reicht nicht.')}
function bewerber(S,h){const f=frei(h),g=h.g||'alle',L=BW.map((b,i)=>i).filter(i=>BW[i].g!=='ferien'||g==='ferien'),wt=i=>g==='alle'?(BW[i].g==='reich'?(h.zu>=68?.8:.25):1):BW[i].g===g?6:.35;let s=rnd(0,L.reduce((a,i)=>a+wt(i),0)),k=L[0];for(const i of L)if((s-=wt(i))<=0){k=i;break}
 const n=we(h)>12?clamp(Math.round(f*rnd(.2,.55)),1,f):1;h.bw=h.bw||[];h.bw.push({k,n,r:chance(BW[k].r*(S.ruf>60?.6:S.ruf<30?1.5:1))?1:0,nm:pick(NAM),t:120,chk:0});const b=h.bw[h.bw.length-1];b.x=seite(S,k);b.sp=auffall(b.x);fx(S,'bewerb',h,n)}
// Zwei Wege nachzufragen: 1 Unterlagen (zahlt die Person?), 2 Anruf beim alten Vermieter (wie wohnt sie?). Beides kostet Zeit, und gute Bewerber warten nicht ewig
function pruef(S,id,i,art=1){const h=S.h[id],b=h.bw&&h.bw[i];art=+art===2?2:1;if(!b||b.chk&art)return no('');const c=art===1?prC(b):rufC(b);if(S.cash<c)return fehlt(S,c);pay(S,c,'Werbung');b.chk|=art;b.t-=22;
 if(art===1){if(b.r&&b.n>1){b.r=0;b.n--;return ok('Bei einer Partei gab es Mietschulden. Die ist raus.')}return ok(b.r?'Vorsicht: Hier gab es schon Mietschulden.':'Unterlagen sauber.')}
 if(b.x&&b.x!=='perle'){if(chance(.14)){b.ref='„Ach, ganz unauffällig.“ Dann wurde schnell aufgelegt.';return ok('Der alte Vermieter war kurz angebunden.')}if(b.n>1){const x=PM[b.x].n;b.x=0;b.n--;b.ref='Eine Partei war auffällig und ist aussortiert.';return ok(`Eine Partei fällt auf: ${x}. Du hast sie aussortiert.`)}b.wx=1;b.ref=PM[b.x].ref;return ok(`Der alte Vermieter warnt: ${PM[b.x].n}.`)}
 if(b.x){b.wx=1;b.ref=PM[b.x].ref;return ok('Der alte Vermieter schwärmt.')}b.ref='„Alles normal, nie Ärger.“';return ok('Der alte Vermieter hat nichts zu beanstanden.')}
function rein(h,b){if(b.x){h.mt.push({k:b.k,n:1,r:b.r,nm:b.nm,v:b.v||55,x:b.x,wiss:b.wx?1:0,st:0,sx:0,bd:0});h.n++;if(b.n<2)return;b={...b,n:b.n-1,x:0,nm:pick(NAM)}}const e=we(h)>12&&h.mt.find(m=>m.k===b.k&&m.r===b.r&&!m.x&&!m.kl);if(e)e.n+=b.n;else h.mt.push({k:b.k,n:b.n,r:b.r,nm:b.nm,v:b.v||55});h.n+=b.n}
function nimm(S,id,i){const h=S.h[id],b=h.bw&&h.bw[i];if(!b)return no('');b.n=Math.min(frei(h),b.n);h.bw.splice(i,1);if(!h.bw.length)h.bw=null;if(b.n<1){h.bw=null;return no('Inzwischen ist alles vermietet.')}const kr=krach(h);rein(h,b);S.z.ein++;if(BW[b.k].g==='fam')S.z.fam=(S.z.fam||0)+b.n;if(!frei(h)){h.bw=null;h.ad=0}fx(S,'ein',h,b.n);const B=BW[b.k],wer=b.n>1?`${b.n}-mal ${B.n}`:`${B.s} ${b.nm}`.replace(/(“) .*/,'$1');return ok(krach(h)>kr+.05?`${wer} zieht ein. Den Nachbarn wird das zu laut.`:`${wer} zieht ein.`)}
function absage(S,id,i){const h=S.h[id];if(h.bw){h.bw.splice(i,1);if(!h.bw.length)h.bw=null}return ok('')}
const rausM=(S,h,m)=>nice(rausC(S,h,m.n)*(schl(m)&&m.wiss?1.5:1));
function raus(S,id,i){const h=S.h[id],m=h.mt[i];if(!m)return no('');const c=rausM(S,h,m),g=schl(m)&&m.wiss;if(S.cash<c)return fehlt(S,c);pay(S,c,'Werbung');const w=geht(S,h,m,.7);if(g){rest(h,8);lau(h,6)}else{h.l=Math.max(0,h.l-(m.r?0:8));S.ruf=clamp(S.ruf-(m.r?0:1.5),0,100)}return ok(w?'Ausgezogen, aber die Wohnung ist ruiniert.':g?'Mit Geld und Umzugswagen ging es schnell. Die Nachbarn atmen auf.':m.r?'Der Räumungstrupp war da. Die Wohnung ist wieder frei.':'Ausgezogen. Die Nachbarn reden darüber.')}
function weg(S,h,m,n){if(schl(m)&&n>=m.n)wrack(S,h,m);m.n-=n;h.n-=n;if(m.n<1)h.mt.splice(h.mt.indexOf(m),1);fx(S,'aus',h,n)}
function fuellen(h,n){h.mt=[];h.n=0;while(n>0){const k=ri(0,8),x=we(h)>12?Math.min(n,ri(1,Math.ceil(we(h)/5))):1;rein(h,{k,n:x,r:chance(BW[k].r*.9)?1:0,nm:pick(NAM),v:ri(35,62)});if(chance(.075)){const m=h.mt[h.mt.length-1];if(m.n>1){m.n--;h.mt.push({k,n:1,r:0,nm:pick(NAM),v:ri(35,62)})}const p=h.mt[h.mt.length-1];p.x=pick([...BOES,'perle','perle']);if(p.x!=='perle'){p.sx=rnd(.5,3);p.st=p.sx>1.5?1:0;p.bd=p.sx*7;if(p.x==='nomade')p.r=1}}n-=x}}
// Ein Haus, das auf den Markt kommt, hat echte Mieter und oft alte, niedrige Mieten
function besetzt(h){if(!h.mt.length&&h.n){fuellen(h,Math.min(we(h),h.n));h.q=ri(-2,1);h.l=ri(38,74)}}
function fest(S,id){const h=S.h[id],c=festC(h);if(h.fe)return no('Das ging gerade erst. Warte noch etwas.');if(!h.n)return no('Ohne Mieter feiert hier keiner.');if(S.cash<c)return fehlt(S,c);pay(S,c,'Aktionen');h.fe=120;h.l=Math.min(100,h.l+16);S.ruf=Math.min(100,S.ruf+.6);fx(S,'fest',h);return ok('Das Hoffest war ein Erfolg. Die Laune steigt.')}

/* ---------- Kaufen und bauen ---------- */
// Der Verkäufer verlangt, was er will. Ob der Preis stimmt, muss man selbst herausfinden
const EXPO=['Handwerkertraum mit viel Potenzial','Charmantes Haus für Liebhaber','Solide Kapitalanlage, nur ernste Anfragen','Ruhige Lage, ideal zum Verwirklichen eigener Ideen','Ein Haus mit Geschichte','Gepflegt laut Eigentümer','Schnell sein lohnt sich','Privatverkauf wegen Umzug nach Mallorca'];
function offer(S){const v=sicht(S).filter(h=>woh(h)&&h.o==='p'&&!uni(h)&&!S.off.some(o=>o.h===h.id)&&!(S.auk&&S.auk.h===h.id));if(!v.length)return;const nah=v.filter(h=>wert(S,h)<Math.max(58000,S.cash*3.6+S.lv*12000)),h=nah.length&&chance(.75)?pick(nah):pick(v),eil=chance(.18),q=eil?rnd(.8,.95):rnd(1,1.45),p=nice(wertO(S,h)*q);besetzt(h);
 const O={h:h.id,p,p0:p,min:nice(p*(eil?rnd(.9,1):rnd(.8,.95))),gd:3,t:rnd(170,280),e:ri(0,EXPO.length-1)};
 // Manche Angebote sind besonders: billiger, aber mit Haken. Dazu kommen Fallen im Grundbuch, die man nur mit einer Rechtsprüfung findet
 h.rx=0;h.rw=0;if(S.time>240){const z=Math.random();if(z<.13){O.art='blind';for(const k of BK)h.b5[k]=Math.min(h.b5[k],ri(8,46));zus(h);O.p=O.p0=nice(wertO(S,h)*rnd(.42,.68));O.min=nice(O.p*.93)}else if(z<.25){O.art='erbe';O.p=O.p0=nice(wertO(S,h)*rnd(.68,.82));O.min=nice(O.p*.92);if(chance(.55))h.rx='erbe'}else if(z<.33){O.art='not';O.p=O.p0=nice(wertO(S,h)*rnd(.7,.84));O.min=nice(O.p*.97);O.t=rnd(55,80)}else if(chance(.2))h.rx=pick(['recht','last','amt'])}
 if(duell(S)&&S.alle)vortritt(S,O);S.off.push(O);fx(S,'angebot',h)}
const preis=(S,h)=>{const o=S.off.find(o=>o.h===h.id);return o?o.p:FIRM[h.o]?nice(wert(S,h)*(1.5+mine(S).length/80)):h.o==='f'?wert(S,h):nice(wert(S,h)*(1.35+mine(S).length/100))};
function kannKaufen(S,h){if(h.o==='me')return'Das Haus gehört dir schon.';if(S.leute&&S.leute[h.o])return`Das Haus gehört ${S.leute[h.o].n}.`;if(S.auk&&S.auk.h===h.id)return'Dieses Haus wird versteigert.';{const o=S.off.find(o=>o.h===h.id);if(o&&o.fur&&o.fur!==S.ich&&o.fuT>S.time)return`${S.leute&&S.leute[o.fur]?S.leute[o.fur].n:'Ein Mitspieler'} hat noch ${Math.ceil(o.fuT-S.time)} Sekunden Vortritt.`;}if(!auf(S,h))return`Du hast noch keine Pläne für: ${VI[h.v].n}.`;if(hz(S)>=ZEN[S.lv].max)return`Dein ${ZEN[S.lv].n} schafft nur ${ZEN[S.lv].max} Häuser. Bau dein Büro aus.`;if(h.o==='f'&&S.lv<2)return'Grundstücke kannst du ab dem Kellerbüro kaufen.';if(uni(h)&&h.o==='p')return S.lv<T[h.t].lv?`Dieses Wahrzeichen verkauft man dir erst ab: ${ZEN[T[h.t].lv].n}.`:'';if(FIRM[h.o]&&S.lv<4)return'Firmen verkaufen erst an dich, wenn du ein Bürohaus hast.';if(h.o==='p'&&!S.off.some(o=>o.h===h.id)&&S.lv<3)return'Steht nicht zum Verkauf. Ab dem Ladenbüro kannst du trotzdem ein Angebot machen.';return''}
function buy(S,id){const h=S.h[id],w=kannKaufen(S,h),rx=h.rx;if(w)return no(w);const p=preis(S,h),o=S.off.find(o=>o.h===id);if(!woh(h)){if(S.cash<p)return fehlt(S,p);pay(S,p,'Hauskauf');h.o='me';fx(S,'kauf',h);return ok('Der Bauplatz gehört dir.')}
 if(o&&o.fest===1&&o.wer!==S.ich)return no('Der Verkäufer hat schon jemand anderem zugesagt.');const r=rechne(S,h,p);if(S.cash<r.ek)return fehlt(S,r.ek);if(FIRM[h.o]){S.z.firma++;S.firm[h.o].geld+=p}S.off=S.off.filter(x=>x!==o);kauf(S,h,p,'kauf');rxKauf(S,h,rx);return ok('Schlüssel übergeben. Das Haus gehört dir!')}
function meins(h){leerB(h);h.o='me';h.g='alle';if(woh(h)&&!h.mt.length){h.q=0;h.l=60;fuellen(h,Math.min(we(h),h.n))}}
// Sofortverkauf bringt weniger als der Wert. Der Rest vom Kredit geht ab
const sellP=(S,h)=>nice(wert(S,h)*.9)-(h.kr?Math.round(h.kr.s*1.01):0);
const sellV=(S,h)=>nice(wertO(S,h)*.9)-(h.kr?Math.round(h.kr.s*1.01):0),bekannt=h=>(h.ma||[]).filter(k=>(h.mb||{})[k]);
// still = bekannte Mängel verschweigen: mehr Geld, aber der Käufer kann klagen
function sell(S,id,still){const h=S.h[id];if(h.o!=='me')return no('');if(hz(S)<2)return no('Dein letztes Haus gibst du nicht her.');if(h.job||h.re)return no('Erst muss die Baustelle fertig sein.');if(S.auk&&S.auk.h===id)return no('Das Haus wird gerade versteigert.');const vs=+still===1&&bekannt(h).length,mk0=bekannt(h),mw=vs?mk0.reduce((a,k)=>a+maC(h,k),0):0,p=vs?sellV(S,h):sellP(S,h);if(S.cash+p<0)return no('Der Erlös reicht nicht für den Kredit.');S.cash+=p;if(vs&&chance(.65))klSpaeter(S,rnd(2,5),'kauf',h,mw*1.5);leerB(h);h.o=h.t?'p':'f';if(h.t&&!woh(h)){h.t=null;h.o='f'}fx(S,'verkauf',h);say(S,`${h.adr} verkauft. Nach Abzug des Kredits: ${eur(p)}.`,'i',id);return ok(p<0?`Verkauft. Du musstest ${eur(-p)} drauflegen.`:`Verkauft, ${eur(p)} bleiben dir.`)}
// Der Handwerker fährt erst hin und braucht dann etwas Zeit
function fix(S,id){const h=S.h[id];if(!h.def||h.def.w)return no('');if(S.cash<h.def.c)return fehlt(S,h.def.c);pay(S,h.def.c,'Reparaturen');h.def.w={t:0,z:12};return ok('Der Notdienst ist unterwegs.')}
const baustellen=S=>mine(S).filter(h=>h.job).length,maxBau=S=>Math.max(1,S.lv-1);
const bauVoll=S=>baustellen(S)>=maxBau(S)?`Dein Büro schafft nur ${maxBau(S)} ${maxBau(S)>1?'Baustellen':'Baustelle'} gleichzeitig.`:'';
function stock(S,id){const h=S.h[id],m=ZEN[S.lv].st;if(h.o!=='me'||!woh(h)||uni(h))return no('');if(h.rx==='last'){h.rw=1;return no('Im Grundbuch steht eine Baulast: Dieses Haus darf nicht höher werden.')}if(h.s>=m)return no(m>=5?'Höher geht es nicht.':'Für mehr Stockwerke brauchst du ein größeres Büro.');if(h.job||h.re)return no('Hier wird schon gearbeitet.');if(bauVoll(S))return no(bauVoll(S));const c=stockC(S,h);if(S.cash<c.c)return fehlt(S,c.c);pay(S,c.c,'Bauen');h.job={k:'stock',t:0,z:c.z*(S.pj.druck?.5:1)};fx(S,'start',h);return ok('Der Kran steht. Hier kommt ein Stockwerk drauf.')}
function build(S,id,t){const h=S.h[id],B=T[t]||X[t];if(h.o!=='me'||h.t||!B||T[t]&&!T[t].neu)return no('');if(B.lv>S.lv)return no('Dafür brauchst du ein größeres Büro.');if(bauVoll(S))return no(bauVoll(S));const c=neuC(S,h,t);if(S.cash<c.c)return fehlt(S,c.c);pay(S,c.c,'Bauen');Object.assign(h,{t,s:1,n:0,eg:null,rx:0,mt:[],ma:[],mb:{},gp:1,q:0,l:70,b5:Object.fromEntries(BK.map(k=>[k,100])),job:{k:'neu',t:0,z:c.z*(S.pj.druck?.5:1)}});zus(h);fx(S,'start',h);return ok('Baustart!')}
function abriss(S,id){const h=S.h[id];if(h.o!=='me'||!h.t)return no('');if(S.lv<4)return no('Abreißen kannst du ab dem Bürohaus.');if(uni(h))return no('Ein Wahrzeichen reißt man nicht ab.');if(h.job||h.re)return no('Erst muss die Baustelle fertig sein.');const c=abC(h);if(S.cash<c)return fehlt(S,c);pay(S,c,'Bauen');if(h.n)S.ruf=Math.max(0,S.ruf-3);fx(S,'abriss',h);if(h.kr){S.debt+=h.kr.s;h.kr=null}Object.assign(h,{t:null,s:1,n:0,eg:null,rx:0,mt:[],ma:[],mb:{},ex:{},g:'alle',lux:0,bw:null,ad:0,def:null,streik:0,b5:null,zu:0});return ok('Platz da! Hier kannst du neu bauen.')}

/* ---------- Kaufen: prüfen, rechnen, verhandeln, finanzieren ---------- */
const NEB=.08; // Notar, Steuer, Makler. Ist beim Weiterverkauf weg
// Was weiß der Spieler über ein Haus? b = besichtigt, g = Gutachten, m = Mietunterlagen
const weiss=(S,h)=>h.o==='me'?{b:1,m:1,g:h.gp,r:1}:S.wi[h.id]||{};
const PF={b:{n:'Besichtigung',z:5,d:'Bäder, Heizung und Stimmung im Haus'},m:{n:'Mietunterlagen',z:5,d:'Wer wohnt hier und wer zahlt nicht?'},g:{n:'Gutachten',z:14,d:'Versteckte Mängel und ein genauer Wert'},r:{n:'Rechtsprüfung',z:8,d:'Grundbuch, Erben, Wohnrechte, Genehmigungen'}};
const pfC=(S,h,k)=>k==='b'?60:k==='m'?90:k==='r'?nice(Math.max(120,wertO(S,h)*.004)):nice(Math.max(250,wertO(S,h)*.011));
function pruefe(S,id,k){const h=S.h[id];if(!PF[k]||!woh(h))return no('');if(k!=='r'&&(S.off.find(o=>o.h===h.id)||{}).art==='blind')return no('Der Verkäufer lässt niemanden rein. Nur das Grundbuch kannst du prüfen.');if(weiss(S,h)[k]||S.wl.some(w=>w.h===id&&w.k===k))return no('');const c=pfC(S,h,k);if(S.cash<c)return fehlt(S,c);pay(S,c,'Prüfungen');S.wl.push({h:id,k,t:0,z:PF[k].z});S.z.pruef++;fx(S,'lupe',h);return ok(k==='g'?'Der Gutachter ist unterwegs.':k==='b'?'Du klingelst und gehst rein.':'Du blätterst durch die Ordner.')}
function pruefTick(S,dt){for(const w of S.wl)w.t+=dt;for(const w of S.wl.filter(w=>w.t>=w.z)){S.wl=S.wl.filter(x=>x!==w);const h=S.h[w.h],i=S.wi[h.id]||(S.wi[h.id]={}),o=S.off.find(o=>o.h===h.id&&o.fest!==1),druck=q=>{if(!o)return'';o.min=nice(o.min*q);if(o.fest===2)o.fest=0;o.gd=Math.max(o.gd,2);return' Das drückt den Preis: Jetzt kannst du härter verhandeln.'};i[w.k]=1;
 if(w.k==='r'){if(h.rx)h.rw=1;say(S,h.rx?`Grundbuch ${h.adr}: ${RX[h.rx].n}.${druck(.86)}`:`Grundbuch ${h.adr}: alles sauber.`,h.rx?'w':'g',h.id);continue}
 if(w.k==='g'){if(h.o==='me'){h.gp=1;h.mb=h.mb||{};for(const k of h.ma)h.mb[k]=h.mb[k]||1}say(S,h.ma.length?`Gutachten ${h.adr}: ${h.ma.map(k=>MA[k].n).join(' und ')}.${h.o==='me'?'':druck(clamp(1-h.ma.reduce((a,k)=>a+maC(h,k),0)/Math.max(1,o?o.min:1)*.8,.6,.96))}`:`Gutachten ${h.adr}: keine versteckten Mängel.`,h.ma.length?'w':'g',h.id)}
 else if(w.k==='m'){const r=h.mt.filter(m=>m.r).reduce((a,m)=>a+m.n,0);say(S,r?`${h.adr}: ${r} ${r>1?'Parteien zahlen':'Partei zahlt'} nur ab und zu.`:`${h.adr}: Alle zahlen pünktlich.`,r?'w':'g',h.id)}
 else say(S,`${h.adr} besichtigt.`,'g',h.id)}}
/* Obergrenze: Bis zu diesem Preis lohnt sich der Kauf. Wert nach der Sanierung minus Reparaturen minus Nebenkosten.
   Solange nicht alles geprüft ist, kommt nur eine Spanne heraus. */
function grenze(S,h){const w=weiss(S,h),f=w.g?.02:w.b?.06:.11,x=((h.seed%97)/97-.5)*f,gut={...h,zu:97},v=wertO(S,gut)*(1+x);let a=0,b=0;
 for(const k of BK){const c=z=>z<85?btC(S,{...h,b5:{...h.b5,[k]:z}},k,'firma'):0;if(w.b||k==='dach'||k==='fass'||k==='fen'){a+=c(h.b5[k]);b+=c(h.b5[k])}else{a+=c(82);b+=c(12)}}
 if(w.g){const m=h.ma.reduce((q,k)=>q+maC(h,k),0);a+=m;b+=m}else b+=5200*menge(h)*h.la;if(w.r&&h.rx){const c=rxC(S,h);a+=c;b+=c}
 return{lo:nice(Math.max(1,(v*(1-f)-b)/(1+NEB))),hi:nice(Math.max(1,(v*(1+f)-a)/(1+NEB))),rep:[a,b],wert:v}}
const rateF=S=>S.zins+.008,raten=S=>mine(S).reduce((a,h)=>a+(h.kr?h.kr.r:0),0),hyp=S=>mine(S).reduce((a,h)=>a+(h.kr?h.kr.s:0),0);
const voll=(S,h)=>({...h,mt:[{k:0,n:we(h),r:0}],n:we(h),def:null,streik:0});
// So viel leiht die Bank für dieses Haus: höchstens 80 % vom Wert, den sie selbst sieht, und nur, wenn du die Raten tragen kannst
function leihe(S,h,p,f=S.fin){if(!woh(h)||S.ruf<15)return 0;const N=mine(S).reduce((a,x)=>a+(bereit(x)?netto(S,x):0),0)-lohn(S)-buero(S),cap=Math.max(0,((N+netto(S,voll(S,h)))*.85-raten(S)-S.debt*S.zins)/rateF(S));return Math.max(0,Math.floor(Math.min(p*f,.8*wertO(S,h),cap)/100)*100)}
// Alles, was man vor dem Kauf wissen will, auf einen Blick
function rechne(S,h,p){const l=leihe(S,h,p),neb=nice(p*NEB),r=l*rateF(S),g=grenze(S,h),w=weiss(S,h),jetzt=w.m?netto(S,h):netto(S,{...h,...voll(S,h),q:-1})*.85,gut=netto(S,{...voll(S,h),q:0,b5:Object.fromEntries(BK.map(k=>[k,96]))});return{p,l,neb,ek:p+neb-l,rate:r,jetzt,gut,frei:jetzt-r,freiGut:gut-r,g,jahre:gut>0?(p+neb+(g.rep[0]+g.rep[1])/2)/gut/12:99,urteil:p<=g.lo?2:p<=g.hi?(p<=(g.lo+g.hi)/2?1:0):-1,luft:[g.lo-p,g.hi-p].map(x=>x*(1+NEB))}}
function fin(S,f){f=+f;if(![0,.5,.8].includes(f))return no('');S.fin=f;return ok('')}
// Übergabe: P zahlt, das Haus wechselt den Besitzer. Gilt für Kauf und Zuschlag
function kauf(P,h,p,wie){const l=leihe(P,h,p),neb=nice(p*NEB);pay(P,p+neb-l,'Hauskauf');const w=P.wi[h.id]||{};P.z.kauf=(P.z.kauf||0)+1;P.kb={h:h.id,p,neb,l,w:wertO(P,h),g:grenze(P,h),wie,gut:w.g?1:0};
 meins(h);h.gp=w.g||0;h.mb={};if(w.g)for(const k of h.ma)h.mb[k]=1;h.kp=p;h.kd=Math.round(P.time);if(l>0)h.kr={s:l,z:P.zins,r:l*rateF(P)};if(p<P.kb.g.lo)P.z.schnapp++;fx(P,'kauf',h);say(P,`${h.adr} gehört jetzt dir.`,'i',h.id)}
// Verhandeln: Der Verkäufer hat eine geheime Untergrenze und nur begrenzt Geduld
const HS=['„Unter dem Preis geht gar nichts.“','„Da lache ich ja. Aber gut, ein bisschen was geht.“','„Meine Frau sagt nein. Ich sage: treffen wir uns in der Mitte.“','„Sie sind nicht der Einzige, der anruft.“','„Hm. Das Haus hat doch so viel Charme.“'];
function handeln(S,id,p){const o=S.off.find(o=>o.h===id);p=+p;if(!o||o.fest||!(p>0)||p>=o.p)return no('');const h=S.h[id];
 if(p>=o.min){o.p=nice(p);o.fest=1;o.wer=S.ich;S.z.hand++;return ok(`„Einverstanden, ${eur(o.p)}. Aber jetzt schnell.“`)}
 o.gd--;if(p<o.min*.8)o.gd--;if(o.gd<=0){o.fest=2;return no('„Mir reicht es. Der Preis steht, nehmen Sie es oder lassen Sie es.“')}
 o.p=nice(o.p-(o.p-o.min)*rnd(.2,.45));return no(`${pick(HS)} Neuer Preis: ${eur(o.p)}.`)}
function tilg(S,id){const h=S.h[id];if(h.o!=='me'||!h.kr)return no('');const c=nice(h.kr.s*1.01);if(S.cash<c)return fehlt(S,c);pay(S,c,'Tilgung');h.kr=null;return ok(`${h.adr} ist abbezahlt. Ab jetzt bleibt mehr übrig.`)}
function mangel(S,id,k){const h=S.h[id],e=frei4(S,h);if(e!==null)return no(e);if(!h.ma.includes(k)||!(h.mb||{})[k])return no('');const c=maC(h,k);if(S.cash<c)return fehlt(S,c);pay(S,c,'Mängel');h.re={k:'ma',x:k,w:'firma',t:0,z:(24+Math.min(30,we(h)))*zf(S)};fx(S,'start',h);return ok(`${MA[k].n}: Die Fachfirma fängt an.`)}

/* ---------- Versteigerung ---------- */
/* S.auk: ph = 'vor' (Zeit zum Prüfen) oder 'live', p = Gebot, von = wer es hält, lim = geheime Grenzen der Rivalen.
   Immo-Hai lässt sich hochtreiben, Kronberg rechnet genau und steigt knapp unter dem wahren Wert aus, die Genossenschaft mag bewohnte Häuser. */
const CHAR={hai:{n:'Rico Hai',f:'Immo-Hai',d:'Will immer gewinnen. Lässt sich zu teuren Geboten reizen.',b:['„Ist doch Kleingeld.“','„Ich will das Ding.“','„Geh nach Hause, Kleiner.“','„Und noch einen drauf.“'],a:'Rico Hai wirft seine Karte auf den Tisch.'},kron:{n:'Frau Dr. Kronberg',f:'Kronberg Invest',d:'Prüft alles und rechnet genau. Steigt knapp unter dem wahren Wert aus.',b:['„Das trägt sich noch.“','„Laut Tabelle: ja.“','„Ein Schritt, mehr nicht.“'],a:'Frau Dr. Kronberg klappt ihre Mappe zu.'},gen:{n:'Herr Gemein',f:'Genossenschaft',d:'Denkt an die Mieter. Mag bewohnte Häuser und bietet selten hoch.',b:['„Für unsere Mitglieder.“','„Da wohnen ja Menschen drin.“','„Wir hätten auch Interesse.“'],a:'Herr Gemein schüttelt den Kopf und geht Kuchen essen.'}};
const VOR=75,UHR=13;
function auktion(S,h,vk){S=S.rund||S;if(S.auk)return false;if(!h){const v=sicht(S).filter(h=>woh(h)&&h.o==='p'&&!uni(h)&&!S.off.some(o=>o.h===h.id)&&wert(S,h)<Math.max(60000,S.cash*4+S.lv*15000));if(!v.length)return false;h=pick(v);besetzt(h)}
 const p=nice(wertO(S,h)*rnd(.45,.6));S.auk={h:h.id,vk:vk||null,ph:'vor',t:duell(S)?45:VOR,p,start:p,s:nice(Math.max(100,p*.06)),von:null,uhr:UHR,lim:{},nx:{},aus:{},log:[],n:0};S.off=S.off.filter(o=>o.h!==h.id);fx(S,'hammer',h);say(S,`${vk?'Versteigerung':'Zwangsversteigerung'}: ${h.adr}. Du hast ${duell(S)?'45 Sekunden':'gut zwei Monate'} Zeit, das Haus zu prüfen.`,'n',h.id);return true}
function grenzen(S,A,h){const v=wert(S,h);for(const k in FIRM){const f=S.firm[k];if(f.weg||A.vk===k||chance(.12))continue;const q=k==='hai'?S.ka>S.time?rnd(.55,.75):rnd(.97,1.25):k==='kron'?rnd(.94,1):rnd(.8,1.02)+(h.n/we(h)>.7?.07:0);A.lim[k]=Math.min(v*q,f.geld);A.nx[k]=rnd(1.5,5)}}
function biete(S,A,wer,p,t){A.p=p;A.von=wer;A.uhr=UHR;A.n++;A.log.unshift([wer,p,t||'']);if(A.log.length>12)A.log.length=12;for(const k in A.lim)A.nx[k]=rnd(1.6,6.5);fx(S.rund||S,'gebot',S.h[A.h],wer)}
function kannBieten(S){const A=S.auk;if(!A)return'';const h=S.h[A.h];if(A.vk===S.ich)return'Das ist dein eigenes Haus.';if(!auf(S,h))return`Du brauchst erst die Pläne für: ${VI[h.v].n}.`;if(hz(S)>=ZEN[S.lv].max)return`Dein ${ZEN[S.lv].n} schafft nur ${ZEN[S.lv].max} Häuser.`;return''}
const minGebot=A=>A.von?A.p+A.s:A.p;
function bieten(S,p){const A=S.auk;p=Math.round(+p);if(!A||A.ph!=='live')return no('Gerade läuft keine Versteigerung.');const e=kannBieten(S);if(e)return no(e);if(A.von===S.ich)return no('Du führst schon.');if(!(p>=minGebot(A)))return no('Da war jemand schneller. Biete höher.');const r=rechne(S,S.h[A.h],p);if(r.ek>S.cash)return no(`Dafür fehlt Geld: ${eur(r.ek)} brauchst du sofort.`);
 // Der Hai verliert leicht die Nerven, wenn ihn jemand überbietet
 if(A.von==='hai'&&A.lim.hai&&chance(.6))A.lim.hai=Math.min(S.firm.hai.geld,A.lim.hai*rnd(1.02,1.07),wert(S,S.h[A.h])*1.5);
 // Ein großer Sprung schüchtert ein, nur Kronberg lässt sich davon nicht beeindrucken
 if(p>=minGebot(A)+A.s*1.9)for(const[k,c]of[['gen',.45],['hai',.18]])if(A.lim[k]&&chance(c))A.lim[k]=Math.min(A.lim[k],p);
 biete(S,A,S.ich,p);S.z.bot++;return ok('')}
function auktionTick(S,dt){const A=S.auk;if(!A)return;const h=S.h[A.h];if(A.ph==='vor'){if((A.t-=dt)<=0){A.ph='live';A.uhr=UHR+5;grenzen(S,A,h);A.log.unshift(['','',`Los geht es bei ${eur(A.p)}.`]);say(S,`Die Versteigerung von ${h.adr} beginnt.`,'n',h.id)}return}
 if(A.ph==='ende'){if((A.t-=dt)<=0)S.auk=null;return}
 A.uhr-=dt;for(const k in A.lim){if(A.aus[k]||A.von===k)continue;const g=minGebot(A);if((A.nx[k]-=dt)>0)continue;if(g>A.lim[k]){A.aus[k]=A.p;A.log.unshift([k,'',CHAR[k].a]);continue}
  // Hai macht gern große Sprünge, die anderen kleine
  const q=k==='hai'&&chance(.35)?Math.min(A.lim[k],g+A.s*ri(1,3)):g;biete(S,A,k,Math.round(q),chance(.55)?pick(CHAR[k].b):'');break}
 if(A.uhr<=0){A.ph='ende';A.t=7;const p=A.p,w=wert(S,h),zahl=P=>{if(!P)return;const n=nice(p*.95)-(h.kr?h.kr.s:0);P.cash+=n;say(P,`${h.adr} für ${eur(p)} versteigert. Nach Gebühr und Kredit: ${eur(n)}.`,n>0?'g':'w',h.id);fx(P,'verkauf',h)},L=S.alle||[S],finde=i=>L.find(q=>q.ich===i);
  if(!A.von){A.log.unshift(['','','Kein Gebot. Das Haus bleibt, wo es ist.']);return}
  const P=finde(A.von);A.log.unshift([A.von,p,'Zum Dritten! Verkauft.']);
  if(P){const F=P.fuer||(f=>f());let gut=true;F(()=>{const r=rechne(P,h,p);if(P.cash<r.ek){gut=false;const s=nice(p*.05);pay(P,s,'Strafen');say(P,`Du kannst dein Gebot nicht bezahlen. Strafe: ${eur(s)}.`,'w',h.id)}});if(gut){zahl(finde(A.vk));h.kr=null;F(()=>{kauf(P,h,p,'auk');P.z.zuschlag++});if(S.alle)for(const q of L)if(q!==P)say(q,`${P.name} ersteigert ${h.adr} für ${eur(p)}.`,'h',h.id)}}
  else{zahl(finde(A.vk));leerB(h);S.firm[A.von].geld-=p;h.o=A.von;fx(S,'firma',h);say(S,p>w*1.12?`${FIRM[A.von].n} zahlt ${eur(p)} für ${h.adr}. Das war zu viel.`:`${FIRM[A.von].n} ersteigert ${h.adr} für ${eur(p)}.`,'h',h.id)}}}
// Beim Besitzwechsel alles Persönliche entfernen
function leerB(h){h.kr=null;h.kp=0;h.gp=0;h.mb={};h.bw=null;h.ad=0;h.re=null;h.def=null;h.streik=0;h.wk=0;h.dl=null;h.nw=0;h.rw=0;h.kd=0;if(h.eg&&!h.eg.k)h.eg=null}
function versteigern(S,id){const h=S.h[id];if(h.o!=='me'||!woh(h))return no('');if(hz(S)<2)return no('Dein letztes Haus gibst du nicht her.');if(h.job||h.re)return no('Erst muss die Baustelle fertig sein.');if(S.auk)return no('Gerade läuft schon eine Versteigerung. Warte, bis sie vorbei ist.');auktion(S,h,S.ich);return ok('Der Hammer ist bestellt. In gut zwei Monaten geht es los.')}
// Rivalen haben ein eigenes Konto. Wer zu teuer kauft, muss später verkaufen
function firmenMonat(S){for(const k in FIRM){const f=S.firm[k];if(f.weg)continue;const H=S.h.filter(h=>h.o===k),v=H.reduce((a,h)=>a+wert(S,h),0);f.geld+=2500+v*(k==='hai'?.012:k==='kron'?.016:.011);if(f.geld<v*.02&&H.length>2&&chance(.4)&&!S.auk){const h=pick(H);besetzt(h);auktion(S,h,k);say(S,`${FIRM[k].n} braucht Geld und muss verkaufen.`,'g',h.id)}}}
const firmV=(S,k)=>S.firm[k].weg?0:S.firm[k].geld+S.h.reduce((a,h)=>a+(h.o===k?wert(S,h):0),0);

/* ---------- Post: Mieter und Rivalen schreiben, du antwortest ---------- */
/* Jeder Mieter merkt sich, wie du mit ihm umgehst: m.v = Vertrauen (0–100). Es wirkt auf Laune und Auszug.
   Thema: w = Bedingung (Gewicht), t = Nachricht, o = Antworten {t Text, d Hinweis, c Kosten, f Wirkung → Reaktion}.
   Eine Reaktion kann {t,n} sein, dann geht das Gespräch beim Thema n weiter. Versprechen prüft SPAET nach einigen Monaten. */
const vt=(m,x)=>{m.v=clamp((m.v??55)+x,0,100)},lau=(h,x)=>{h.l=clamp(h.l+x,0,100)},rf=(S,x)=>{S.ruf=clamp(S.ruf+x,0,100)};
const spaet=(S,mon,id,h,m,x)=>S.sp.push({t:mon*MON,id,h:h.id,nm:m&&m.nm,k:m&&m.k,x});
const jz=S=>Math.floor((mNr(S)%12+1)%12/3); // 0 Winter, 1 Frühling, 2 Sommer, 3 Herbst
const klG=(S,h)=>nice(60+miete(S,h)*.18);
const TH={
 kalt:{w:(S,h)=>h.b5.heiz<56?(jz(S)?2:8):0,t:()=>'Bei uns ist es eiskalt. Die Heizung gluckert nur noch. Können Sie was machen?',o:[
  {t:'Ich schicke sofort jemanden.',d:'Heizung wird besser',c:(S,h)=>nice(btC(S,h,'heiz','firma')*.35),f:(S,h,m)=>{hurt(h,'heiz',-22);vt(m,16);lau(h,6);return'Es wird warm! Danke, das ging ja schnell.'}},
  {t:'Ich kümmere mich, versprochen.',d:'Du hast zwei Monate Zeit',f:(S,h,m)=>{spaet(S,2,'heiz',h,m);return'Gut, ich verlasse mich auf Sie.'}},
  {t:'Ich bringe einen Heizlüfter vorbei.',d:'Hilft nur kurz',c:()=>70,f:(S,h,m)=>{vt(m,3);spaet(S,2.5,'luefter',h,m);return'Besser als nichts. Bis die Sicherung fliegt.'}},
  {t:'Zieh doch einen Pulli an.',d:'Kommt nicht gut an',f:(S,h,m)=>{vt(m,-22);lau(h,-8);rf(S,-1);return'Das lese ich heute Abend allen Nachbarn vor.'}}]},
 bad:{w:(S,h)=>h.b5.bad<58?4:0,t:()=>'Unser Bad ist wirklich am Ende. Mit einem neuen würde ich auch gern länger bleiben.',o:[
  {t:'Du bekommst ein neues Bad, versprochen.',d:'Du hast vier Monate Zeit',f:(S,h,m)=>{spaet(S,4,'bad',h,m);vt(m,5);return'Das wäre großartig. Ich sage es schon mal den Nachbarn.'}},
  {t:'Ich lasse Fugen und Armaturen machen.',d:'Kleine Lösung',c:(S,h)=>klG(S,h),f:(S,h,m)=>{hurt(h,'bad',-12);vt(m,8);return'Sieht schon viel besser aus.'}},
  {t:'Dafür ist gerade kein Geld da.',d:'Ehrlich, aber enttäuschend',f:(S,h,m)=>{vt(m,-5);return'Schade. Aber danke für die ehrliche Antwort.'}}]},
 schimmel:{w:(S,h)=>h.b5.bad<42||h.b5.fen<35||h.ma.includes('keller')?4:0,t:()=>'In der Ecke hinter dem Schrank ist es schwarz. Ich glaube, das ist Schimmel.',o:[
  {t:'Die Fachfirma kommt morgen.',d:'Teuer, aber richtig',c:(S,h)=>klG(S,h)*2,f:(S,h,m)=>{hurt(h,'bad',-10);hurt(h,'fen',-10);vt(m,16);return'Danke. Meine Kleine hustet schon nicht mehr.'}},
  {t:'Kannst du öfter lüften?',d:'Kann stimmen, kann schiefgehen',f:(S,h,m)=>{if(chance(.35)){vt(m,-2);return'Na gut, ich probiere es. Vielleicht hilft es ja.'}vt(m,-14);spaet(S,1.5,'anwalt',h,m);return'Ich lüfte dreimal am Tag! Ich frage mal beim Mieterverein nach.'}},
  {t:'Ich senke dir solange die Miete.',d:'Kostet einmalig',c:(S,h)=>nice(miete(S,h)*.5),f:(S,h,m)=>{vt(m,7);return'Das ist fair. Aber vergessen Sie den Schimmel nicht.'}}]},
 geld:{w:(S,h,m)=>m.r||S.time<150?0:2.5,t:()=>'Mir ist das unangenehm. Ich habe meine Arbeit verloren und kann die Miete diesen Monat nicht zahlen.',o:[
  {t:'Zahl, wenn du wieder Arbeit hast.',d:'Drei Monate wenig Miete, viel Vertrauen',f:(S,h,m)=>{m.r=1;m.stu=1;vt(m,24);spaet(S,3,'arbeit',h,m,.85);return'Das vergesse ich Ihnen nie. Wirklich.'}},
  {t:'Wir machen Raten daraus.',d:'Zwei Monate wenig Miete',f:(S,h,m)=>{m.r=1;m.stu=1;vt(m,10);spaet(S,2,'arbeit',h,m,.7);return'Raten bekomme ich hin. Danke.'}},
  {t:'Ich helfe dir beim Wohngeldantrag.',d:'Kostet einen Nachmittag, klappt meistens',c:()=>40,f:(S,h,m)=>{if(chance(.7)){vt(m,18);return'Genehmigt! Das Amt überweist direkt an Sie.'}m.r=1;m.stu=1;vt(m,8);spaet(S,2,'arbeit',h,m,.7);return'Abgelehnt, es fehlt Formular 7b. Ich suche weiter Arbeit.'}},
  {t:'Miete ist Miete. Sonst folgt die Kündigung.',d:'Hart',f:(S,h,m)=>{vt(m,-26);rf(S,-1);if(chance(.45)){return'Ich leihe mir das Geld bei meiner Schwester.'}m.r=1;return'Dann kündigen Sie halt. Ich habe es einfach nicht.'}}]},
 laut:{w:(S,h)=>h.mt.some(m=>BW[m.k].k>0)&&h.mt.length>1?3+krach(h)*8:0,v:m=>BW[m.k].k<=0,t:(h)=>{const l=h.mt.find(m=>BW[m.k].k>0);return`${l?l.nm:'Jemand'} hat gestern wieder bis drei Uhr Musik gemacht. Ich kann nicht mehr.`},o:[
  {t:'Ich rede mit den Nachbarn.',d:'Klappt oft',f:(S,h,m)=>{const l=h.mt.find(m=>BW[m.k].k>0);if(chance(.62)){vt(m,12);lau(h,5);return'Heute war es zum ersten Mal still. Danke!'}if(l)vt(l,-6);vt(m,-3);return'Es ist jetzt lauter. Mit Absicht, glaube ich.'}},
  {t:'Ich verteile Ohrstöpsel und Kuchen.',d:'Kleine Geste',c:()=>35,f:(S,h,m)=>{vt(m,6);lau(h,3);return'Der Kuchen war gut. Die Ohrstöpsel auch.'}},
  {t:'Ich schicke eine Abmahnung.',d:'Ruhe für den einen, Ärger mit dem anderen',f:(S,h,m)=>{const l=h.mt.find(m=>BW[m.k].k>0);if(l){vt(l,-24)}vt(m,10);return'Jetzt ist Ruhe. Im Treppenhaus grüßt allerdings keiner mehr.'}},
  {t:'Das müsst ihr unter euch klären.',d:'Bequem',f:(S,h,m)=>{vt(m,-12);lau(h,-5);return'Dann kläre ich das. Mit der Posaune.'}}]},
 miethoch:{w:(S,h)=>h.q>=1?2+h.q*2:0,t:(h)=>`Ich habe mal verglichen: Wir zahlen ${h.q*10} % mehr als üblich. Können wir darüber reden?`,o:[
  {t:'Du hast recht, ich gehe eine Stufe runter.',d:'Weniger Miete, bessere Laune',f:(S,h,m)=>{h.q=Math.max(-2,h.q-1);vt(m,16);lau(h,8);return'Damit hatte ich nicht gerechnet. Respekt.'}},
  {t:'Dafür renoviere ich bald, versprochen.',d:'Du hast drei Monate Zeit',f:(S,h,m)=>{spaet(S,3,'reno',h,m,h.zu);return'Da bin ich gespannt.'}},
  {t:'Der Markt gibt es her.',d:'Stimmt, macht aber keine Freunde',f:(S,h,m)=>{vt(m,-14);lau(h,-4);return'Dann schaue ich mir den Markt auch mal an.'}}]},
 keller:{w:(S,h)=>h.ma.some(k=>!(h.mb||{})[k])?3.5:0,t:h=>{const k=h.ma.find(k=>!(h.mb||{})[k]);return{keller:'Im Keller steht seit Wochen Wasser. Wussten Sie das?',elek:'Wenn ich den Föhn anmache, geht bei den Nachbarn das Licht aus.',schwamm:'Am Dachbalken wächst etwas. Es sieht aus wie ein Pfannkuchen.',rohr:'Das Wasser aus der Leitung ist braun. Und nein, es ist kein Tee.',asbest:'Unter dem alten Teppich ist so ein komischer grauer Belag.',riss:'Der Riss in der Wand ist breiter geworden. Ich kann jetzt den Nachbarn winken.'}[k]||'Irgendwas stimmt im Haus nicht.'},o:[
  {t:'Gut, dass du das sagst. Ich lasse es ansehen.',d:'Der Mangel wird sichtbar',f:(S,h,m)=>{const k=h.ma.find(k=>!(h.mb||{})[k]);if(k){h.mb=h.mb||{};h.mb[k]=1;say(S,`${h.adr}: ${MA[k].n} entdeckt.`,'w',h.id)}vt(m,9);return'Danke, dass Sie es ernst nehmen.'}},
  {t:'Das ist bestimmt nichts.',d:'Hoffen kostet erst mal nichts',f:(S,h,m)=>{vt(m,-9);return'Wenn Sie meinen. Ich habe es Ihnen gesagt.'}}]},
 selbst:{w:(S,h)=>Math.min(...BK.map(k=>h.b5[k]))<60?1.6:0,v:m=>[0,6,10].includes(m.k),t:h=>`Ich bin handwerklich ganz geschickt. Wenn Sie das Material zahlen, mache ich ${{dach:'das Dach',fass:'die Fassade',fen:'die Fenster',bad:'das Bad',heiz:'die Heizung'}[BK.reduce((a,b)=>h.b5[b]<h.b5[a]?b:a)]} am Wochenende.`,o:[
  {t:'Abgemacht, ich zahle das Material.',d:'Billig, klappt meistens',c:(S,h)=>nice(btC(S,h,BK.reduce((a,b)=>h.b5[b]<h.b5[a]?b:a),'ich')*.8),f:(S,h,m)=>{const k=BK.reduce((a,b)=>h.b5[b]<h.b5[a]?b:a),g=m.k===6||chance(.72);hurt(h,k,g?-30:8);vt(m,g?14:4);return g?'Fertig! Ich bin selbst überrascht, wie gut das aussieht.':'Es ist jetzt … anders. Ich habe noch drei Schrauben übrig.'}},
  {t:'Danke, aber das macht besser eine Firma.',d:'Kein Risiko',f:(S,h,m)=>{vt(m,-2);return'Verstehe. Ich hätte aber eigenes Werkzeug gehabt.'}}]},
 nach:{w:(S,h,m)=>S.time>200&&m.n===1?1.4:0,t:()=>'Ich ziehe zu meiner Freundin nach Kiel. Mein Bruder würde die Wohnung aber sofort nehmen.',o:[
  {t:'Dein Bruder kann einziehen.',d:'Kein Leerstand, du kennst ihn aber nicht',f:(S,h,m)=>{m.v=62;m.r=chance(.16)?1:0;const n=pick(NAM);const r=`Super, er freut sich! Er heißt übrigens ${n}. Lange Geschichte.`;m.nm=n;return r}},
  {t:'Schick mir erst seine Unterlagen.',d:'Kostet etwas, dafür sicher',c:()=>90,f:(S,h,m)=>{m.v=58;m.r=0;const n=pick(NAM);m.nm=n;return`Alles sauber. ${n} zieht am Ersten ein.`}},
  {t:'Ich suche selbst jemanden.',d:'Die Wohnung wird frei',f:(S,h,m)=>{weg(S,h,m,1);return'In Ordnung. Der Schlüssel liegt im Briefkasten.'}}]},
 baby:{w:(S,h,m)=>[0,2,10].includes(m.k)?1.3:0,t:()=>'Wir wollten es Ihnen persönlich sagen: Wir bekommen ein Kind! Es könnte nachts etwas lauter werden.',o:[
  {t:'Glückwunsch! Ich schicke ein Geschenk.',d:'Kleine Geste, große Wirkung',c:()=>60,f:(S,h,m)=>{vt(m,22);lau(h,4);rf(S,.5);return'Ein Strampler mit Hausschlüssel drauf. Wir haben geweint.'}},
  {t:'Glückwunsch! Das Treppenhaus wird Kinderwagen-Parkplatz.',d:'Nett und gratis',f:(S,h,m)=>{vt(m,10);return'Sie sind der beste Vermieter der Straße.'}},
  {t:'Bitte an die Nachtruhe denken.',d:'Autsch',f:(S,h,m)=>{vt(m,-20);rf(S,-1);return'Wir geben es ans Baby weiter.'}}]},
 unter:{w:(S,h,m)=>[1,5,7].includes(m.k)?1.8:0,t:()=>'Ich bin drei Monate in Lissabon. Kann ich solange untervermieten?',o:[
  {t:'Ja, wenn du mir sagst, an wen.',d:'Entspannt',f:(S,h,m)=>{vt(m,12);return'An meine Cousine. Sie putzt sogar.'}},
  {t:'Ja, gegen einen Aufschlag.',d:'Etwas Geld, etwas Murren',f:(S,h,m)=>{S.cash+=nice(miete(S,h)*.3);vt(m,-3);return'Na gut. Lissabon ist auch nicht billig.'}},
  {t:'Nein.',d:'Kurz und klar',f:(S,h,m)=>{vt(m,-12);if(chance(.4)){spaet(S,1.5,'heimlich',h,m)}return'Okay. Dann halt … nicht. Zwinkersmiley.'}}]},
 nachbar:{w:(S,h,m)=>!schl(m)&&h.mt.some(x=>x!==m&&schl(x)&&!x.wiss&&(x.st||0)>0)?14:0,t:(h,m)=>{const x=h.mt.find(x=>x!==m&&schl(x)&&!x.wiss);return`Ich will niemanden anschwärzen. Aber in der Wohnung von ${x?x.nm:'nebenan'} stimmt etwas nicht. ${x?PM[x.x].z[0]+'.':''} Schauen Sie sich das bitte an?`},o:[
  {t:'Danke, ich gehe heute noch hin.',d:'Du siehst, was los ist',c:()=>80,f:(S,h,m)=>{const x=h.mt.find(x=>x!==m&&schl(x)&&!x.wiss);vt(m,8);if(x){x.wiss=1;x.ge=1;vt(x,-6);return`Haben Sie es gesehen? ${PM[x.x].n}, ich wusste es. Was machen Sie jetzt?`}return'Komisch, jetzt ist alles ruhig.'}},
  {t:'Ich möchte niemanden verdächtigen.',d:'Fair, aber es kann schlimmer werden',f:(S,h,m)=>{vt(m,-6);return'Dann sagen Sie später nicht, ich hätte nichts gesagt.'}},
  {t:'Klärt das bitte unter euch.',d:'Kann Streit geben',f:(S,h,m)=>{vt(m,-12);lau(h,-6);return'Ich habe geklingelt. Jetzt habe ich Angst, durch den Flur zu gehen.'}}]},
 entweder:{w:(S,h,m)=>!schl(m)&&h.mt.some(x=>x!==m&&schl(x)&&x.wiss&&(x.st||0)>1&&!x.kl)?16:0,t:(h,m)=>{const x=h.mt.find(x=>x!==m&&schl(x)&&x.wiss);return`Ich sage es, wie es ist: Entweder ${x?x.nm:'der Nachbar'} geht, oder ich gehe. Ich wohne gern hier, aber nicht so.`},o:[
  {t:'Du bleibst. Ich reiche die Räumungsklage ein.',d:'Dauert Monate, dann ist Ruhe',c:(S,h)=>klagC(S,h),f:(S,h,m)=>{const x=h.mt.find(x=>x!==m&&schl(x)&&x.wiss&&!x.kl);if(x){klagen(x);vt(x,-20)}vt(m,20);return'Danke. Dann halte ich so lange durch.'}},
  {t:'Ich senke dir die Miete, bis es besser ist.',d:'Hilft eine Weile',c:(S,h)=>nice(miete(S,h)*.8),f:(S,h,m)=>{vt(m,8);return'Ohrstöpsel sind auch nicht billig. Gut, ein paar Monate noch.'}},
  {t:'Dann tut es mir leid, dich zu verlieren.',d:'Der gute Mieter zieht aus',f:(S,h,m)=>{geht(S,h,m,1);rf(S,-2);return'Mir auch. Den Schlüssel bringe ich am Ersten.'}},
  {t:'Ich kann da gerade nichts machen.',d:'Ehrlich, aber gefährlich',f:(S,h,m)=>{vt(m,-26);return'Verstanden. Ich schaue mir schon Wohnungen an.'}}]},
 lob:{w:(S,h,m)=>h.l>70&&(m.v??55)>62?2.5:0,t:()=>'Ich wollte nur mal sagen: Ich wohne wirklich gern hier. Meine Kollegin sucht auch gerade etwas.',o:[
  {t:'Das freut mich! Empfehlt mich gern weiter.',d:'Ruf steigt',f:(S,h,m)=>{rf(S,2);vt(m,4);return'Schon passiert. Fünf Sterne.'}},
  {t:'Dann soll sie sich melden.',d:'Vielleicht kommt eine Bewerberin',f:(S,h,m)=>{const x=mine(S).find(x=>frei(x)>0);if(x){x.bw=x.bw||[];x.bw.push({k:pick([0,4,10]),n:1,r:0,nm:pick(NAM),t:150,chk:3,x:chance(.3)?'perle':0,sp:'Kommt auf Empfehlung einer Mieterin',ref:'Empfohlen von deiner Mieterin'});fx(S,'bewerb',x,1);return`Sie schaut sich gleich ${x.adr} an.`}rf(S,1);return'Schade, dass gerade nichts frei ist. Sie merkt sich Ihren Namen.'}}]},
 // Geschichten: selten, dafür mit Folgen. Kommen je Mieter nie zweimal
 fund:{g:1,w:(S,h)=>h.b5.bad>60||h.re?2:1.2,t:()=>'Beim Bohren ist mir eine Blechdose entgegengekommen. Darin sind alte Geldscheine, ein Schlüssel und ein Zettel: „Nicht der Bank erzählen.“ Was machen wir damit?',o:[
  {t:'Wir teilen das Geld.',d:'Etwas Geld für beide',f:(S,h,m)=>{const g=nice(1200*S.lv*rnd(.7,1.6));S.cash+=g;vt(m,18);return`Halbe-halbe, macht ${eur(g)} für Sie. Und der Schlüssel? Der passt nirgends. Noch nicht.`}},
  {t:'Finden wir heraus, wozu der Schlüssel passt.',d:'Kann sich lohnen, kann ins Leere gehen',c:S=>nice(300*S.lv),f:(S,h,m)=>({t:'Im Keller ist hinter dem Regal eine zugemauerte Tür. Ein Schlüsselloch hat sie auch. Aufbrechen?',n:'tuer'})},
  {t:'Das gehört den Erben. Wir suchen sie.',d:'Kein Geld, guter Ruf',f:(S,h,m)=>{rf(S,4);vt(m,8);return'Eine alte Dame hat am Telefon geweint. Die Zeitung will kommen.'}}]},
 tuer:{f:1,t:()=>'',o:[
  {t:'Aufbrechen.',d:'Niemand weiß, was dahinter ist',f:(S,h,m)=>{const z=Math.random();if(z<.4){const g=nice(6000*S.lv*rnd(.8,1.8));S.cash+=g;vt(m,14);return`Weinkeller von 1921. Ein Sammler zahlt ${eur(g)}. Eine Flasche habe ich behalten.`}if(z<.75){vt(m,6);rf(S,2);return'Ein Luftschutzraum mit Kinderzeichnungen an der Wand. Das Museum will ihn fotografieren.'}hurt(h,'fass',12);const c=straf(S,2500*S.lv);pay(S,c,'Reparaturen');return`Die Tür war tragend. Der Statiker hat ${eur(c)} aufgeschrieben und sehr laut geatmet.`}},
  {t:'Zu lassen. Manche Türen sind aus gutem Grund zu.',d:'Nichts passiert',f:()=>'Vernünftig. Ich höre es nachts aber klopfen.'}]},
 film:{g:1,w:(S,h)=>h.n>1&&S.time>300?2:0,t:()=>'Hier steht ein Filmteam. Sie wollen drei Wochen in unserem Treppenhaus einen Krimi drehen und fragen, wem das Haus gehört. Was soll ich sagen?',o:[
  {t:'Sie dürfen, wenn sie gut zahlen.',d:'Geld für dich, Unruhe im Haus',f:(S,h)=>{const g=nice(miete(S,h)*3+900*S.lv);S.cash+=g;lau(h,-10);hurt(h,'fass',5);return`Sie zahlen ${eur(g)}. Um vier Uhr morgens wurde jemand im Hof erschossen. Gespielt, hoffe ich.`}},
  {t:'Sie dürfen, aber das Geld bekommen die Mieter.',d:'Sehr gute Laune, guter Ruf',f:(S,h)=>{lau(h,16);for(const x of h.mt)vt(x,10);rf(S,3);return'Frau Nebenan spielt eine Leiche. Sie ist so stolz.'}},
  {t:'Nein. Hier wohnen Menschen.',d:'Ruhe im Haus',f:(S,h,m)=>{lau(h,3);return'Schade. Der Kommissar hatte schon Kuchen mitgebracht.'}}]},
 tante:{g:1,w:(S,h,m)=>S.time>240&&(m.v??55)>58?2.4:0,t:()=>'Meine Tante verkauft ihr Haus. Es steht noch nirgends, und Makler hasst sie. Weil Sie immer fair zu mir waren: Soll ich sie fragen?',o:[
  {t:'Ja, gern. Ich zahle einen anständigen Preis.',d:'Ein Haus deutlich unter Wert, nur kurz',f:(S,h,m)=>{const n=S.off.length;offer(S);const o=S.off.length>n?S.off[S.off.length-1]:null;if(!o)return'Sie hat es sich anders überlegt. Der Kater wollte nicht umziehen.';const x=S.h[o.h];o.p=nice(wertO(S,x)*rnd(.74,.86));vt(m,6);return`Sie mag Sie! ${x.adr}, für ${eur(o.p)}. Es steht jetzt bei Ihren Angeboten. Warten Sie nicht zu lange.`}},
  {t:'Danke, gerade nicht.',d:'Nichts passiert',f:()=>'Dann ruft sie morgen den Makler an. Seufzend.'}]},
 lotto:{g:1,w:(S,h,m)=>hz(S)>2&&we(h)<9&&!h.kr?1.3:0,t:(h,m,S)=>`Sitzen Sie? Ich habe im Lotto gewonnen. Ich will ${h.adr} kaufen, sofort und bar: ${eur(nice(wertO(S,h)*1.3))}.`,o:[
  {t:'Verkauft. Glückwunsch!',d:'30 % über Wert, das Haus ist weg',f:(S,h)=>{const p=nice(wertO(S,h)*1.3);return verkaufAn(S,h,'p',p)?`${eur(p)} sind da. Ich streiche alles gelb.`:'Der Notar sagt, das Haus ist gerade nicht frei. Dann kaufe ich eben ein Boot.'}},
  {t:'Das Haus behalte ich. Aber feiern wir!',d:'Er bleibt gern',f:(S,h,m)=>{vt(m,20);lau(h,8);return'Ich habe allen im Haus eine Waschmaschine gekauft.'}},
  {t:'Leg noch 20 % drauf.',d:'Gierig',f:(S,h,m)=>{if(chance(.35)){const p=nice(wertO(S,h)*1.55);if(verkaufAn(S,h,'p',p))return`Ach, was soll’s. ${eur(p)} sind überwiesen.`}vt(m,-20);return'Meine Mutter hat recht, Geld verändert die Leute. Sie nämlich.'}}]},
 spion:{g:1,w:S=>hz(S)>1&&!S.firm.hai.weg?1.8:0,t:()=>'Im Café saß gestern der Immo-Hai neben mir. Er hat laut telefoniert, über Sie. Ich habe alles auf einen Bierdeckel geschrieben.',o:[
  {t:'Was hat er gesagt?',d:'Ein Tipp, der etwas wert sein kann',f:(S,h,m)=>{vt(m,6);if(chance(.55)){S.firm.hai.geld*=.86;rf(S,2);return'Er hat einen Prüfer bestochen, der Name steht drauf. Ich habe den Deckel der Zeitung gegeben. Der Hai muss jetzt Anwälte bezahlen.'}const H=mine(S).filter(x=>x.n).sort((a,b)=>a.l-b.l)[0];if(H)lau(H,9);return`Er will Ihnen die Mieter in ${H?H.adr:h.adr} abwerben. Ich habe dort Bescheid gesagt, die lachen nur.`}},
  {t:'Kannst du ihm etwas Falsches erzählen?',d:'Frech. Geht meistens gut',f:(S,h,m)=>{if(chance(.6)){S.firm.hai.geld*=.78;vt(m,10);return'Ich sagte, unter der Tankstelle liegt Gold. Er hat sie heute Morgen gekauft.'}rf(S,-4);vt(m,-6);return'Er hat gelacht und mich fotografiert. Das Bild ist jetzt in der Zeitung.'}},
  {t:'So etwas machen wir nicht.',d:'Anständig',f:(S,h,m)=>{rf(S,1.5);return'Sie sind zu gut für diese Branche.'}}]},
 schluessel:{g:1,w:(S,h)=>h.n>2?1.8:0,t:(h)=>`Es ist etwas Dummes passiert. Ich habe den Generalschlüssel für ${h.adr} verloren. Mit Adressanhänger.`,o:[
  {t:'Alle Schlösser werden heute getauscht.',d:'Teuer, sicher',c:(S,h)=>nice(110*h.n+90),f:(S,h,m)=>{vt(m,8);lau(h,4);return'Erledigt. Der alte Schlüssel lag übrigens im Kühlschrank.'}},
  {t:'Das zahlst du, es war dein Fehler.',d:'Gerecht, aber bitter',f:(S,h,m)=>{vt(m,-22);return'Verstanden. Dann gibt es dieses Jahr eben keinen Urlaub.'}},
  {t:'Er taucht bestimmt wieder auf.',d:'Hoffen ist gratis, Einbrecher auch',f:(S,h,m)=>{if(chance(.5))folge(S,rnd(.7,2.5),'einbruch',h);return'Ganz bestimmt. Vor der Tür steht seit gestern ein grauer Lieferwagen.'}}]},
 laden:{g:1,w:(S,h)=>h.n>1&&S.time>200?1.6:0,t:()=>'Ich habe eine Geschäftsidee! Ich röste nachts Kaffee in meiner Küche und verkaufe ihn aus dem Fenster. Die Schlange geht schon bis zur Ecke. Machen Sie mit?',o:[
  {t:'Ich steige als Partner ein.',d:'Kann groß werden, kann abbrennen',c:S=>nice(1500*S.lv),f:(S,h,m)=>{spaet(S,3,'roester',h,m,nice(1500*S.lv));vt(m,14);return'Handschlag! In drei Monaten sind wir reich. Oder klüger.'}},
  {t:'Ja, aber nur tagsüber und mit Filter.',d:'Alle zufrieden',f:(S,h,m)=>{vt(m,6);lau(h,4);return'Deal. Das Treppenhaus riecht jetzt nach Äthiopien.'}},
  {t:'Nein, das ist eine Wohnung.',d:'Regel ist Regel',f:(S,h,m)=>{vt(m,-14);return'So wurde noch nie Geschichte geschrieben.'}}]},
 hochzeit:{g:1,w:(S,h,m)=>h.mt.filter(x=>!schl(x)&&!x.kl&&x!==m&&x.n===1).length&&m.n===1&&h.n>2?1.6:0,t:(h,m)=>{const x=h.mt.find(x=>!schl(x)&&!x.kl&&x!==m&&x.n===1);return`${x?x.nm:'Der Nachbar'} aus dem zweiten Stock und ich haben uns im Waschkeller verliebt. Wir heiraten! Wir würden gern zusammenziehen und in Ihrem Hof feiern.`},o:[
  {t:'Der Hof gehört euch. Die Getränke gehen auf mich.',d:'Unvergesslich',c:(S,h)=>nice(120+h.n*25),f:(S,h,m)=>{const x=h.mt.find(x=>!schl(x)&&!x.kl&&x!==m&&x.n===1);if(x)weg(S,h,x,1);vt(m,40);lau(h,15);rf(S,2);return'Der ganze Hof hat getanzt. Eine Wohnung ist jetzt frei, und unser erstes Kind heißt wie Sie.'}},
  {t:'Gern, aber um zehn ist Schluss.',d:'Eine Wohnung wird frei',f:(S,h,m)=>{const x=h.mt.find(x=>!schl(x)&&!x.kl&&x!==m&&x.n===1);if(x)weg(S,h,x,1);vt(m,12);return'Um zehn war Schluss. Um elf ging es im Keller weiter.'}},
  {t:'Glückwunsch, aber bitte woanders feiern.',d:'Kühl',f:(S,h,m)=>{vt(m,-16);return'Dann feiern wir beim Immo-Hai. Der hat einen Garten.'}}]},
 promi:{g:1,w:(S,h)=>h.n>1&&S.ruf>42?1.2:0,t:()=>'Bitte sagen Sie es niemandem: Der Neue mit der Sonnenbrille ist der Sänger aus dem Radio. Vor dem Haus zelten schon Fans.',o:[
  {t:'Wir schützen ihn. Kein Wort zu niemandem.',d:'Kostet etwas, zahlt sich vielleicht aus',c:(S,h)=>nice(miete(S,h)*.6),f:(S,h,m)=>{vt(m,8);if(chance(.6)){rf(S,6);return'Er hat ein Lied über unser Haus geschrieben. Platz drei in den Charts.'}return'Er ist nachts still ausgezogen. Auf dem Kissen lag ein Autogramm.'}},
  {t:'Die Zeitung zahlt für so etwas gut.',d:'Schnelles Geld, schlechter Ruf',f:(S,h,m)=>{const g=nice(miete(S,h)*4+1500*S.lv);S.cash+=g;rf(S,-6);vt(m,-22);return`${eur(g)} für ein Foto im Bademantel. Ich hoffe, Sie schlafen gut.`}},
  {t:'Ich verkaufe den Fans Limonade.',d:'Kleiner Verdienst, großer Spaß',f:(S,h,m)=>{S.cash+=nice(250*S.lv);lau(h,-3);return'Ausverkauft. Einer hat gefragt, ob das Haus auch zu verkaufen ist.'}}]},
 zettel:{g:1,w:S=>(S.fo||[]).length?5:0,wer0:1,t:()=>'Ich habe einen Brief ohne Absender gefunden, er ist an Sie: „Ich weiß, was Sie vertuscht haben. Legen Sie Geld in die Mülltonne, sonst rede ich.“',o:[
  {t:'Ich lege das Geld hin.',d:'Die Sache bleibt geheim',c:S=>nice(Math.max(600,Math.min(S.cash*.2,4000*S.lv))),f:S=>{S.fo=(S.fo||[]).slice(1);return'Der Umschlag ist weg. In der Tonne lag eine Quittung. Mit Mehrwertsteuer.'}},
  {t:'Ich sage selbst, was war.',d:'Peinlich, danach bist du frei',f:S=>{S.fo=[];rf(S,-4);return'Das war mutig. Ein paar Leute reden, die meisten nicken.'}},
  {t:'Ich lasse mich nicht erpressen.',d:'Die Wahrheit kommt vielleicht schneller',f:S=>{for(const f of S.fo||[])f.t*=.4;return'Hoffentlich blufft er. Der nächste Brief ist schon da. Leer.'}}]},
 // Rivalen
 kaufen:{f:1,t:(h,m,S,x)=>`Wir interessieren uns für ${h.adr}. Unser Angebot: ${eur(x)}. Bitte zeitnah entscheiden.`,o:[
  {t:'Einverstanden, verkauft.',d:'Geld sofort, Haus weg',f:(S,h,m,p)=>{const r=verkaufAn(S,h,p.wer,p.x);return r?`Vielen Dank. Die Überweisung über ${eur(p.x)} ist raus.`:'Das Haus ist gerade nicht frei. Dann eben nicht.'}},
  {t:'Leg noch etwas drauf.',d:'Klappt etwa jedes zweite Mal',f:(S,h,m,p)=>{if(p.n2||chance(.5)){return'Dann nicht. Wir haben auch andere Straßen im Blick.'}p.x=nice(p.x*rnd(1.06,1.16));p.n2=1;return{t:`Letztes Wort: ${eur(p.x)}.`,n:'kaufen'}}},
  {t:'Kein Interesse.',d:'Nichts passiert',f:()=>'Verstanden. Wir melden uns wieder.'}]},
 drohung:{f:1,t:h=>`Hübsches Haus, ${h.adr}. Wäre doch schade, wenn deine Mieter alle zu mir ziehen. Ich zahle nämlich Umzugsprämien.`,o:[
  {t:'Meine Mieter bleiben. Wetten?',d:'Geht gut, wenn sie zufrieden sind',f:(S,h)=>{if(h.l>=58){rf(S,2);lau(h,4);return'Keiner wollte. Was gibst du denen denn?'}const m=h.mt[0];if(m)weg(S,h,m,Math.max(1,Math.ceil(m.n*.4)));return'Einer hat schon unterschrieben. Schönen Tag noch.'}},
  {t:'Ich mache jedem ein Treuegeschenk.',d:'Kostet, wirkt sicher',c:(S,h)=>nice(40+h.n*55),f:(S,h)=>{for(const x of h.mt)vt(x,8);lau(h,5);return'Geschenkkörbe? Ernsthaft? Na warte.'}},
  {t:'Ich zeige das der Zeitung.',d:'Mal so, mal so',f:(S,h)=>{if(chance(.6)){rf(S,3);S.firm.hai.geld*=.93;return'Schlagzeile: „Hai beißt sich die Zähne aus.“ Sehr witzig.'}rf(S,-2);return'Die Zeitung gehört meinem Schwager. Pech.'}}]},
 sozial:{f:1,t:h=>`Wir suchen Vermieter, die mitmachen: Wer in ${h.adr} ein Jahr lang höchstens die übliche Miete nimmt, wird von uns empfohlen.`,o:[
  {t:'Da bin ich dabei.',d:'Ruf steigt, Miete gedeckelt',f:(S,h)=>{h.q=Math.min(0,h.q);h.fair=S.time+12*MON;rf(S,5);lau(h,8);return'Wunderbar! Das Schild kommt morgen an die Tür.'}},
  {t:'Danke, ich entscheide selbst.',d:'Nichts passiert',f:()=>'Schade. Kuchen gibt es trotzdem jeden Donnerstag.'}]}};
// Was später daraus wird. m kann inzwischen ausgezogen sein
const SPAET={
 heiz:(S,h,m)=>{if(h.b5.heiz>=60){vt(m,20);rf(S,.8);return'Die Heizung läuft! Sie halten, was Sie versprechen.'}vt(m,-28);lau(h,-8);rf(S,-1.5);return'Sie hatten es versprochen. Es ist immer noch kalt. Ich kürze die Miete.'},
 bad:(S,h,m)=>{if(h.b5.bad>=75){vt(m,26);rf(S,1);return'Das neue Bad ist ein Traum. Ich gehe hier nie wieder weg.'}vt(m,-26);lau(h,-6);return'Vier Monate, und das Bad sieht noch genauso aus. Ich glaube Ihnen nichts mehr.'},
 reno:(S,h,m,x)=>{if(h.zu>x+5){vt(m,16);lau(h,5);return'Man sieht wirklich, wo die Miete hingeht. Danke.'}vt(m,-18);lau(h,-5);return'Renoviert wurde hier nichts. Die Miete ist trotzdem hoch.'},
 luefter:(S,h,m)=>{if(h.b5.heiz>=60){vt(m,8);return'Den Heizlüfter brauche ich nicht mehr. Wollen Sie ihn zurück?'}vt(m,-12);return'Der Heizlüfter hat aufgegeben. So wie langsam auch ich.'},
 anwalt:(S,h,m)=>{const c=klG(S,h)*2;pay(S,c,'Strafen');rf(S,-2);return`Der Mieterverein gibt mir recht. Sie schulden mir ${eur(c)}.`},
 arbeit:(S,h,m,x)=>{m.stu=0;if(chance(x)){m.r=0;const c=nice(miete(S,h)*1.6);S.cash+=c;vt(m,10);return`Ich habe wieder Arbeit! ${eur(c)} Rückstand sind überwiesen.`}return'Es sieht nicht gut aus mit der Arbeit. Ich kann weiter nur ab und zu zahlen.'},
 roester:(S,h,m,x)=>{if(chance(.6)){const g=nice(x*rnd(2,3.4));S.cash+=g;vt(m,12);return`Drei Cafés kaufen bei uns ein! Dein Anteil: ${eur(g)}.`}if(chance(.5)){hurt(h,'bad',18);lau(h,-8);return'Der Röster hat Feuer gefangen. Es riecht köstlich. Das Geld ist weg.'}return'Niemand trinkt nachts Kaffee. Das hätte man wissen können. Das Geld ist weg.'},
 heimlich:(S,h,m)=>{hurt(h,'bad',12);lau(h,-5);return'Also … es könnte sein, dass gerade elf Portugiesen in meiner Wohnung schlafen.'}};
/* Gedächtnis: Ein Mieter fragt nie zweimal dasselbe, im selben Haus ist ein Thema fast ein Jahr lang erledigt,
   und was in der Stadt schon oft vorkam, wird seltener. Mieter erinnern sich auch, wie du beim letzten Mal warst. */
const LB={kalt:'der Heizung',bad:'dem Bad',schimmel:'dem Schimmel',geld:'der Miete damals',laut:'dem Lärm',miethoch:'der Miete',keller:'dem Keller',unter:'Lissabon',fund:'der Blechdose',schluessel:'dem Schlüssel',film:'dem Filmteam',nachbar:'dem Nachbarn',laden:'dem Kaffee'};
const darf=(S,h,m,k)=>{const g=(S.ge||{})[k],x=k==='nachbar'||k==='entweder';if((m.gf||{})[k])return false;if(S.time-((h.gf||{})[k]??-1e9)<(x?3:11)*MON)return false;return!g||x||S.time-g[0]>(TH[k].g?14:4)*MON};
const merk=(S,h,m,k)=>{(m.gf||(m.gf={}))[k]=1;(h.gf||(h.gf={}))[k]=Math.round(S.time);const G=S.ge||(S.ge={});G[k]=[Math.round(S.time),(G[k]?G[k][1]:0)+1]};
const vorher=(m,k)=>{const l=m.lt;if(!l||l===k||!LB[l])return'';const v=m.v??55;return v>=72?`Sie haben mir bei ${LB[l]} so gut geholfen, deshalb melde ich mich gleich bei Ihnen. `:v<=34?`Nach der Sache mit ${LB[l]} erwarte ich nicht viel. Trotzdem: `:''};
const absender=(S,p)=>p.wer?null:S.h[p.h].mt.find(m=>m.nm===p.nm&&m.k===p.k);
const pOffen=S=>S.post.filter(p=>p.th).length;
function brief(S,h,m,th,t,x){const p={id:S.nP++,h:h.id,th,vl:[],t:4*MON,neu:1,x};if(typeof m==='string')p.wer=m;else{p.nm=m.nm;p.k=m.k}p.vl.push([1,t||(typeof m==='string'?'':vorher(m,th))+TH[th].t(h,m,S,x)]);if(th&&typeof m!=='string'){merk(S,h,m,th);m.lt=th}S.post.unshift(p);const E=S.post.filter(p=>!p.th);if(E.length>12)S.post.splice(S.post.indexOf(E[E.length-1]),1);S.feed++;fx(S,'brief',h);return p}
function antwort(S,id,i){const p=S.post.find(p=>p.id===+id);if(!p||!p.th)return no('');const h=S.h[p.h],m=absender(S,p),o=TH[p.th].o[+i];if(!o)return no('');if(h.o!=='me'||!p.wer&&!m){p.th=null;return no('Hier wohnt inzwischen jemand anderes.')}const c=o.c?o.c(S,h,m):0;if(S.cash<c)return fehlt(S,c);if(c)pay(S,c,'Mieter');p.vl.push([0,o.t]);const nm0=p.nm;let r=o.f(S,h,m,p);p.th=null;if(r&&r.n){p.th=r.n;p.t=3*MON;r=r.t}p.vl.push([1,r]);if(m&&m.nm!==nm0)p.nm=m.nm;p.neu=0;S.z.post++;return ok('')}
// Selbst schreiben: nett fragen, an die Miete erinnern, Blumen schicken
const SCH={hallo:{t:'Hallo! Ist bei dir alles in Ordnung?',d:'Zeigt, was wirklich los ist'},miete:{t:'Die Miete fehlt noch. Was ist los?',d:'Klappt manchmal'},blumen:{t:'Ein kleiner Gruß: Blumen sind unterwegs.',d:'Hebt das Vertrauen',c:60}};
function schreib(S,id,i,a){const h=S.h[id],m=h.mt[+i],s=SCH[a];if(!m||!s||h.o!=='me')return no('');if((m.sz||0)>S.time)return no('Ihr habt gerade erst geschrieben. Warte noch etwas.');if(s.c&&S.cash<s.c)return fehlt(S,s.c);if(s.c)pay(S,s.c,'Mieter');m.sz=S.time+3*MON;let r;
 if(a==='blumen'){vt(m,11);r='Oh! Damit habe ich nicht gerechnet. Danke!'}
 else if(a==='miete'){if(m.stu){vt(m,-12);r='Sie hatten mir doch Aufschub gegeben!'}else if(chance(.4)){m.r=0;r='Entschuldigung, das war mein Dauerauftrag. Ist erledigt.'}else{vt(m,-6);r='Nächste Woche. Ganz bestimmt. Wahrscheinlich.'}}
 else{vt(m,3);const w=BW[m.k].w;r=h.def?`Ganz ehrlich: ${h.def.t} nervt gewaltig.`:h.b5.heiz<50?'Es ist oft kalt hier. Die Heizung müsste mal gemacht werden.':h.b5.bad<50?'Das Bad ist wirklich alt. Sonst ist es schön.':krach(h)>.1?'Wenn es nachts leiser wäre, wäre ich glücklicher.':!wunsch(S,h,m.k)?`Mir fehlt eigentlich nur eins: ${WU[w]}.`:h.q>1?'Schön hier. Nur teuer.':(m.v??55)>70?'Alles bestens. Ich will hier alt werden.':'Alles in Ordnung, danke der Nachfrage.'}
 const p={id:S.nP++,h:h.id,th:null,nm:m.nm,k:m.k,vl:[[0,s.t],[1,r]],t:0,neu:0};S.post.unshift(p);const E=S.post.filter(p=>!p.th);if(E.length>12)S.post.splice(S.post.indexOf(E[E.length-1]),1);return{ok:true,m:'',p:p.id}}
function postTick(S,dt){for(const p of S.post)if(p.th&&(p.t-=dt)<=0){p.th=null;const m=absender(S,p);if(m&&S.h[p.h].o==='me'){vt(m,-14);lau(S.h[p.h],-3);p.vl.push([1,'Keine Antwort ist auch eine Antwort.']);p.neu=1}}
 for(const s of S.sp)s.t-=dt;for(const s of S.sp.filter(s=>s.t<=0)){S.sp=S.sp.filter(x=>x!==s);const h=S.h[s.h],m=h.o==='me'&&h.mt.find(m=>m.nm===s.nm&&m.k===s.k);if(m)brief(S,h,m,null,SPAET[s.id](S,h,m,s.x))}
 // Wer gerade die Aufgabe hat, eine Nachricht zu beantworten, soll nicht lange auf eine warten
 if(duell(S))return;if(S.quest===6&&!pOffen(S))S.nPost=Math.min(S.nPost,6);if((S.nPost-=dt)>0)return;S.nPost=rnd(2.3,4.2)*MON;if(pOffen(S)>1)return;const H=mine(S).filter(h=>bereit(h)&&h.mt.length&&!h.job);if(!H.length)return;
 // Ab und zu melden sich die Rivalen
 if(hz(S)>1&&S.time>400&&S.time-(S.rP||0)>5*MON&&chance(.3)){const L=Object.keys(FIRM).filter(k=>!S.firm[k].weg);if(L.length){const k=pick(L),h=pick(H);S.rP=S.time;if(k==='kron'&&!h.re&&hz(S)>2){brief(S,h,k,'kaufen',null,nice(wertO(S,h)*rnd(.95,1.3)));return}if(k==='hai'){brief(S,h,k,'drohung');return}if(k==='gen'&&!(h.fair>S.time)){brief(S,h,k,'sozial');return}}}
 const L=[];for(let i=0;i<8;i++){const h=pick(H),m=pick(h.mt);if(S.post.some(p=>p.th&&p.nm===m.nm)||m.kl)continue;for(const k in TH){const o=TH[k];if(o.f||o.v&&!o.v(m)||!darf(S,h,m,k))continue;const w=o.w(S,h,m)/(1+1.6*((S.ge||{})[k]||[0,0])[1]);if(w>0)L.push([k,h,m,w])}}
 let q=rnd(0,L.reduce((a,b)=>a+b[3],0));for(const[k,h,m,w]of L)if((q-=w)<=0){if(!bueroPost(S,h,m,k))brief(S,h,m,k);return}}
function verkaufAn(S,h,k,p){if(h.o!=='me'||h.job||h.re||hz(S)<2||S.auk&&S.auk.h===h.id)return false;S.cash+=p-(h.kr?h.kr.s:0);leerB(h);h.o=k;if(S.firm[k])S.firm[k].geld=Math.max(0,S.firm[k].geld-p);fx(S,'verkauf',h);return true}

/* ---------- Kalender, Jahresabschluss, Auszeichnungen ---------- */
const MN=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],mNr=S=>Math.floor(S.time/MON)+3,datum=S=>({m:MN[mNr(S)%12],j:2026+Math.floor(mNr(S)/12),t:1+Math.floor(S.time%MON/MON*30)});
const AZ=[
 {id:'zwei',t:'Doppelt hält besser',d:'Zwei Häuser besitzen',f:S=>hz(S)>1},{id:'schnapp',t:'Schnäppchenjäger',d:'Drei Häuser klar unter der Obergrenze kaufen',f:S=>S.z.schnapp>2},{id:'hammer',t:'Zum Dritten!',d:'Eine Versteigerung gewinnen',f:S=>S.z.zuschlag>0},{id:'pfeil',t:'Harter Hund am Telefon',d:'Dreimal erfolgreich verhandeln',f:S=>S.z.hand>2},
 {id:'brief',t:'Brieffreundschaft',d:'25 Nachrichten beantworten',f:S=>S.z.post>24},{id:'treu',t:'Hausfreund',d:'Ein Mieter vertraut dir blind',f:S=>mine(S).some(h=>h.mt.some(m=>(m.v??55)>94))},{id:'frei',t:'Schuldenfrei',d:'Fünf Häuser und kein Cent Schulden',f:S=>hz(S)>4&&!S.debt&&hyp(S)<1},{id:'voll',t:'Volles Haus',d:'20 Wohnungen und keine steht leer',f:S=>units(S)>19&&bew(S)===units(S)},
 {id:'ruf',t:'Gute Seele',d:'Ruf von 75',f:S=>S.ruf>=75},{id:'mio',t:'Die erste Million',d:'Vermögen von 1 Mio. €',f:S=>verm(S)>=1e6},{id:'winter',t:'Warm durch den Winter',d:'Fünf Häuser im Januar, alle mit guter Heizung',f:S=>mNr(S)%12===0&&hz(S)>4&&mine(S).filter(woh).every(h=>h.b5.heiz>=58)},{id:'eins',t:'Marktführer',d:'Mehr Vermögen als jeder Rivale',f:S=>hz(S)>2&&Object.keys(FIRM).every(k=>firmV(S,k)<verm(S))}];
function auszeichnen(S){for(const a of AZ)if(!S.az[a.id]&&a.f(S)){S.az[a.id]=mNr(S);S.ruf=Math.min(100,S.ruf+1);say(S,`Auszeichnung: ${a.t}`,'g')}}
const rang=S=>{const L=Object.keys(FIRM).filter(k=>!S.firm[k].weg).map(k=>({k,n:FIRM[k].n,c:FIRM[k].c,v:firmV(S,k),h:S.h.filter(h=>h.o===k).length}));for(const k in S.leute||{})if(k!==S.ich)L.push({k,n:S.leute[k].n,c:S.leute[k].c,v:S.leute[k].v||0,h:S.h.filter(h=>h.o===k).length});L.push({k:'me',n:'Du',c:'#2b5fd3',v:verm(S),h:hz(S)});return L.sort((a,b)=>b.v-a.v)};
function jahr(S){const v=verm(S),a=S.jv??v,d=v-a,H=mine(S).filter(h=>woh(h)&&h.n),l=H.reduce((a,h)=>a+h.l,0)/Math.max(1,H.length),pr=S.ruf>=62?nice(Math.max(800,cash(S).miete*.5)):0;S.jv=v;if(pr)S.cash+=pr;S.jb={j:datum(S).j-1,v,d,l,ruf:S.ruf,pr,platz:rang(S).findIndex(x=>x.k==='me')+1,von:rang(S).length};S.feed++}
const wem=(S,o)=>FIRM[o]||S.leute&&S.leute[o]||null;
function gesehen(S,k){if(['neu','kb','jb','sieg','ku','fe','nv'].includes(k))S[k]=null;return ok('')}
function lies(S,id){const p=S.post.find(p=>p.id===+id);if(p)p.neu=0;return ok('')}

/* ---------- Büro ---------- */
function hire(S,k){if(S.lv<STAFF[k].lv)return no('');const c=hireCost(S,k);if(S.cash<c)return fehlt(S,c);pay(S,c,'Personal');S.st[k]++;return ok(`${STAFF[k].n} fängt an.`)}
function fire(S,k){if(S.st[k]<1)return no('');S.st[k]--;return ok()}
function proj(S,id){const p=PR.find(p=>p.id===id);if(S.pj[id]||S.lv<p.lv)return no('');if(p.c&&S.cash<p.c)return fehlt(S,p.c);if(p.p&&S.pp<p.p)return no('Dafür fehlen noch Ideen.');if(p.c)pay(S,p.c,'Projekte');if(p.p)S.pp-=p.p;S.pj[id]=1;if(id==='werbung')S.ruf=Math.min(100,S.ruf+8);return ok(p.t+': '+p.d+'.')}
/* Viertel öffnen: erst hat man nur den Plan auf dem Papier. Mit jedem Büro darf man eins umsonst wählen, weitere kosten Geld */
function oeffne(S,k){const V=VI[k];if(!V||S.vo[k])return no('');if(duell(S))return no(duV(k)?`${V.n} öffnet in Phase ${duV(k)}.`:`${V.n} gehört nicht zum Duell.`);if(V.r>ZEN[S.lv].r)return no(`${V.n} geht ab: ${ZEN[ZEN.findIndex(z=>z&&z.r>=V.r)].n}.`);if(!S.vt&&S.cash<V.c)return fehlt(S,V.c);if(S.vt)S.vt--;else pay(S,V.c,'Pläne');S.vo[k]=1;S.z.vier=(S.z.vier||0)+1;
 if(!S.wv[k]){S.wv[k]=1;const f=S.h.filter(h=>h.v===k&&h.o==='p'&&woh(h)&&!uni(h));for(const q in FIRM){if(S.firm[q].weg)continue;S.firm[q].geld+=Math.max(20000,V.c*.6);for(let i=0;i<3;i++){const x=pick(f);if(x&&!S.off.some(o=>o.h===x.id))x.o=q}}for(let i=0;i<4;i++)offer({h:S.h,off:S.off,vo:{[k]:1},cash:S.cash,lv:S.lv,idx:S.idx,auk:S.auk,fx:[]})}
 if(S.leute&&S.rund)for(const p of S.rund.alle)if(p!==S)say(p,`${S.leute[S.ich].n} ist jetzt auch in ${V.n} unterwegs.`,'h');say(S,`${V.n} ist offen: ${V.d}`,'g');return ok(`${V.n} gehört jetzt zu deinem Plan.`)}
/* Abwerben: unzufriedene Mieter von Rivalen und Mitspielern holen. Wer seine Mieter gut behandelt, verliert keine */
const abwC=(S,h)=>nice(260*h.la*(1+S.lv*.5)),abwP=(S,h)=>clamp(((S.leute&&S.leute[h.o]?h.l<62?(66-h.l)/50:0:.45)+(S.ruf-45)/130),0,.9);
function abwerben(S,id){if(duell(S))return no('Im Duell geht das unter Gegner.');const h=S.h[id];if(!h||h.o==='me'||!FIRM[h.o]&&!(S.leute&&S.leute[h.o]))return no('');if(!auf(S,h)||!bereit(h)||!h.n)return no('Hier wohnt gerade niemand.');if((S.abT||0)>S.time)return no('Deine Leute sind noch unterwegs. Warte etwas.');const z=mine(S).filter(x=>frei(x)&&!x.job).sort((a,b)=>b.l-a.l)[0];if(!z)return no('Du brauchst erst selbst eine freie Wohnung.');const c=abwC(S,h);if(S.cash<c)return fehlt(S,c);const p=abwP(S,h);if(p<=0)return no('Die Mieter dort sind zu zufrieden. Da geht keiner.');pay(S,c,'Werbung');S.abT=S.time+45;S.z.abw=(S.z.abw||0)+1;
 if(!chance(p)){S.ruf=Math.max(0,S.ruf-1);return ok('Keiner wollte wechseln. Das hat sich herumgesprochen.')}besetzt(h);const m=pick(h.mt),n=Math.min(m.n,frei(z)),b={k:m.k,n,r:0,nm:m.nm,v:58};weg(S,h,m,n);rein(z,b);if(!frei(z)){z.bw=null;z.ad=0}fx(S,'ein',z,n);S.z.ein++;
 if(S.leute&&S.leute[h.o]&&S.rund){const o=S.rund.alle.find(p=>p.ich===h.o);if(o)say(o,`${S.leute[S.ich].n} hat dir in ${h.adr} Mieter abgeworben!`,'w',h.id)}return ok(`${n>1?n+' Parteien ziehen':BW[b.k].s+' '+b.nm+' zieht'} zu dir in ${z.adr}.`)}

/* Spielarten im Mehrspieler. sort = wer vorn liegt, wird in stand() ausgerechnet */
const MOD={
 duell:{n:'Duell',d:'Sammelt Punkte in den Vierteln und nehmt euch gegenseitig Häuser und Mieter weg. Schneller Start, wenig Kleinkram, klare Entscheidung.',i:'pokal'},
 geld:{n:'Vermögen',d:'Wer am Ende am reichsten ist, gewinnt.',i:'euro'},
 krone:{n:'Viertelkampf',d:'Jeden Monat gibt es Punkte für jedes Viertel, in dem du die meisten Wohnungen hast. Teure Viertel zählen mehr.',i:'krone'},
 auftrag:{n:'Geheime Aufträge',d:'Jeder bekommt drei geheime Ziele. Wer zuerst alle schafft, gewinnt sofort.',i:'schloss'},
 rennen:{n:'Wettrennen',d:'Wer zuerst sein Ladenbüro baut, gewinnt sofort.',i:'buero'},
 team:{n:'Zusammen gegen den Hai',d:'Ihr spielt im Team. Immo-Hai kauft die Stadt leer. Am Ende müsst ihr zusammen mehr Häuser haben als er.',i:'pers'}};
const AUF={ruf:{t:'Bring deinen Ruf auf 70',f:S=>[S.ruf,70]},hammer:{t:'Gewinne 2 Versteigerungen',f:S=>[S.z.zuschlag,2]},wahr:{t:'Kauf ein Wahrzeichen',f:S=>[mine(S).filter(uni).length,1]},bau:{t:'Bau 3 Häuser selbst',f:S=>[S.z.bau||0,3]},voll:{t:'Vermiete 24 Wohnungen',f:S=>[bew(S),24]},vier:{t:'Öffne 3 neue Viertel',f:S=>[S.z.vier||0,3]},geld:{t:'Verdiene 12.000 € im Monat',f:S=>[cash(S).sum,12000]},stock:{t:'Stock 2 Häuser auf',f:S=>[mine(S).filter(h=>h.s>1&&h.gp).length,2]},abw:{t:'Wirb dreimal Mieter ab',f:S=>[S.z.abw||0,3]},frei:{t:'Sammle 100.000 € auf dem Konto',f:S=>[S.cash,1e5]},post:{t:'Beantworte 20 Nachrichten',f:S=>[S.z.post,20]},luxus:{t:'Bau 5 Extras ein',f:S=>[S.z.ex,5]}};
const zieh=()=>Object.keys(AUF).sort(()=>Math.random()-.5).slice(0,3),aufN=S=>(S.auf||[]).filter(k=>{const[v,m]=AUF[k].f(S);return v>=m}).length;
// Wer hat in einem Viertel die meisten Wohnungen? Gleichstand zählt für niemanden
function kronen(S){const K={};for(const v of VK){const n={};for(const h of S.h)if(h.v===v&&h.o!=='p'&&h.o!=='f'&&!(duell(S)&&FIRM[h.o]))n[h.o]=(n[h.o]||0)+we(h);const L=Object.entries(n).filter(a=>a[1]>0).sort((a,b)=>b[1]-a[1]);if(L.length&&(L.length<2||L[0][1]>L[1][1]))K[v]=L[0][0]}return K}
// Zwischenstand für alle Spielarten: p zählt zuerst, bei Gleichstand das Vermögen
function stand(S){if(!S.leute||!MOD[S.modus])return[];const H=k=>S.h.filter(h=>h.o===k||k===S.ich&&h.o==='me').length,m=S.modus;
 if(m==='team'){const n=Object.keys(S.leute).reduce((a,k)=>a+H(k),0),x=S.firm.hai.weg?0:H('hai');return[{k:'team',n:'Ihr zusammen',c:'#2b5fd3',p:n,t:n+' Häuser',wir:1},{k:'hai',n:'Immo-Hai',c:FIRM.hai.c,p:x,t:x+' Häuser'}].sort((a,b)=>b.p-a.p)}
 return Object.keys(S.leute).map(k=>{const x=S.leute[k],ich=k===S.ich,v=ich?verm(S):x.v||0,p=m==='krone'||m==='duell'?S.pkt[k]||0:m==='auftrag'?(ich?aufN(S):x.a||0):m==='rennen'?(ich?S.lv:x.lv||1):v;return{k,n:x.n,c:x.c,v,p,h:H(k),ich,t:m==='krone'||m==='duell'?p+(p===1?' Punkt':' Punkte'):m==='auftrag'?p+' von 3 Aufträgen':m==='rennen'?ZEN[p].n:eur(v)}}).sort((a,b)=>b.p-a.p||b.v-a.v)}
function kroneMonat(S){const K=kronen(S);for(const v in K)S.pkt[K[v]]=(S.pkt[K[v]]||0)+VI[v].w}
const upNeed=S=>{const N=ZEN[S.lv+1],n=duell(S)?DU.zen[S.lv+1]&&!(DU.zen[S.lv+1].ph>duPhase(S))?{...N,...DU.zen[S.lv+1]}:null:N;return n?{...n,okH:hz(S)>=n.h,okR:S.ruf>=n.ruf,okC:S.cash>=n.c}:null},upOk=S=>{const n=upNeed(S);return!!n&&!S.zj&&n.okH&&n.okR&&n.okC};
function up(S){const n=upNeed(S);if(!n||S.zj)return no('');if(!n.okH)return no(`Dafür brauchst du ${n.h} Häuser.`);if(!n.okR)return no(`Dafür brauchst du einen Ruf von ${n.ruf}. Zufriedene Mieter helfen.`);if(!n.okC)return fehlt(S,n.c);pay(S,n.c,'Büro');S.zj={t:0,z:(10+S.lv*6)*zf(S)};return ok(`Der Umbau zum ${n.n} läuft.`)}
const loanS=S=>nice(Math.max(5000,hw(S)*.12));
function loan(S){if(S.lv<(duell(S)?2:3))return no('');const a=Math.min(loanS(S),rahmen(S));if(a<1000)return no('Mehr leiht dir die Bank gerade nicht.');S.debt+=a;S.cash+=a;return ok(`${eur(a)} von der Bank. Vergiss die Zinsen nicht.`)}
function repay(S){const a=Math.min(loanS(S),S.debt,Math.max(0,S.cash));if(a<1)return no('Dafür fehlt Geld.');S.debt-=a;pay(S,a,'Tilgung');return ok(`${eur(a)} zurückgezahlt.`)}
const takeC=(S,k)=>nice(S.h.filter(h=>h.o===k).reduce((a,h)=>a+wert(S,h),0)*1.5+500000+S.firm[k].geld*.8);
function take(S,k){if(S.lv<5||S.firm[k].weg)return no('');const c=takeC(S,k);if(S.cash<c)return fehlt(S,c);pay(S,c,'Übernahme');let n=0;S.h.forEach(h=>{if(h.o===k){meins(h);n++}});S.firm[k].weg=1;say(S,`${FIRM[k].n} gehört dir, mit ${n} Häusern.`,'g');return ok(`${FIRM[k].n} übernommen!`)}

/* ---------- Ereignisse ---------- */
const g=S=>nice(Math.max(300,cash(S).miete*.4)),hurt=(h,k,x)=>{h.b5[k]=clamp(h.b5[k]-x,5,100);zus(h)};
/* ---------- Problem-Mieter ----------
   Manche Bewerber haben eine Seite, die nicht in den Unterlagen steht (x). Wer nachfragt, findet sie vorher heraus.
   Wohnt so jemand im Haus, geht es in Stufen (st 1 bis 3) bergab: bd = Schaden in der Wohnung, dazu leiden Haus und Nachbarn.
   k = wer dazu neigt, b = welche Bauteile leiden, l = Ärger der Nachbarn je Stufe, m = Chance, dass eine Abmahnung hilft,
   cl = Auffälliges beim Bewerben, ref = was der alte Vermieter sagt, z = Anzeichen je Stufe */
const PM={
 messie:{n:'Hortet alles',k:[3,8,0],b:['bad','fen'],l:5,s:3.4,m:.15,cl:['Fragt zweimal, wie groß der Keller ist','Kommt mit drei vollen Einkaufswagen'],ref:'„Nach dem Auszug brauchten wir vier Container.“',z:['Im Treppenhaus riecht es muffig','Die Wohnungstür geht nur noch halb auf','Die Wohnung ist bis zur Decke voll, es gibt Ungeziefer']},
 party:{n:'Feiert jede Nacht',k:[1,5,7],b:['fass','bad'],l:8,s:2,m:.5,cl:['Klopft beim Besichtigen prüfend an die Wände','Fragt, ob die Nachbarn schwerhörig sind'],ref:'„Die Polizei kannte die Adresse irgendwann auswendig.“',z:['Nachts wummert es durchs Haus','Im Flur liegen Flaschen, die Nachbarn schlafen kaum noch','Die Haustür ist eingetreten']},
 nomade:{n:'Zahlt nie wieder',k:[4,7,0],b:['bad'],l:2,s:2.6,m:.08,cl:['Will sofort einziehen, am liebsten heute','Bietet an, die Kaution „nächste Woche“ zu bringen'],ref:'„Netter Mensch. Auf zehn Mieten warte ich bis heute.“',z:['Die Miete kommt nicht, die Bank ist schuld','Seit Monaten kommt keine Miete, die Briefe bleiben ungeöffnet','Über Nacht verschwunden']},
 airbnb:{n:'Vermietet heimlich weiter',k:[7,1,4],b:['bad','fass'],l:6,s:2.2,m:.45,cl:['Fotografiert jedes Zimmer mit Weitwinkel','Fragt, wie weit es zum Bahnhof ist und ob man zehn Schlüssel bekommt'],ref:'„Bei uns klingelten ständig Leute mit Rollkoffern.“',z:['Jede Woche klingeln andere Leute mit Koffern','Die Wohnung steht für 140 € die Nacht im Netz','Die Stadt ermittelt wegen Zweckentfremdung']},
 bastler:{n:'Reißt Wände ein',k:[6,0,5],b:['bad','fass','heiz'],l:5,s:3,m:.5,cl:['Misst beim Besichtigen eine Wand aus und lächelt','Bringt zur Besichtigung einen Bohrhammer mit'],ref:'„Er wollte nur ein Regal aufhängen. Danach fehlte die Küche.“',z:['Aus einer Wohnung wird Bauschutt getragen','In der Wohnung fehlt eine Wand','Ein Rohr ist angebohrt, die Decke hängt durch']},
 plantage:{n:'Züchtet Hanf',k:[9,5,6],b:['heiz','fen'],l:2,s:3.6,m:0,cl:['Fragt als Erstes nach Starkstrom','Will ein Jahr im Voraus bezahlen, bar'],ref:'„Hat immer bar bezahlt. Mehr möchte ich dazu nicht sagen.“',z:['Eine Wohnung hat seit Wochen die Rollläden unten','Der Stromzähler rast, die Wände werden feucht','Kabelbrand: Im ganzen Haus ist der Strom weg']},
 hunde:{n:'Hält scharfe Hunde',k:[0,9,6],b:['fass','fen'],l:7,s:2.4,m:.4,cl:['Hat Kratzer am Arm und redet nicht darüber','Fragt, ob der Hof einen hohen Zaun hat'],ref:'„Der Briefträger kam am Ende gar nicht mehr.“',z:['Hinter einer Tür bellt es Tag und Nacht','Ein Hund ist auf ein Nachbarskind losgegangen','Türen und Treppenhaus sind zerkratzt und zerbissen']},
 streit:{n:'Klagt gegen alle',k:[3,4,8],b:['fass'],l:7,s:.6,m:0,cl:['Liest den Mietvertrag laut vor und verbessert ihn','Kennt drei Richter beim Vornamen'],ref:'„Sieben Klagen in zwei Jahren. Eine wegen einer Fußmatte.“',z:['Im Flur hängen Zettel mit neuen Hausregeln','Drei Nachbarn haben Post vom Anwalt','Jetzt klagt er auch gegen dich']},
 krypto:{n:'Schürft Kryptogeld',k:[1,7,0],b:['heiz','fen'],l:4,s:2.6,m:.4,cl:['Zählt beim Besichtigen nur die Steckdosen','Fragt, ob der Strom in der Miete drin ist'],ref:'„Im Winter brauchten die Nachbarn keine Heizung mehr.“',z:['Hinter einer Tür brummt es Tag und Nacht','Der Hausstrom hat sich verdreifacht, die Wände sind warm','Zwanzig Rechner laufen heiß, im Keller schmort der Zähler']},
 kueche:{n:'Betreibt ein geheimes Restaurant',k:[2,0,10],b:['bad','fass'],l:5,s:2.4,m:.45,cl:['Misst die Tür aus: „Passt da ein Gastroherd durch?“','Bringt zur Besichtigung zwölf Kostproben mit'],ref:'„Das beste Gulasch der Stadt. Leider im dritten Stock.“',z:['Im Treppenhaus riecht es jeden Abend nach Knoblauch','Freitags stehen vierzig Leute im Flur und warten auf einen Tisch','Das Fett hat alle Abflüsse verstopft']},
 zoo:{n:'Hält wilde Tiere',k:[8,1,5],b:['bad','fen'],l:7,s:2.6,m:.3,cl:['Fragt, ob die Badewanne auch 40 Grad aushält','Hat ein Loch im Ärmel und sagt: „Der spielt nur“'],ref:'„Der Klempner hat gekündigt. Wegen der Schlange im Rohr.“',z:['Ein Nachbar hat ein Zischen in der Wand gehört','Im Keller liegt eine Schlangenhaut, drei Meter lang','Die Python ist weg, und niemand weiß wohin']},
 koenig:{n:'Hat einen eigenen Staat ausgerufen',k:[3,6,4],b:['fass'],l:5,s:1,m:.1,cl:['Unterschreibt mit „Seine Hoheit“','Möchte wissen, ob die Wohnung „exterritorial“ ist'],ref:'„Er hat uns Einreisestempel verkauft.“',z:['An einem Balkon hängt eine selbst genähte Fahne','Im Flur steht ein Schlagbaum, Besucher brauchen ein Visum','Das Königreich zahlt keine Miete an fremde Mächte']},
 schrauber:{n:'Schraubt im Wohnzimmer an Motorrädern',k:[6,9,5],b:['fass','bad'],l:6,s:2.6,m:.5,cl:['Fragt, was der Fußboden so trägt','Hat schwarze Finger und lobt die breite Wohnungstür'],ref:'„Ölflecken im Parkett. In Form einer Harley.“',z:['Aus einer Wohnung knattert es nachts','Im Treppenhaus stehen Auspuffrohre, es riecht nach Benzin','In der Wohnung hat Benzin gebrannt']},
 perle:{n:'Guter Geist',k:[3,6,10],b:[],l:-6,s:0,m:0,cl:['Hebt beim Rausgehen Müll im Hof auf','Fragt, ob man im Garten helfen darf'],ref:'„Wenn Sie die nicht nehmen, nehme ich sie zurück!“',z:['','','']}};
const HARM=['Kommt zehn Minuten zu früh','Bringt selbst gebackenen Kuchen mit','Fragt nach dem Fahrradkeller','Hat eine Mappe mit Trennblättern','Findet alles „ganz wunderbar“','Telefoniert die halbe Besichtigung lang','Fragt, wann der Müll abgeholt wird','Redet vor allem über das Wetter'],BOES=Object.keys(PM).filter(k=>k!=='perle');
const schl=m=>!!m.x&&m.x!=='perle',ruiniert=m=>m.bd||0,zimmer=v=>v<12?'in Ordnung':v<35?'abgewohnt':v<65?'verwahrlost':'zerstört';
function seite(S,k){if(duell(S))return 0;const p=S.time<140?0:.19*(S.ruf>60?.7:S.ruf<30?1.5:1);if(chance(.09))return'perle';if(!chance(p))return 0;const L=BOES.concat(...BOES.filter(x=>PM[x].k.includes(k)).map(x=>[x,x,x]));return pick(L)}
const auffall=x=>x&&chance(.72)?pick(PM[x].cl):chance(.1)?pick(PM[pick(BOES)].cl):pick(HARM);
const aerger=h=>{let a=0;for(const m of h.mt||[])if(m.x)a+=m.x==='perle'?-6:PM[m.x].l*(m.st||0)*(m.kl?1.15:1);return a*clamp(5/Math.max(3,we(h)),.12,1)+(h.dl||[]).reduce((a,d)=>a+d.x,0)*-1};
const rufC=b=>nice(30+b.n*15),schauC=()=>80,mahnC=()=>150,klagC=(S,h)=>nice(miete(S,h)*1.1),wkC=(S,h)=>nice(miete(S,h)*6.5);
// Eine zerstörte Wohnung kann erst wieder vermietet werden, wenn sie hergerichtet ist
function wrack(S,h,m,f=1){const d=ruiniert(m)*f;if(d>=34){h.wk=(h.wk||0)+1;say(S,`${h.adr}: Die Wohnung von ${m.nm} ist ruiniert. So kann da niemand einziehen.`,'w',h.id);return 1}if(d>8)hurt(h,'bad',d*.25);return 0}
function geht(S,h,m,f){const i=h.mt.indexOf(m);if(i<0)return 0;h.mt.splice(i,1);h.n-=m.n;fx(S,'aus',h,m.n);return schl(m)?wrack(S,h,m,f):0}
const heil=m=>{m.x=0;m.st=0;m.sx=0;m.wiss=0;m.kl=0},dauer=(h,x,mon)=>{(h.dl||(h.dl=[])).push({x,t:mon*MON})},folge=(S,mon,k,h,x)=>{(S.fo||(S.fo=[])).push({t:mon*MON,k,h:h.id,x})},rest=(h,x,...aus)=>{for(const m of h.mt)if(!aus.includes(m))vt(m,x)},klagen=m=>{m.wiss=1;if(!m.kl)m.kl=2.5*MON};
function problem(S,h,dt,m,D){if(h.dl){for(const d of h.dl)d.t-=dt;h.dl=h.dl.filter(d=>d.t>0);if(!h.dl.length)h.dl=null}
 for(const e of h.mt.slice()){if(e.kl&&(e.kl-=dt)<=0){const w=geht(S,h,e,1);rest(h,6);lau(h,6);if(!w)say(S,`${h.adr}: ${e.nm} musste ausziehen. Die Nachbarn atmen auf.`,'g',h.id);continue}
  if(!e.x)continue;if(e.x==='perle'){for(const k of BK)if(h.b5[k]<80)h.b5[k]+=.3*m;continue}
  const P=PM[e.x],g=clamp(3.2/Math.max(2,we(h)),.06,1.2);e.sx=(e.sx||0)+m*(e.kl?1.4:1);e.bd=clamp(ruiniert(e)+P.s*2.4*m*(e.kl?1.5:1),0,100);for(const k of P.b)h.b5[k]=Math.max(4,h.b5[k]-P.s*g*m*(.4+(e.st||0)*.5));
  const st=e.sx<1.5?0:e.sx<4?1:e.sx<8?2:3;if(!e.wiss&&st&&S.st.hm&&chance(D.hm*.5*m)){e.wiss=1;say(S,`Der Hausmeister meldet aus ${h.adr}: ${P.n}, bei ${e.nm}.`,'w',h.id)}
  if(st>(e.st||0)){e.st=st;if(e.x==='nomade')e.r=1;if(st>1){e.wiss=1;if(!e.ef)S.nEv=Math.min(S.nEv,5)}if(st<3)say(S,`${h.adr}: ${P.z[st-1]}.`,'w',h.id);else schluss(S,h,e)}}}
// Am Anfang fallen Strafen milder aus, sonst ist das Spiel vorbei, bevor man etwas gelernt hat
const straf=(S,x)=>nice(x*(hz(S)<4?.5:1));
function schluss(S,h,m){const P=PM[m.x],de=(t,k,f)=>{if(!h.def)h.def={t,k,c:nice(we(h)*170*h.la*f+300)};fx(S,'defekt',h)};say(S,`${h.adr}: ${P.z[2]}.`,'w',h.id);
 if(m.x==='messie'){de('Ungeziefer im Haus','bad',1.3);rest(h,-14,m)}else if(m.x==='party'){de('Haustür eingetreten','fass',1);rest(h,-14,m)}else if(m.x==='nomade'){m.bd=Math.max(60,m.bd);geht(S,h,m,1)}
 else if(m.x==='airbnb'){const c=straf(S,miete(S,h)*5);pay(S,c,'Strafen');rf(S,-3);say(S,`Bußgeld für ${h.adr}: ${eur(c)}. Du hättest es wissen müssen, sagt das Amt.`,'w',h.id)}
 else if(m.x==='bastler'){de('Decke hängt durch','bad',2.2);hurt(h,'bad',18)}else if(m.x==='plantage'){de('Kabelbrand, Strom ist weg','heiz',2);hurt(h,'heiz',22);rf(S,-3)}
 else if(m.x==='hunde'){hurt(h,'fass',14);rest(h,-16,m)}else if(m.x==='streit'){klNeu(S,'streit',h,straf(S,miete(S,h)*4),m.nm)}
 else if(m.x==='krypto'){de('Zähler verschmort','heiz',1.8);pay(S,straf(S,miete(S,h)*2.5),'Reparaturen')}else if(m.x==='kueche'){de('Alle Abflüsse verstopft','bad',1.8);hurt(h,'bad',14)}else if(m.x==='zoo'){rest(h,-22,m);rf(S,-4);de('Python im Rohrsystem','bad',1.2)}else if(m.x==='koenig'){m.r=1;rest(h,-10,m)}else if(m.x==='schrauber'){de('Wohnungsbrand gelöscht','fass',2);hurt(h,'fass',18);fx(S,'feuer',h)}}
const mieter=(S,id,i)=>{const h=S.h[id];return h&&h.o==='me'?h.mt[i]:null};
function schau(S,id,i){const h=S.h[id],m=mieter(S,id,i);if(!m)return no('');if((m.gz||0)>S.time)return no('Du warst gerade erst da.');if(S.cash<schauC())return fehlt(S,schauC());pay(S,schauC(),'Verwaltung');m.gz=S.time+2*MON;m.ge=1;
 if(schl(m)){if(m.st||m.sx>.8){m.wiss=1;return ok(`Volltreffer: ${PM[m.x].n}. Die Wohnung ist ${zimmer(ruiniert(m))}.`)}return ok('Alles wirkt normal. Fast zu normal.')}
 vt(m,m.x==='perle'?-2:-9);return ok(m.x==='perle'?'Blitzblank. Es gab sogar Kaffee.':'Alles in Ordnung. Begeistert war über die Kontrolle niemand.')}
function mahn(S,id,i){const h=S.h[id],m=mieter(S,id,i);if(!m||!m.wiss||!schl(m)||m.kl)return no('');if((m.mz||0)>S.time)return no('Die letzte Abmahnung liegt noch auf dem Tisch.');if(S.cash<mahnC())return fehlt(S,mahnC());pay(S,mahnC(),'Verwaltung');m.mz=S.time+2*MON;m.ab=(m.ab||0)+1;if(chance(PM[m.x].m)){heil(m);vt(m,-12);rest(h,8,m);lau(h,6);return ok(`Es hat gewirkt. ${m.nm} hält sich ab jetzt an die Regeln.`)}vt(m,-14);return ok('Die Abmahnung hängt jetzt als Papierflieger im Hof. Vor Gericht hilft sie dir trotzdem.')}
function klage(S,id,i){const h=S.h[id],m=mieter(S,id,i);if(!m||m.kl||!(m.r&&!m.stu||schl(m)&&m.wiss))return no('Dafür brauchst du einen Grund.');const c=klagC(S,h);if(S.cash<c)return fehlt(S,c);pay(S,c,'Strafen');klagen(m);if(m.ab)m.kl*=.6;return ok(`Die Räumungsklage läuft${m.ab?'. Mit der Abmahnung geht es schneller':'. Das dauert ein paar Monate'}.`)}
function wohn(S,id){const h=S.h[id],e=frei4(S,h);if(e!==null)return no(e);if(!h.wk)return no('');const c=wkC(S,h);if(S.cash<c)return fehlt(S,c);pay(S,c,'Renovierung');h.re={k:'wo',w:'firma',t:0,z:34};fx(S,'start',h);return ok('Die Firma räumt aus und fängt von vorn an.')}
/* Entscheidungen: w = Gewicht (0 heißt: passt hier nicht) oder {a:Mieter,b:Mieter}, t = Text, o = Antworten
   [Text, Wirkung, Kosten?, Folgen [[Text,1 gut|-1 schlecht|0 offen],…]]. Die letzte Antwort gilt, wenn man nicht reagiert. x = gehört zu einem Problem-Mieter */
const AR=['Das','Die','Die','Das','Die','Die','Der','Die','Die','Der','Die','Der'],wer=m=>m.k===5?`Die ${BW[5].s}`:`${AR[m.k]} ${BW[m.k].s} ${m.nm}`;
const EA=(S,h)=>h.mt.find(m=>m.nm===S.ev.nm&&m.k===S.ev.mk),EB=(S,h)=>h.mt.find(m=>m.nm===S.ev.nn&&m.k===S.ev.mm);
const mi=(n,f=1)=>(S,h)=>nice(miete(S,h)*n*f),kl=h=>we(h)<=12,stark=(S,n)=>nice(Math.max(300,Math.min(S.cash*.5,n)));
const zwei=(h,f,q)=>{const a=h.mt.filter(f),b=h.mt.filter(m=>q(m)&&!a.includes(m));return a.length&&b.length?{a:pick(a),b:pick(b)}:0};
const lauter=(S,h,m,ok2)=>{if(chance(.5)&&m){geht(S,h,m,1);return` ${m.nm} hat gekündigt.`}return''};
const EV=[
 {x:'messie',t:(h,a)=>`${wer(a)} sammelt alles: Zeitungen, Fernseher, leere Gläser. Der Geruch zieht durchs ganze Haus. Die Nachbarn wollen, dass du handelst. ${a.nm} weint und sagt, das wird wieder.`,o:[
  ['Entrümpeln und Hilfe besorgen',(S,h)=>{const m=EA(S,h);rest(h,6,m);if(m&&chance(.72)){m.bd*=.35;heil(m);vt(m,28);rf(S,2);return'Drei Container später sieht man wieder den Boden. Die Hilfe kommt jetzt jede Woche.'}if(m){m.sx=1.6;m.st=1}return'Die Wohnung ist leer. Aber am Abend kommt schon der erste Karton zurück.'},mi(1.8),[['klappt meistens',1],['Wohnung wird gerettet',1]]],
  ['Vor Gericht auf Räumung klagen',(S,h)=>{const m=EA(S,h);if(m)klagen(m);rf(S,-3);rest(h,3,m);return'Die Klage läuft. Bis zum Urteil wird es in der Wohnung nicht besser.'},mi(1),[['Nachbarn sind erleichtert',1],['Ruf leidet',-1],['Schaden wächst weiter',-1]]],
  ['Die Nachbarn um Geduld bitten',(S,h)=>{rest(h,-14,EA(S,h));lau(h,-10);return'Geduld riecht anders, sagt der zweite Stock.'},0,[['kostet nichts',1],['alle anderen sind sauer',-1],['Ungeziefer droht',-1]]]]},
 {x:'party',t:(h,a)=>`${wer(a)} feiert vier Nächte die Woche. Die Nachbarn haben Lärm-Protokoll geführt, 31 Seiten. ${a.nm} zahlt pünktlich und sagt: „Man lebt nur einmal.“`,o:[
  ['Decken und Türen dämmen',(S,h)=>{const m=EA(S,h);if(m){heil(m);vt(m,8)}rest(h,12,m);lau(h,10);hurt(h,'fen',-8);return'Drinnen bebt es, draußen ist Ruhe. Beide Seiten bleiben.'},mi(3.2),[['alle zufrieden',1],['teuer',-1]]],
  ['Letzte Warnung, sonst Kündigung',(S,h)=>{const m=EA(S,h);if(!m)return'';if(chance(.5)){heil(m);vt(m,-20);rest(h,10,m);return'Es ist still. So still, dass man die Wut hört.'}klagen(m);vt(m,-20);rest(h,4,m);return'In der Nacht darauf kamen achtzig Leute. Die Kündigung läuft.'},()=>150,[['wirkt jedes zweite Mal',0],['sonst Auszug',0]]],
  ['Den Nachbarn weniger Miete geben',(S,h)=>{rest(h,3,EA(S,h));dauer(h,-4,5);return'Das Geld nehmen sie. Schlafen können sie trotzdem nicht.'},mi(1.2),[['verschafft Zeit',1],['Haus leidet weiter',-1]]],
  ['Nichts tun',(S,h)=>{const m=h.mt.filter(m=>m!==EA(S,h)).sort((a,b)=>(a.v??55)-(b.v??55))[0];rest(h,-16,EA(S,h));lau(h,-10);return'Die Nachbarn hängen das Protokoll jetzt in den Hausflur.'+(m?lauter(S,h,m):'')},0,[['alle anderen sind sauer',-1],['jemand könnte ausziehen',-1]]]]},
 {x:'nomade',t:(h,a)=>`Von ${a.nm} kam seit Monaten keine Miete. „Nächste Woche, ganz bestimmt.“ Eine Nachbarin hat gesehen, wie nachts Türen und Heizkörper herausgetragen wurden.`,o:[
  ['Geld geben, damit die Wohnung leer wird',(S,h)=>{const m=EA(S,h);if(m){m.bd*=.6;geht(S,h,m,1)}rest(h,3);return'Schlüssel gegen Umschlag. Es fühlt sich falsch an, aber es ist vorbei.'},mi(3),[['sofort erledigt',1],['Schaden bleibt klein',1],['teuer und ungerecht',-1]]],
  ['Räumungsklage',(S,h)=>{const m=EA(S,h);if(m)klagen(m);return'Der Anwalt macht das jede Woche. Bis zum Termin wird nichts bezahlt.'},mi(1.1),[['billiger',1],['dauert Monate',-1],['Wohnung leidet weiter',-1]]],
  ['Noch eine Chance geben',(S,h)=>{const m=EA(S,h);if(m&&chance(.14)){heil(m);m.r=0;const c=nice(miete(S,h)*4);S.cash+=c;vt(m,30);return`Unglaublich: ${eur(c)} auf einen Schlag. Es war wirklich die Bank.`}return'Die nächste Woche kommt. Die Miete nicht.'},0,[['geht fast immer schief',-1]]]]},
 {x:'airbnb',t:(h,a)=>`Du findest deine eigene Wohnung im Internet: „Gemütliches Nest, 140 € die Nacht.“ Anbieter ist ${a.nm}. Im Haus klingelt es zu jeder Uhrzeit.`,o:[
  ['Sofort verbieten',(S,h)=>{const m=EA(S,h);if(!m)return'';vt(m,-22);rest(h,9,m);if(chance(.62)){heil(m);return'Die Anzeige ist weg. Die Rollkoffer auch.'}klagen(m);return'Eine Stunde später stand die Wohnung unter anderem Namen drin. Jetzt läuft die Kündigung.'},0,[['Nachbarn sind froh',1],['klappt meistens',0]]],
  ['Mitverdienen: die Hälfte für mich',(S,h)=>{const c=nice(miete(S,h)*3.5);S.cash+=c;rest(h,-15,EA(S,h));dauer(h,-10,6);folge(S,rnd(3,6),'amt',h,c);return`${eur(c)} im Voraus. Von der Stadt darf das niemand erfahren.`},0,[['viel Geld sofort',1],['Nachbarn sind sauer',-1],['Strafe vom Amt möglich',-1]]],
  ['Dem Amt melden',(S,h)=>{const m=EA(S,h);if(m){m.bd*=.7;geht(S,h,m,1)}rf(S,3);rest(h,6);return'Das Amt war schneller als der nächste Gast. Die Wohnung ist frei.'},0,[['Ruf steigt',1],['Mieter weg, Wohnung leer',-1]]]]},
 {x:'bastler',d:1,t:(h,a)=>`${wer(a)} will aus zwei Zimmern eins machen und hat schon angefangen. Ob die Wand trägt? „Ach, die ist nur Deko.“ Der Nachbar darüber hört es knacken.`,o:[
  ['Baustopp und Statiker holen',(S,h)=>{const m=EA(S,h);if(m){m.bd*=.4;heil(m);vt(m,-6)}rest(h,8,m);return'Sie war keine Deko. Ein Stahlträger später steht das Haus wieder sicher.'},mi(2.4),[['Haus ist sicher',1],['Mieter schmollt etwas',0]]],
  ['Weitermachen lassen',(S,h)=>{const m=EA(S,h);if(chance(.42)){if(m){heil(m);m.bd=0;vt(m,20)}hurt(h,'bad',-14);hurt(h,'heiz',-8);return'Es war wirklich nur Deko. Die Wohnung ist jetzt die schönste im Haus, und das umsonst.'}hurt(h,'fass',20);hurt(h,'bad',24);rest(h,-14,m);if(!h.def)h.def={t:'Decke hängt durch',k:'bad',c:nice(we(h)*260*h.la+800)};fx(S,'defekt',h);return'Die Deko hat das Haus getragen. Jetzt hängt oben die Decke durch.'},0,[['vielleicht gratis eine Traumwohnung',1],['oder die Decke kommt runter',-1]]],
  ['Fristlos kündigen',(S,h)=>{const m=EA(S,h);if(m){vt(m,-30);klagen(m)}return'Das Klopfen geht weiter, jetzt mit mehr Schwung.'},mi(1),[['Problem bald weg',1],['Schaden wächst bis dahin',-1]]]]},
 {x:'plantage',t:(h,a)=>`Die Rollläden sind immer zu, die Wand ist warm und feucht, der Stromzähler rast. ${wer(a)} zahlt seit Monaten pünktlich und bar. Und schiebt dir jetzt einen Umschlag hin: „Für Ihre Diskretion.“`,o:[
  ['Die Polizei rufen',(S,h)=>{const m=EA(S,h);if(m){m.bd=Math.max(45,m.bd);geht(S,h,m,1)}rf(S,2);lau(h,-4);return'412 Pflanzen. Die Wohnung ist ein Tropenhaus und muss komplett neu gemacht werden.'},0,[['sauber gelöst',1],['Wohnung ist ruiniert',-1]]],
  ['„Bis Freitag ist hier alles weg“',(S,h)=>{const m=EA(S,h);if(m&&chance(.6)){m.bd*=.55;geht(S,h,m,1);return'Am Freitag ist die Wohnung leer. Es riecht noch nach Dschungel.'}if(m)folge(S,rnd(1.5,3),'razzia',h);return'Am Freitag ist nichts weg. Aber jemand hat dir die Reifen zerstochen.'},0,[['klappt meistens',1],['kann übel ausgehen',-1]]],
  ['Den Umschlag nehmen',(S,h)=>{const c=nice(miete(S,h)*7);S.cash+=c;folge(S,rnd(2.5,6),'razzia',h,1);return`${eur(c)}, in kleinen Scheinen. Ab jetzt schläfst du schlecht.`},0,[['sehr viel Geld',1],['Razzia oder Brand droht',-1],['Ruf in Gefahr',-1]]]]},
 {x:'hunde',t:(h,a,b)=>`Der Hund von ${a.nm} hat im Hof ein Kind gebissen. ${a.nm} sagt: „Der will nur spielen.“ ${b?`${wer(b)} sagt: „Der Hund geht oder wir gehen.“`:'Die Nachbarn trauen sich nicht mehr in den Hof.'}`,o:[
  ['Der Hund muss weg',(S,h)=>{const m=EA(S,h);rest(h,14,m);if(m&&chance(.55)){heil(m);vt(m,-30);return'Der Hund lebt jetzt auf dem Land. Mit dir redet dort keiner mehr.'}if(m)geht(S,h,m,1);return'Dann gehen beide, Hund und Halter. Mit einer sehr lauten Tür.'},0,[['Familien bleiben',1],['Halter könnte ausziehen',-1]]],
  ['Zaun, Maulkorb und Hundetrainer bezahlen',(S,h)=>{const m=EA(S,h);if(m){heil(m);vt(m,18)}rest(h,3,m);return'Er macht jetzt Sitz. Der Halter übrigens auch.'},mi(1.6),[['alle bleiben',1],['teuer',-1]]],
  ['Das sollen die unter sich klären',(S,h)=>{const m=EB(S,h);rest(h,-14,EA(S,h));rf(S,-3);if(m){geht(S,h,m,1);return`${m.nm} ist ausgezogen und hat es im ganzen Viertel erzählt.`}return'Der Hof gehört jetzt dem Hund.'},0,[['jemand zieht aus',-1],['Ruf leidet',-1]]]]},
 {x:'streit',t:(h,a)=>`${wer(a)} hat drei Nachbarn verklagt: wegen Schuhen im Flur, Kinderlachen und einer Fußmatte. Jetzt bist du dran, wegen „unzumutbarer Treppenhausbeleuchtung“.`,o:[
  ['Vergleich zahlen und Auszug aushandeln',(S,h)=>{const m=EA(S,h);if(m)geht(S,h,m,1);rest(h,14);lau(h,12);return'Unterschrieben. Im Haus knallt am Abend ein Sektkorken.'},mi(3.5),[['Haus atmet auf',1],['teuer',-1]]],
  ['Vor Gericht gewinnen wollen',(S,h)=>{const m=EA(S,h);if(chance(.5)){if(m){heil(m);vt(m,-10)}rest(h,10,m);return'Die Richterin hat gelacht. Klage abgewiesen, seitdem ist Ruhe.'}const c=straf(S,miete(S,h)*4);pay(S,c,'Strafen');return`Verloren. Die Lampe war wirklich zu dunkel. Das macht ${eur(c)}.`},()=>300,[['jedes zweite Mal gewonnen',0],['verlieren wird teuer',-1]]],
  ['Eine Wohnung in einem anderen Haus anbieten',(S,h)=>{const m=EA(S,h),z=mine(S).find(x=>x!==h&&frei(x));if(!m||!z)return'Du hast gerade nichts anderes frei. Die Klage läuft weiter.';h.mt.splice(h.mt.indexOf(m),1);h.n-=m.n;m.sx=0;m.st=0;m.ef=0;m.wiss=1;z.mt.push(m);z.n+=m.n;fx(S,'ein',z,1);rest(h,12);return`Umgezogen nach ${z.adr}. Die Nachbarn dort wissen noch nichts von ihrem Glück.`},mi(.8),[['hier ist Ruhe',1],['das andere Haus hat jetzt den Ärger',-1]]],
  ['Aussitzen',(S,h)=>{rest(h,-12,EA(S,h));return'Es kommt ein zweiter Brief. Dann ein dritter.'},0,[['Nachbarn sind genervt',-1]]]]},
 // Zwei Mieter, ein Streit: einem tut man weh
 {w:(S,h)=>zwei(h,m=>[4,3,9].includes(m.k),m=>[2,10,0].includes(m.k)),g:3,t:(h,a,b)=>`${wer(a)} arbeitet nachts und schläft tags. ${wer(b)} hat Kinder, die tagsüber toben. Beide sagen: „Entweder die oder ich.“`,o:[
  ['Trittschall-Boden einbauen',(S,h)=>{for(const m of[EA(S,h),EB(S,h)])if(m)vt(m,16);lau(h,6);return'Oben tobt es, unten schnarcht es. Beide grüßen sich wieder.'},mi(2.2),[['beide bleiben',1],['teuer',-1]]],
  ['Den Kindern recht geben',(S,h)=>{const a=EA(S,h),b=EB(S,h);if(b)vt(b,18);if(a)vt(a,-32);rf(S,1);return'Kinderlachen ist kein Lärm.'+lauter(S,h,a)},0,[['die Familie bleibt lange',1],['der andere könnte gehen',-1]]],
  ['Auf Mittagsruhe bestehen',(S,h)=>{const a=EA(S,h),b=EB(S,h);if(a)vt(a,18);if(b)vt(b,-30);rf(S,-1.5);return'Von eins bis fünf ist jetzt Ruhe. Auf dem Spielplatz erzählt man sich davon.'+lauter(S,h,b)},0,[['der Schichtarbeiter bleibt',1],['die Familie könnte gehen',-1]]],
  ['Raushalten',(S,h)=>{for(const m of[EA(S,h),EB(S,h)])if(m)vt(m,-14);lau(h,-8);return'Jetzt streiten sie nicht mehr miteinander, sondern gemeinsam über dich.'},0,[['beide sind enttäuscht',-1]]]]},
 {d:0,w:(S,h)=>zwei(h,m=>[3,8,10].includes(m.k)&&!m.x,m=>m.k>=0),g:2.4,t:(h,a)=>`${wer(a)} wohnt seit 34 Jahren hier und zahlt nur die Hälfte. Eine Ärztin würde sofort das Doppelte zahlen. Dein Anwalt sagt, Eigenbedarf ginge schon irgendwie durch.`,o:[
  ['Alles bleibt, wie es ist',(S,h)=>{const m=EA(S,h);if(m)vt(m,14);rest(h,4,m);rf(S,2);return'Am nächsten Tag steht ein Marmorkuchen vor deiner Tür. Das ganze Haus weiß Bescheid.'},0,[['Ruf und Vertrauen steigen',1],['du verzichtest auf Geld',-1]]],
  ['Freiwilligen Umzug gut bezahlen',(S,h)=>{const m=EA(S,h);if(m&&chance(.6)){m.k=4;m.nm=pick(NAM);m.r=0;m.x=0;m.v=55;dauer(h,-3,4);return'Die neue Wohnung hat einen Aufzug. Alle können damit leben, auch die Ärztin.'}if(m)vt(m,-12);return'„Hier trägt man mich mit den Füßen zuerst raus.“ Das Geld für den Anwalt ist weg.'},mi(2),[['klappt meistens',0],['danach mehr Miete',1]]],
  ['Eigenbedarf vortäuschen',(S,h)=>{const m=EA(S,h);if(m){m.k=4;m.nm=pick(NAM);m.r=0;m.x=0;m.v=50}rest(h,-20,m);rf(S,-6);folge(S,rnd(3,7),'eigen',h);return'Die Ärztin zieht ein. Die Nachbarn schauen weg, wenn du kommst.'},()=>300,[['dauerhaft mehr Miete',1],['Ruf bricht ein',-1],['kann auffliegen',-1]]]]},
 {w:(S,h)=>h.b5.heiz<72&&h.n?1:0,g:2.2,t:h=>`Der Schornsteinfeger misst in ${h.adr} zu viel Kohlenmonoxid. Er sagt: „Entweder abschalten, oder ich habe das hier nie gesehen.“`,o:[
  ['Abschalten und neue Heizung einbauen',(S,h)=>{h.b5.heiz=96;zus(h);lau(h,-4);rf(S,1.5);return'Eine kalte Woche mit Decken, dann läuft die neue Heizung.'},(S,h)=>nice(btC(S,h,'heiz','firma')*1.1),[['sicher',1],['viel Geld auf einmal',-1]]],
  ['Abschalten und Elektroöfen verteilen',(S,h)=>{lau(h,-12);dauer(h,-12,5);return'Es ist sicher, aber alle sitzen mit Schal am Tisch.'},mi(.8),[['sicher und billig',1],['monatelang schlechte Laune',-1]]],
  ['„Das haben Sie nie gesehen“',(S,h)=>{folge(S,rnd(1.5,4),'gas',h);return'Er schreibt etwas in sein Heft. Du weißt nicht, was.'},0,[['kostet nichts',1],['Menschen in Gefahr',-1]]]]},
 {w:(S,h)=>h.n&&!h.wk&&S.time>300?1:0,g:1.6,t:h=>`Hinter einer Wand in ${h.adr} tropft es. Der Klempner sagt: „Ich kann flicken. Oder wir machen die Wände auf und tauschen alle Rohre. Drei Monate Dreck.“`,o:[
  ['Alle Rohre tauschen',(S,h)=>{hurt(h,'bad',-22);lau(h,-8);dauer(h,-9,3);return'Drei Monate Staub. Danach Ruhe für zwanzig Jahre.'},mi(3,1),[['Problem gelöst, Bäder besser',1],['drei Monate Lärm für alle',-1]]],
  ['Nur flicken',(S,h)=>{if(chance(.55))folge(S,rnd(2,6),'rohr',h);return'Es tropft nicht mehr. Jedenfalls nicht hier.'},mi(.4),[['billig und leise',1],['kann platzen',-1]]],
  ['Eimer drunter',(S,h)=>{hurt(h,'bad',8);folge(S,rnd(1,3),'rohr',h);return'Der Eimer ist aus Tante Hildes Nachlass.'},0,[['das platzt bestimmt',-1]]]]},
 {w:(S,h)=>h.ma.includes('asbest')||h.b5.bad<60&&S.time>400?1:0,g:1.4,t:h=>`Beim Bohren in ${h.adr} kommt grauer Staub aus dem Boden. Der Handwerker nimmt die Mütze ab: „Das ist Asbest. Wenn ich das melde, wird es teuer. Ich habe aber nichts gesagt.“`,o:[
  ['Melden und sanieren',(S,h)=>{h.ma=h.ma.filter(k=>k!=='asbest');if(h.mb)delete h.mb.asbest;hurt(h,'bad',-20);dauer(h,-6,2);rf(S,3);rest(h,6);return'Männer in weißen Anzügen gehen ein und aus. Die Mieter danken dir, dass du ehrlich warst.'},mi(4),[['Ruf und Vertrauen steigen',1],['sehr teuer',-1]]],
  ['Teppich drüber, Mund zu',(S,h)=>{folge(S,rnd(3,8),'asbest',h);return'Der Teppich ist schön. Der Handwerker schaut dich nicht mehr an.'},()=>200,[['fast umsonst',1],['fliegt es auf, wird es bitter',-1]]]]},
 {w:(S,h)=>h.n>1?1:0,g:1.8,t:h=>`In ${h.adr} wurde eingebrochen, zwei Wohnungen sind ausgeräumt. Die Mieter haben Angst und wollen, dass etwas passiert.`,o:[
  ['Sichere Türen und Schlösser für alle',(S,h)=>{hurt(h,'fen',-10);rest(h,10);lau(h,8);return'Die neue Haustür wiegt so viel wie ein Pony. Alle schlafen wieder.'},mi(1.5),[['alle fühlen sich sicher',1],['teuer',-1]]],
  ['Kamera im Treppenhaus',(S,h)=>{for(const m of h.mt)vt(m,[3,2,8].includes(m.k)?10:[1,5,7].includes(m.k)?-16:0);return'Die Älteren sind froh. Die Jüngeren haben die Kamera mit einer Socke verhängt.'},()=>260,[['Rentner und Familien froh',1],['WGs und Bands fühlen sich überwacht',-1]]],
  ['„Passt halt besser auf“',(S,h)=>{rest(h,-9);lau(h,-8);if(chance(.45))folge(S,rnd(1,3),'einbruch',h);return'Jemand hat „Danke für nichts“ an deine Bürotür geschrieben.'},0,[['kostet nichts',1],['alle enttäuscht',-1],['sie könnten wiederkommen',-1]]]]},
 {w:(S,h)=>['mfh','block','loft','terr','alt','hoch','turm'].includes(h.t)?1:0,g:1.6,t:h=>`Eine Shisha-Bar will das Erdgeschoss von ${h.adr} mieten. Sie zahlt ein halbes Jahr im Voraus. Die Mieter darüber haben schon eine Unterschriftenliste.`,o:[
  ['Lieber den Buchladen, der weniger zahlt',(S,h)=>{const c=nice(miete(S,h)*1.4);S.cash+=c;rest(h,5);lau(h,6);dauer(h,5,8);return`${eur(c)} im Voraus und jeden Donnerstag eine Lesung.`},0,[['etwas Geld',1],['Haus freut sich',1]]],
  ['Die Bar bekommt den Laden',(S,h)=>{const c=nice(miete(S,h)*6);S.cash+=c;dauer(h,-13,8);for(const m of h.mt)vt(m,BW[m.k].k>0?6:-14);return`${eur(c)} sind da. Der Rauch auch.`},0,[['viel Geld',1],['ruhige Mieter sauer',-1],['hält lange an',-1]]],
  ['Der Laden bleibt leer',(S,h)=>{lau(h,2);return'Im Schaufenster steht jetzt ein Gummibaum.'},0,[['nichts verdient',0]]]]},
 {d:1,w:(S,h)=>h.n&&S.time>250?1:0,g:1.8,t:h=>`Die Heizkosten in ${h.adr} haben sich verdoppelt. Jemand muss die Nachzahlung tragen.`,o:[
  ['Halbe-halbe',(S,h)=>{rest(h,2);return'„Fair“, sagt das Haus. Das hörst du nicht oft.'},(S,h)=>nice(miete(S,h)*h.n*.35),[['alle können damit leben',1],['kostet dich etwas',-1]]],
  ['Alles auf die Mieter umlegen',(S,h)=>{let n=0;for(const m of h.mt){vt(m,-13);if(!m.r&&[1,3,10,2].includes(m.k)&&chance(.3)){m.r=1;n++}}lau(h,-8);return n?`${n>1?n+' Parteien können':'Eine Partei kann'} das nicht bezahlen und ${n>1?'zahlen':'zahlt'} jetzt nur noch unregelmäßig.`:'Alle zahlen. Zähneknirschend, aber sie zahlen.'},0,[['kostet dich nichts',1],['ärmere Mieter geraten in Rückstand',-1]]],
  ['Ich übernehme alles',(S,h)=>{rest(h,16);lau(h,12);rf(S,2);return'Im Treppenhaus hängt ein Foto von dir. Mit Heiligenschein.'},(S,h)=>nice(miete(S,h)*h.n*.75),[['alle lieben dich',1],['sehr teuer',-1]]]]},
 {w:(S,h)=>h.n>2&&(h.q>0||h.l<56)?{a:pick(h.mt)}:0,g:2,t:(h,a)=>`${wer(a)} hat eine Mietergemeinschaft gegründet. Fast alle in ${h.adr} haben unterschrieben: weniger Miete oder sie zahlen gar nicht mehr.`,o:[
  ['Verhandeln: Miete eine Stufe runter',(S,h)=>{h.q=Math.max(-2,h.q-1);rest(h,12);lau(h,14);return'Handschlag im Treppenhaus. Der Protest wird zum Hausflohmarkt.'},0,[['Frieden im Haus',1],['dauerhaft weniger Miete',-1]]],
  ['Den Anführer mit einem Vorteil locken',(S,h)=>{const m=EA(S,h);if(chance(.55)){if(m)vt(m,20);return`${m?m.nm:'Der Anführer'} findet die Miete plötzlich angemessen. Die Gruppe zerfällt.`}rest(h,-18,m);rf(S,-4);return'Er hat dein Angebot vorgelesen. Vor allen. Mit Betonung.'},mi(1),[['klappt etwa jedes zweite Mal',0],['fliegt es auf, sind alle sauer',-1]]],
  ['Dem Anführer kündigen',(S,h)=>{const m=EA(S,h);if(m)geht(S,h,m,1);rest(h,-22);rf(S,-5);lau(h,-12);return'Der Anführer ist weg. Jetzt haben sie einen Märtyrer.'},mi(1.2),[['schnell',1],['Haus kocht, Streik droht',-1]]],
  ['Ignorieren',(S,h)=>{rest(h,-10);lau(h,-14);return'Sie haben sich T-Shirts drucken lassen.'},0,[['Streik droht',-1]]]]},
 {w:(S,h)=>frei(h)&&S.time>260?1:0,g:2,t:h=>`Eine Familie steht mit Koffern vor ${h.adr}. Die alte Wohnung ist weg, morgen schlafen sie im Auto. Unterlagen haben sie keine.`,o:[
  ['Heute noch einziehen lassen',(S,h)=>{const b={k:pick([2,10,0]),n:1,r:chance(.25)?1:0,nm:pick(NAM),v:82,x:chance(.2)?pick(BOES):chance(.35)?'perle':0};rein(h,b);if(!frei(h)){h.bw=null;h.ad=0}fx(S,'ein',h,1);S.z.ein++;rf(S,4);return`Um acht brennt Licht in der Wohnung. Familie ${b.nm} vergisst dir das nie. Hoffentlich im Guten.`},0,[['Ruf steigt',1],['du weißt nichts über sie',0]]],
  ['Eine Pension für zwei Wochen bezahlen',(S,h)=>{rf(S,2);return'Sie haben Zeit gewonnen und bald etwas gefunden. Es kam eine Karte.'},mi(.9),[['anständig, ohne Risiko',1],['kostet Geld',-1]]],
  ['„Ohne Unterlagen geht es nicht“',(S,h)=>{rf(S,-2.5);lau(h,-3);return'Ein Nachbar hat alles gesehen. Er sagt nichts.'},0,[['kein Risiko',1],['Ruf leidet',-1]]]]},
 {w:(S,h)=>h.n&&S.time>200?{a:pick(h.mt)}:0,g:1.5,t:(h,a)=>`${wer(a)} ist im dunklen Treppenhaus gestürzt, Bein gebrochen. Dass die Lampe kaputt ist, hatte man dir zweimal geschrieben.`,o:[
  ['Entschuldigen und Schmerzensgeld zahlen',(S,h)=>{const m=EA(S,h);if(m)vt(m,16);rest(h,4,m);return'Der Gips hat jetzt deine Unterschrift. Und die Lampe geht.'},mi(1.6),[['Sache erledigt',1],['teuer',-1]]],
  ['Die Lampe schnell reparieren und schweigen',(S,h)=>{const m=EA(S,h);if(m)vt(m,-14);if(chance(.6))folge(S,rnd(1.5,3.5),'sturz',h);return'Das Licht ist an. Irgendwer hat aber ein Foto von gestern.'},()=>60,[['billig',1],['Klage möglich',-1]]],
  ['„Selbst schuld“ sagen',(S,h)=>{const m=EA(S,h);if(m)vt(m,-34);rest(h,-8,m);rf(S,-3);folge(S,rnd(1,2.5),'sturz',h);return'Der Satz steht am nächsten Tag in der Zeitung.'},0,[['Klage ziemlich sicher',-1],['Ruf leidet',-1]]]]},
 {w:(S,h)=>h.n>3?1:0,g:1.5,t:h=>`Die Feuerwehr prüft ${h.adr}: Es fehlt ein zweiter Fluchtweg. Ohne den dürfen die oberen Wohnungen nicht bewohnt sein.`,o:[
  ['Fluchttreppe bauen',(S,h)=>{rf(S,1.5);lau(h,4);hurt(h,'fass',-8);return'Stahl, Zickzack, sicher. Die Raucher haben auch schon einen Platz.'},(S,h)=>nice(miete(S,h)*(3+we(h)*.35)),[['alle bleiben, alle sicher',1],['teuer',-1]]],
  ['Die oberen Mieter ausziehen lassen',(S,h)=>{const n=Math.max(1,Math.round(h.n*.25));let k=n;while(k>0&&h.mt.length){const m=h.mt[h.mt.length-1],x=Math.min(m.n,k);weg(S,h,m,x);k-=x}rf(S,-3);rest(h,-8);return`${n>1?n+' Wohnungen sind':'Eine Wohnung ist'} geräumt. Kartons stehen im Regen.`},mi(.5),[['billiger',1],['Mieter verlieren ihr Zuhause',-1]]],
  ['Um Aufschub bitten und hoffen',(S,h)=>{if(chance(.4))folge(S,rnd(2,7),'brand',h);return'Drei Monate Aufschub. Hoffentlich lässt niemand eine Kerze brennen.'},0,[['kostet nichts',1],['bei Feuer eine Katastrophe',-1]]]]},
 {w:(S,h)=>h.b5.dach<85?1:0,g:1.2,t:h=>`Sturm! In ${h.adr} fliegen die Dachziegel, einer ist im Auto eines Mieters gelandet.`,o:[
  ['Dachdecker im Notdienst',(S,h)=>{hurt(h,'dach',-10);lau(h,5);return'Der Dachdecker war schneller als der Regen.'},(S,h)=>S.pj.vers?0:nice(miete(S,h)*(1+we(h)*.12)),[['Dach bleibt heil',1]]],
  ['Plane drüber',(S,h)=>{hurt(h,'dach',42);hurt(h,'bad',8);lau(h,-8);return'Die Plane ist jetzt drei Straßen weiter.'},0,[['Dach leidet stark',-1],['es regnet rein',-1]]]]},
 {w:(S,h)=>Math.min(h.b5.dach,h.b5.fass)<75?1:0,g:1.2,t:h=>`Ein Bautrupp ohne Firmennamen hält vor ${h.adr}: „Dach und Fassade, halber Preis. Bar, ohne Rechnung.“ Zwei der Männer sehen aus, als hätten sie seit Tagen nicht geschlafen.`,o:[
  ['Wegschicken und beim Zoll anrufen',S=>{rf(S,1.5);return'Der Zoll war schnell da. Die Männer bekommen jetzt ihren Lohn.'},0,[['anständig',1],['Dach bleibt, wie es ist',0]]],
  ['Machen lassen',(S,h)=>{if(chance(.5)){hurt(h,'dach',-45);hurt(h,'fass',-45);if(chance(.35))folge(S,rnd(1,4),'zoll',h);return'Sie konnten wirklich etwas. Hoffentlich fragt keiner nach der Rechnung.'}hurt(h,'dach',18);hurt(h,'fass',14);return'Beim ersten Regen läuft die Farbe die Straße hinunter.'},(S,h)=>nice(btC(S,h,'dach','firma')*.55),[['halber Preis',1],['Pfusch möglich',-1],['Zoll könnte kommen',-1]]]].reverse()},
 {w:(S,h)=>S.lv>1&&h.n>1?1:0,g:1.2,t:h=>`${FIRM[pick(Object.keys(FIRM))].n} wirbt in ${h.adr} mit Umzugsgeld um deine Mieter.`,o:[
  ['Gegenhalten: ein Monat mietfrei',(S,h)=>{rest(h,12);lau(h,8);return'Keiner packt. Ein paar Umzugskartons liegen im Altpapier.'},(S,h)=>nice(miete(S,h)*h.n*.6),[['alle bleiben',1],['teuer',-1]]],
  ['Auf die gute Laune vertrauen',(S,h)=>{if(h.l<66&&h.mt.length){const m=h.mt.slice().sort((a,b)=>(a.v??55)-(b.v??55))[0];weg(S,h,m,Math.max(1,Math.ceil(m.n*.4)));return'Ein Teil der Mieter ist dem Geld gefolgt.'}return'Keiner geht. So schlimm kann es bei dir nicht sein.'},0,[['bei zufriedenen Mietern sicher',0]]]]},
 {w:S=>hz(S)>2?1:0,g:1,t:()=>'Die Zeitung schreibt über Vermieter in der Stadt. Eine Reporterin will deine Häuser von innen sehen und mit den Mietern sprechen.',o:[
  ['Alle Türen öffnen',S=>{const L=mine(S).filter(h=>woh(h)&&h.n),x=L.reduce((a,h)=>a+h.l,0)/Math.max(1,L.length),p=L.some(h=>h.wk||h.mt.some(m=>schl(m)&&m.st>1));S.ruf=clamp(S.ruf+(p?-7:x>58?8:x>46?0:-8),0,100);return p?'Sie hat ausgerechnet die schlimmste Wohnung fotografiert. Titelseite.':x>58?'Schlagzeile: „Es geht auch anständig.“':x>46?'Ein netter Artikel auf Seite zwölf.':'Schlagzeile: „Bröckelnde Rendite.“'},0,[['gut bei zufriedenen Mietern',0],['schlimm bei Problemhäusern',-1]]],
  ['Nur das beste Haus zeigen',S=>{if(chance(.65)){rf(S,3);return'Schöne Fotos, freundlicher Text.'}rf(S,-4);return'Sie hat trotzdem bei den anderen geklingelt. „Was hat er zu verbergen?“'},0,[['klappt meistens',0]]],
  ['Absagen',S=>{rf(S,-1);return'Der Artikel erscheint ohne dich. Dein Name steht unter „wollte sich nicht äußern“.'},0,[['Ruf leidet etwas',-1]]]]}];
// Was Wochen später daraus wird
const FOLGE={
 amt:(S,h,x)=>{if(chance(.6)){const c=straf(S,x*2.2);pay(S,c,'Strafen');rf(S,-5);return`Das Amt hat die Ferienwohnung in ${h.adr} gefunden. Strafe: ${eur(c)}`}return 0},
 razzia:(S,h,x)=>{const m=h.mt.find(m=>m.x==='plantage');if(!m)return 0;if(chance(.65)){m.bd=Math.max(60,m.bd);geht(S,h,m,1);const c=straf(S,miete(S,h)*(x?9:2));pay(S,c,'Strafen');rf(S,x?-12:-3);return`Razzia in ${h.adr}!${x?' Der Umschlag ist aufgeflogen.':''} Strafe: ${eur(c)}`}for(const k of BK)hurt(h,k,28);m.bd=90;geht(S,h,m,1);fx(S,'feuer',h);rf(S,-5);return`Die Lampen in ${h.adr} haben Feuer gefangen. Die halbe Etage ist ausgebrannt`},
 eigen:(S,h)=>{if(chance(.6)){rf(S,-3);klNeu(S,'eigen',h,straf(S,miete(S,h)*8));return`Der vorgetäuschte Eigenbedarf in ${h.adr} ist aufgeflogen. Es kommt zur Klage`}return 0},
 gas:(S,h)=>{if(h.b5.heiz>=80)return 0;if(chance(.6)){rf(S,-14);rest(h,-30);lau(h,-25);const m=h.mt[0];if(m)weg(S,h,m,Math.max(1,Math.ceil(m.n*.4)));const c=straf(S,miete(S,h)*5);pay(S,c,'Strafen');if(!h.def)h.def={t:'Heizung gesperrt',k:'heiz',c:nice(we(h)*300*h.la+500)};fx(S,'defekt',h);return`Gasalarm in ${h.adr}, vier Mieter im Krankenhaus. Alle leben. Strafe: ${eur(c)}`}return 0},
 rohr:(S,h)=>{if(h.b5.bad>=92)return 0;hurt(h,'bad',26);hurt(h,'fass',8);rest(h,-12);if(!h.def)h.def={t:'Rohr geplatzt',k:'bad',c:nice(we(h)*340*h.la+400)};fx(S,'defekt',h);return`In ${h.adr} ist das geflickte Rohr geplatzt, das Wasser läuft durch alle Stockwerke`},
 asbest:(S,h)=>{if(chance(.5)){const c=straf(S,miete(S,h)*9);pay(S,c,'Strafen');rf(S,-9);rest(h,-24);return`Der Asbest in ${h.adr} ist aufgeflogen. Sanierung und Strafe: ${eur(c)}`}return 0},
 einbruch:(S,h)=>{rest(h,-14);lau(h,-10);const m=h.mt.length&&pick(h.mt);if(m&&chance(.5))weg(S,h,m,1);return`Die Einbrecher waren wieder in ${h.adr}`},
 sturz:(S,h)=>{klNeu(S,'sturz',h,straf(S,miete(S,h)*6));return`Wegen des Treppensturzes in ${h.adr} wirst du verklagt`},
 zoll:(S,h)=>{const c=straf(S,btC(S,h,'dach','firma')*.9);pay(S,c,'Strafen');rf(S,-4);return`Der Zoll fragt nach der Baustelle in ${h.adr}. Schwarzarbeit: ${eur(c)}`},
 brand:(S,h)=>{for(const k of BK)hurt(h,k,30);fx(S,'feuer',h);rf(S,-12);const c=straf(S,miete(S,h)*8);pay(S,c,'Strafen');return`Feuer in ${h.adr}, und der Fluchtweg fehlte. Zum Glück hatte die Feuerwehr lange Leitern. Strafe: ${eur(c)}`}};
function folgen(S,dt){if(!S.fo||!S.fo.length)return;for(const f of S.fo)f.t-=dt;for(const f of S.fo.filter(f=>f.t<=0)){S.fo=S.fo.filter(x=>x!==f);const h=S.h[f.h];if(h.o!=='me'||!bereit(h))continue;const t=FOLGE[f.k](S,h,f.x);if(t)say(S,t+'.','w',h.id)}}
// Problem-Mieter gehen vor, sonst entscheidet das Gewicht
function neuEv(S){const hs=mine(S).filter(h=>bereit(h)&&h.n&&!h.job);if(!hs.length){S.nEv=20;return}const start=(k,h,a,b)=>{S.lEv=k;S.ev={k,h:h.id,t:80,nm:a?a.nm:null,mk:a?a.k:null,nn:b&&b.nm,mm:b&&b.k};S.ev.tx=EV[k].t(h,a,b);S.feed++};
 for(const h of hs)for(const m of h.mt)if(schl(m)&&m.st>1&&!m.ef&&!m.kl){m.ef=1;const b=h.mt.filter(x=>x!==m).sort((a,b)=>([2,10].includes(b.k)?1:0)-([2,10].includes(a.k)?1:0))[0];return start(EV.findIndex(e=>e.x===m.x),h,m,b)}
 const L=[];for(let i=0;i<4;i++){const h=pick(hs);EV.forEach((e,k)=>{if(e.x||e.b||k===S.lEv||(S.gEv||[]).includes(k))return;const w=e.w(S,h);if(w)L.push([k,h,w,e.g/(1+3*((S.eg||{})[k]||0))])})}if(!L.length){S.nEv=25;return}let s=rnd(0,L.reduce((a,l)=>a+l[3],0));for(const[k,h,w,g]of L)if((s-=g)<=0){S.gEv=[k,...(S.gEv||[])].slice(0,10);(S.eg||(S.eg={}))[k]=(S.eg[k]||0)+1;return start(k,h,w.a,w.b)}}
const WELT=[{k:'zins',n:'Zinsschock',d:'Kredite kosten gerade doppelt so viel.',z:120,lv:3},{k:'bau',n:'Baustoffkrise',d:'Bauen und Renovieren ist gerade teuer.',z:110,lv:2},{k:'zuzug',n:'Die Stadt ist beliebt',d:'Viele Leute suchen eine Wohnung. Gute Zeit für höhere Mieten.',z:120,lv:1},{k:'flaute',n:'Wohnungsflaute',d:'Wenige suchen gerade. Halte deine Mieter bei Laune.',z:110,lv:3},{k:'crash',n:'Preissturz',d:'Häuser sind gerade billig. Wer Geld hat, kauft jetzt.',z:120,lv:2}];
function decide(S,i,frist){const e=S.ev;if(!e)return no('');const E=EV[e.k],o=E.o[i],h=S.h[e.h];if(!o)return no('');const c=o[2]?o[2](S,h):0;if(c>0&&S.cash<c&&!frist)return fehlt(S,c);if(c)pay(S,c,'Ereignisse');const m=o[1](S,h);if(h)h.l=clamp(h.l,0,100);S.ev=null;S.nEv=E.b?Math.max(S.nEv,45):rnd(120,215)*(duell(S)?1.9:hz(S)<3?1.35:1)*(S.pj.anwalt?1.5:1);return ok(m)}


/* ---------- Büroleute: nehmen den Bürokram ab, kosten Lohn und machen ab und zu Mist ---------- */
/* S.bu[rolle] = {nm,ch,er,l,s,f,vw,ac,ab,z,kl,re}: ch = Charakter (verdeckt), er = Erfahrung 1–3, l = Lohnfaktor, s = Stimmung,
   vw = Abmahnungen, ac = passt bis dann besser auf, z = erledigte Sachen, kl = heimlich genommen, re = Regeln. S.bl = Bürotagebuch */
const BUE={
 sk:{n:'Bürohilfe',lv:2,w:520,i:'chat',d:'Beantwortet die alltäglichen Nachrichten. Nur Spannendes landet bei dir',re:{gz:['Großzügig antworten','Hilft gern, das kostet mal etwas']}},
 bh:{n:'Buchhaltung',lv:2,w:680,i:'zahlen',d:'Treibt offene Mieten ein und spart 6 % der Hauskosten',re:{mi:['Mieten selbst anpassen','Hebt und senkt sie nach der Laune im Haus'],ti:['Schulden tilgen','Zahlt Kredite ab, wenn genug Geld da ist']}},
 vw:{n:'Verwaltung',lv:2,w:900,i:'schl',d:'Prüft Bewerber, schaut in auffällige Wohnungen und mahnt ab',re:{kg:['Darf Räumungen einreichen','Auch ohne dich zu fragen'],wo:['Ruinierte Wohnungen richten','Sobald genug Geld da ist']}}};
const CHA={
 gold:{n:'Ein Goldstück',e:.35,g:.6,cl:['Kommt zehn Minuten zu früh und hat drei gute Fragen','Hat vorher deine Häuser angeschaut und einen Rechenfehler gefunden'],ref:'„Wenn Sie sie nicht nehmen, nehme ich sie zurück.“'},
 fleiss:{n:'Fleißig und genau',e:.7,g:1.5,cl:['Schreibt beim Gespräch alles mit','Fragt, ob man auch samstags darf'],ref:'„Immer pünktlich. Hat sogar unseren Kalender sortiert.“'},
 nett:{n:'Herzensgut',e:1,g:1.5,cl:['Hat Kekse dabei und kennt danach alle Namen','Lobt deine Topfpflanze'],ref:'„Alle haben sie gemocht. Vielleicht ein bisschen zu weich.“'},
 schussel:{n:'Schusselig',e:2.2,g:1.6,cl:['Hat den Lebenslauf von jemand anderem dabei','Kommt am richtigen Tag, nur eine Woche zu spät','Stößt beim Händeschütteln den Kaffee um'],ref:'„Ein lieber Mensch. Bitte nie ans Faxgerät lassen.“'},
 ruppig:{n:'Ruppig',e:1.1,g:1.3,cl:['Sagt „Mieter muss man erziehen“','Unterbricht dich viermal'],ref:'„Fachlich gut. Menschlich hatten wir danach viel Ruhe im Haus.“'},
 lang:{n:'Lange Finger',e:.9,g:1.2,cl:['Fragt sehr genau, wer eigentlich die Kasse prüft','Fährt ein teureres Auto als du','Möchte „Vorschüsse lieber selbst verwalten“'],ref:'„Dazu darf ich auf Rat meines Anwalts nichts sagen.“'}};
const VN='Anna Miriam Selin Greta Lena Vera Rosa Dilara Nora Klara Ute Jonas Paul Emre Tobias Milan Felix Oskar Ivan Samir'.split(' '),MU=['gold','fleiss','nett','schussel','ruppig','lang'];
const wbu=(S,r)=>Object.hasOwn(BUE,r)?(S.bu||{})[r]:null;
const bL=(S,r)=>{const e=(S.bu||{})[r];return nice(BUE[r].w*(1+units(S)/45)*(e?e.l:1))},bLohn=S=>Object.keys(S.bu||{}).reduce((a,r)=>a+bL(S,r),0),bA=S=>nice(180*S.lv*S.lv),bZ=()=>60;
const blog=(S,r,t)=>{const L=S.bl||(S.bl=[]);L.unshift([r,t,Math.round(S.time)]);if(L.length>14)L.length=14;const e=S.bu[r];if(e)e.z++};
// Stelle ausschreiben: drei Leute kommen zum Gespräch, jeder mit einem kleinen Hinweis
function stelle(S,r){const B=Object.hasOwn(BUE,r)&&BUE[r];if(!B||S.lv<B.lv||(S.bu||{})[r])return no('');if(S.bk&&S.bk.r===r)return no('');const c=bA(S);if(S.cash<c)return fehlt(S,c);pay(S,c,'Personal');const N=VN.slice().sort(()=>Math.random()-.5),L=[];while(L.length<3){let s=rnd(0,MU.reduce((a,k)=>a+CHA[k].g,0)),ch='fleiss';for(const k of MU)if((s-=CHA[k].g)<=0){ch=k;break}if(L.some(x=>x.ch===ch))continue;const er=ri(1,3);L.push({nm:N[L.length]+' '+pick(NAM),k:VN.indexOf(N[L.length])<11?pick([4,7,8]):pick([6,9]),ch,er,l:+(.78+er*.13+rnd(-.08,.1)).toFixed(2),cl:pick(CHA[ch].cl),chk:0})}S.bk={r,L};return ok('Drei Leute sitzen im Flur.')}
function zeugnis(S,i){const b=S.bk&&S.bk.L[i];if(!b||b.chk)return no('');if(S.cash<bZ())return fehlt(S,bZ());pay(S,bZ(),'Personal');b.chk=1;b.ref=CHA[b.ch].ref;return ok('')}
function einst(S,i){const K=S.bk,b=K&&K.L[i];if(!b)return no('');(S.bu||(S.bu={}))[K.r]={nm:b.nm,k:b.k,ch:b.ch,er:b.er,l:b.l,s:70,vw:0,ac:0,ab:S.time,z:0,kl:0,gz:0,re:K.r==='sk'?{gz:1}:K.r==='vw'?{wo:1}:{}};S.bk=null;S.z.bue=(S.z.bue||0)+1;blog(S,K.r,`${b.nm} hat den ersten Arbeitstag.`);if(K.r==='sk')for(const p of S.post.filter(p=>p.th&&!p.wer))leicht(S,p);return ok(`${b.nm} fängt an.`)}
function keiner(S){S.bk=null;return ok('Alle drei gehen wieder nach Hause.')}
function kuend(S,r){const e=wbu(S,r);if(!e)return no('');delete S.bu[r];if(!e.vw&&S.time-e.ab>5*MON&&chance(.55)){klNeu(S,'lohn',S.h[S.start],nice(bL({...S,bu:{}},r)*5),e.nm);return ok(`${e.nm} klagt gegen die Kündigung. Eine Abmahnung gab es ja nie.`)}return ok(`${e.nm} räumt den Schreibtisch.`)}
function regel(S,r,k){const e=wbu(S,r);if(!e||!Object.hasOwn(BUE[r].re,k))return no('');e.re=e.re||{};e.re[k]=e.re[k]?0:1;return ok('')}
const bonC=(S,r)=>nice(bL(S,r)*.7);
function bonus(S,r){const e=wbu(S,r);if(!e)return no('');if((e.gz||0)>S.time)return no('Der letzte Bonus ist noch nicht lange her.');const c=bonC(S,r);if(S.cash<c)return fehlt(S,c);pay(S,c,'Personal');e.gz=S.time+6*MON;e.s=Math.min(100,e.s+22);return ok(`${e.nm} strahlt den ganzen Tag.`)}
function kurs(S,r){const e=wbu(S,r);if(!e||e.er>=4)return no('');const c=kursC(S,r);if(S.cash<c)return fehlt(S,c);pay(S,c,'Personal');e.er++;e.s=Math.min(100,e.s+6);return ok(`${e.nm} kommt mit einem dicken Ordner vom Lehrgang zurück.`)}
const kursC=(S,r)=>nice(bL(S,r)*2.2);
// Alltagspost: erste Zahl = großzügige Antwort, zweite = sparsame
const LEICHT={kalt:[0,2],bad:[1,2],schimmel:[0,2],laut:[0,0],miethoch:[0,2],keller:[0,0],selbst:[0,1],nach:[1,1],baby:[0,1],unter:[0,1],lob:[0,0],geld:[2,1]};
function leicht(S,p){const e=S.bu.sk,L=LEICHT[p.th],h=S.h[p.h],m=absender(S,p);if(!L||!m)return false;const o=TH[p.th].o,q=(e.re||{}).gz?0:1;let i=L[q];if(o[i].c&&o[i].c(S,h,m)>S.cash*.25)i=L[1];if(o[i].c&&o[i].c(S,h,m)>S.cash*.4)return false;const z=S.z.post;if(!antwort(S,p.id,i).ok)return false;S.z.post=z;vt(m,e.ch==='nett'?5:e.ch==='ruppig'?-9:0);p.neu=0;p.bu=e.nm;return i}
function bueroPost(S,h,m,k){if(!S.bu||!S.bu.sk||!(k in LEICHT))return false;const n=S.fx.length,p=brief(S,h,m,k),i=leicht(S,p);if(i===false)return true;S.fx.splice(n);blog(S,'sk',`${m.nm} schrieb wegen ${LB[k]||'einer Kleinigkeit'}. Antwort: „${TH[k].o[i].t}“`);return true}
function bueroTick(S,dt,m){const U=S.bu;if(!U)return;
 for(const r in U){const e=U[r];e.s=clamp(e.s+(62-e.s)*.05*m,0,100);if(e.ch==='lang'&&S.cash>800){const x=cash(S).miete*(r==='bh'?.02:.009)*m;S.cash-=x;e.kl+=x}}
 if((S.bT=(S.bT||0)-dt)>0)return;S.bT=5;const q=5/MON,H=mine(S).filter(bereit);
 if(U.bh){for(const h of H)for(const x of h.mt)if(x.r&&!x.stu&&!x.kl&&x.x!=='nomade'&&chance(.4*q)){x.r=0;vt(x,U.bh.ch==='ruppig'?-10:-3);const g=nice(miete(S,h)*x.n*.8);S.cash+=g;blog(S,'bh',`${x.nm} zahlt wieder. ${eur(g)} Rückstand sind da.`)}
  const R=U.bh.re||{};if(R.mi&&chance(.5*q)){const a=H.filter(h=>h.n&&h.l>(h.q<0?58:h.q<1?66:72+h.q*4)&&h.q<3&&laune(S,h,h.q+1)>50&&!(h.fair>S.time)).sort((a,b)=>b.l-a.l)[0],b=H.filter(h=>h.n&&h.l<44&&h.q>-1).sort((a,b)=>a.l-b.l)[0],h=b||a;if(h&&setQ(S,h.id,b?-1:1).ok)blog(S,'bh',`Miete in ${h.adr} ${b?'gesenkt, die Laune war schlecht':'erhöht, die Leute sind zufrieden'}.`)}
  if(R.ti&&chance(.35*q)){const h=H.filter(h=>h.kr&&h.kr.s*1.01<S.cash*.35).sort((a,b)=>b.kr.s*b.kr.z-a.kr.s*a.kr.z)[0];if(h&&tilg(S,h.id).ok)blog(S,'bh',`Der Kredit für ${h.adr} ist abbezahlt.`);else if(S.debt&&S.debt<S.cash*.35){const d=S.debt;repay(S);blog(S,'bh',`${eur(d-S.debt)} an die Bank zurückgezahlt.`)}}}
 if(U.vw){const R=U.vw.re||{};for(const h of H){if(h.bw&&S.cash>1500)h.bw.forEach((b,i)=>{if(!(b.chk&2)&&chance(1.6*q)){const t=b.t;if(pruef(S,h.id,i,2).ok)b.t=t}});
   h.mt.forEach((x,i)=>{if(!schl(x)||x.kl)return;if(!x.wiss){if((x.st||0)>=1&&chance(.7*q)&&schau(S,h.id,i).ok)blog(S,'vw',`In ${h.adr} bei ${x.nm} nachgesehen${x.wiss?`: ${PM[x.x].n}.`:'.'}`)}else if(!(x.mz>S.time)&&!(x.ab>1)&&chance(.8*q)){if(mahn(S,h.id,i).ok)blog(S,'vw',`${x.nm} in ${h.adr} abgemahnt.`)}else if(x.ab&&R.kg&&S.cash>klagC(S,h)*2.5&&chance(.8*q)&&klage(S,h.id,i).ok)blog(S,'vw',`Räumung gegen ${x.nm} in ${h.adr} eingereicht.`)});
   if(R.wo&&h.wk&&!h.re&&!h.job&&S.cash>wkC(S,h)*2&&chance(q)&&wohn(S,h.id).ok)blog(S,'vw',`In ${h.adr} wird die ruinierte Wohnung gerichtet.`)}}
 // Mist passiert. Schlechte Stimmung und wenig Erfahrung machen es wahrscheinlicher
 if(S.ev||S.time-(S.lM||0)<100||S.auk&&S.auk.ph==='live')return;const L=[];for(const r in U){const e=U[r],p=.1*CHA[e.ch].e*(1.45-e.er*.2)*(1.4-e.s/100)*(e.ac>S.time?.4:1)+(e.ch==='lang'&&e.kl>bL(S,r)*2.5?.35:0);if(S.time-e.ab>1.5*MON&&chance(p*q))L.push(r)}
 for(const r of['hw','mk'])if(S.st[r]&&chance(.018*Math.min(4,S.st[r])*q))L.push(r);if(L.length)mist(S,pick(L))}
function mist(S,r){const e=(S.bu||{})[r],H=mine(S).filter(h=>bereit(h)&&h.n&&!h.job);if(!H.length)return;const h=pick(H),K=EV.map((E,k)=>k).filter(k=>{const E=EV[k];return E.b&&(E.b===r||E.b==='*'&&e)&&k!==S.lMk&&(!E.w||E.w(S,h,e,r))}),z=K.map(k=>(EV[k].g||1)/(1+2*((S.eg||{})[k]||0)));let s=rnd(0,z.reduce((a,b)=>a+b,0));for(let i=0;i<K.length;i++)if((s-=z[i])<=0){const k=K[i];S.lM=S.time;S.lMk=k;(S.eg||(S.eg={}))[k]=(S.eg[k]||0)+1;S.ev={k,h:h.id,t:80,nm:null,mk:null,br:r,x:0};if(EV[k].x0)S.ev.x=EV[k].x0(S,h,e,r);S.ev.tx=EV[k].t(h,e,S.ev.x,S);S.feed++;return}}
// Bausteine für die Antworten
const bE=S=>S.bu&&S.bu[S.ev.br]||{nm:'',s:0,vw:0,kl:0,er:1},bW=n=>S=>nice(bL(S,S.ev.br in BUE?S.ev.br:'sk')*n),st=(S,x)=>{const e=bE(S);e.s=clamp(e.s+x,0,100)},acht=(S,n=7)=>{bE(S).ac=S.time+n*MON};
const o_ab=(t='Abmahnen')=>[t,S=>{const e=bE(S);e.vw++;st(S,-18);acht(S,10);return`${e.nm} nickt und wird rot. Der nächste Fehler wäre ein Kündigungsgrund.`},0,[['passt lange besser auf',1],['Stimmung sinkt',-1]]],
 o_ku=(t='Kündigen')=>[t,S=>kuend(S,S.ev.br).m,0,[['Stelle ist frei',-1],['ohne Abmahnung droht eine Klage',-1]]],
 o_le=(t='Auf einen Lehrgang schicken')=>[t,S=>{const e=bE(S);e.er=Math.min(4,e.er+1);st(S,8);acht(S,4);return`${e.nm} kommt mit Zertifikat und Kugelschreiber zurück.`},bW(1.6),[['macht dauerhaft weniger Fehler',1],['kostet',-1]]],
 alle=(S,x)=>{for(const h of mine(S))if(h.n)lau(h,x)};
const MIST=[
 {b:'sk',t:(h,e)=>`${e.nm} wollte dir schreiben, welche Mieter am meisten nerven. Die Liste mit Noten von eins bis sechs ging an alle Mieter.`,o:[
  ['Bei jedem persönlich entschuldigen',S=>{alle(S,3);rf(S,1);st(S,10);return'Drei Tage Kaffee und Kuchen. Die Mieterin mit der Sechs lacht jetzt darüber.'},S=>nice(120+units(S)*14),[['Mieter sind versöhnt',1],['kostet',-1]]],
  ['Öffentlich abmahnen',S=>{alle(S,-3);const e=bE(S);e.vw++;st(S,-25);acht(S,10);return'Die Mieter finden das gerecht. Im Büro ist es sehr still.'},0,[['passt besser auf',1],['Stimmung im Keller',-1]]],
  ['„War ein Scherz“ schreiben',S=>{if(chance(.4)){alle(S,2);return'Manche hängen sich ihre Note eingerahmt an die Tür.'}alle(S,-11);rf(S,-3);return'Niemand lacht. Die Liste steht in der Zeitung.'},0,[['klappt nicht immer',0]]],o_ku()]},
 {b:'sk',t:(h,e)=>`${e.nm} hat bei einer traurigen Geschichte am Telefon mitgeweint und ${pick(h.mt).nm} in ${h.adr} ein halbes Jahr mietfrei versprochen. Schriftlich.`,o:[
  ['Das Versprechen halten',(S,h)=>{lau(h,14);rf(S,3);st(S,14);return'Im ganzen Haus spricht sich herum, dass dein Wort gilt.'},mi(4),[['Ruf und Laune steigen',1],['teuer',-1]]],
  ['Zurücknehmen',(S,h)=>{lau(h,-14);rf(S,-3);st(S,-8);return'Der Brief war zwei Sätze lang. Beide taten weh.'},0,[['spart Geld',1],['Laune und Ruf leiden',-1]]],
  ['Den Lohn dafür kürzen',(S,h)=>{lau(h,8);st(S,-45);if(chance(.35)){const n=bE(S).nm;delete S.bu[S.ev.br];return`${n} kündigt noch am selben Tag.`}return'Bezahlt wird es. Gegrüßt wird nicht mehr.'},0,[['kostet dich nichts',1],['kündigt vielleicht',-1]]]]},
 {b:'sk',t:(h,e)=>`Unter der Kaffeemaschine lag ein Brief vom Bauamt, seit drei Monaten. ${e.nm} hat ihn als Untersetzer benutzt. Die Frist ist vorbei.`,o:[
  ['Strafe zahlen und abmahnen',S=>{const e=bE(S);e.vw++;st(S,-14);acht(S,10);return'Bezahlt. Der Brief hängt jetzt gerahmt neben der Kaffeemaschine.'},(S,h)=>nice(miete(S,h)*2),[['Sache erledigt',1],['teuer',-1]]],
  ['Behaupten, der Brief sei nie angekommen',(S,h)=>{if(chance(.5))return'Das Amt schickt ihn noch einmal. Ohne Kaffeefleck.';const c=nice(miete(S,h)*4);pay(S,c,'Strafen');rf(S,-2);return`Leider gab es eine Unterschrift vom Briefträger. Strafe: ${eur(c)}.`},0,[['geht jedes zweite Mal gut',0]]],
  o_le(),o_ku()]},
 {b:'sk',w:(S,h)=>h.mt.some(m=>!schl(m)&&!m.kl),t:(h,e)=>`${e.nm} hat eine Kündigung in den falschen Umschlag gesteckt. In ${h.adr} packt gerade die netteste Mieterin im Haus ihre Kisten.`,o:[
  ['Sofort hinfahren, mit Blumen',(S,h)=>{lau(h,5);st(S,6);const m=h.mt.find(m=>!schl(m)&&!m.kl);if(m)vt(m,10);return'Sie packt wieder aus und behält den Strauß.'},()=>90,[['sie bleibt',1]]],
  ['Neu und teurer vermieten',(S,h)=>{const m=h.mt.find(m=>!schl(m)&&!m.kl);if(m)weg(S,h,m,1);lau(h,-12);rf(S,-3);st(S,-6);return'Eine Wohnung ist frei. Das Haus redet nicht mehr mit dir.'},0,[['Wohnung ist frei',0],['herzlos',-1]]],
  o_ab(),o_ku()]},
 {b:'bh',x0:(S,h)=>nice(Math.max(400,Math.min(Math.max(0,S.cash)*.3,miete(S,h)*9))),t:(h,e,x)=>`${e.nm} hat beim Klempner eine Null zu viel getippt. ${eur(x)} sind überwiesen, und der Klempner macht gerade Urlaub auf Mallorca.`,o:[
  ['Freundlich zurückfordern',S=>{if(chance(.62)){st(S,6);return'Der Klempner überweist alles zurück. Mit Postkarte.'}const c=Math.round(S.ev.x*.6);pay(S,c,'Personal');return`Er schickt einen Teil zurück und eine Rechnung für „Beratung“. ${eur(c)} sind weg.`},0,[['klappt meistens',0]]],
  ['Anwalt einschalten',S=>'Drei Briefe später ist alles wieder da.',S=>nice(S.ev.x*.28),[['Geld kommt sicher zurück',1],['Anwalt kostet',-1]]],
  ['Vom Lohn abziehen',S=>{const c=Math.round(S.ev.x*.35);pay(S,c,'Personal');st(S,-40);if(chance(.3)){const n=bE(S).nm;delete S.bu[S.ev.br];return`${n} kommt am Montag nicht mehr. ${eur(c)} bleiben an dir hängen.`}return`In kleinen Raten. ${eur(c)} bleiben trotzdem an dir hängen.`},0,[['billig',1],['Stimmung im Keller',-1]]],o_le()]},
 {b:'*',g:6,w:(S,h,e)=>e.ch==='lang'&&e.kl>150,x0:(S,h,e)=>nice(e.kl),t:(h,e,x)=>`Beim Kassensturz fehlen ${eur(x)}. ${e.nm} hat heute eine neue Uhr und sieht dich nicht an.`,o:[
  ['Anzeigen und rauswerfen',S=>{const x=S.ev.x,n=bE(S).nm,g=nice(x*rnd(.4,.9));S.cash+=g;delete S.bu[S.ev.br];rf(S,1);return`Die Polizei findet die Uhr und noch drei weitere. ${eur(g)} bekommst du zurück. ${n} ist weg.`},0,[['ein Teil kommt zurück',1],['Stelle ist frei',-1]]],
  ['Unter vier Augen: zurückzahlen und bleiben',S=>{const e=bE(S),g=nice(S.ev.x*.75);S.cash+=g;e.kl=0;e.vw++;if(chance(.5)){e.ch='fleiss';st(S,20);return`${eur(g)} liegen am Morgen auf dem Tisch. „Das passiert nie wieder.“ Du glaubst es sogar.`}return`${eur(g)} liegen am Morgen auf dem Tisch. „Das passiert nie wieder.“ Hoffentlich.`},0,[['Geld ist wieder da',1],['ändert sich vielleicht nicht',-1]]],
  ['Leise trennen',S=>{delete S.bu[S.ev.br];return'Kein Wort zu niemandem. Der nächste Chef ruft bald an und fragt nach einem Zeugnis.'},0,[['keine Schlagzeile',0],['Geld ist weg',-1]]]]},
 {b:'bh',x0:(S,h)=>nice(Math.max(300,cash(S).miete*.55)),t:(h,e,x)=>`${e.nm} hat die Steuererklärung pünktlich abgeschickt. An die falsche Stadt. Das Finanzamt will ${eur(x)} Verspätungszuschlag.`,o:[
  ['Zahlen',S=>{pay(S,S.ev.x,'Strafen');st(S,4);return'Erledigt. Die andere Stadt bedankt sich für die spannende Lektüre.'},0,[['Ruhe',1],['teuer',-1]]],
  ['Einspruch einlegen',S=>{if(chance(.5))return'Der Beamte hatte einen guten Tag. Kein Zuschlag.';const c=nice(S.ev.x*1.4);pay(S,c,'Strafen');return`Abgelehnt, plus Gebühren. ${eur(c)}.`},0,[['halbe-halbe',0]]],
  ['Selbst zahlen lassen und abmahnen',S=>{const e=bE(S);pay(S,nice(S.ev.x*.4),'Strafen');e.vw++;st(S,-34);acht(S,9);return`${e.nm} zahlt den größten Teil und spricht nur noch in Zahlen.`},0,[['billiger',1],['Stimmung sinkt stark',-1]]]]},
 {b:'bh',w:S=>units(S)>4,t:(h,e)=>`In der Tabelle ist eine Zeile verrutscht. ${e.nm} hat allen Mietern eine viel zu hohe Heizkostenrechnung geschickt. Die Hälfte hat schon bezahlt.`,o:[
  ['Alles zurückzahlen, mit Entschuldigung',S=>{alle(S,6);rf(S,3);return'So etwas haben die Mieter noch nie erlebt. Zwei rahmen den Brief ein.'},S=>nice(80+units(S)*9),[['Vertrauen steigt',1]]],
  ['Nur zurückzahlen, wer sich meldet',S=>{const g=nice(units(S)*55);S.cash+=g;if(chance(.55)){alle(S,-9);rf(S,-5);return`${eur(g)} bleiben liegen. Der Mieterverein hat inzwischen auch eine Tabelle.`}return`${eur(g)} bleiben liegen. Niemand merkt es. Du schon.`},0,[['bringt Geld',1],['kann auffliegen',-1]]],
  o_le()]},
 {b:'vw',t:(h,e)=>`${e.nm} hat mit dem Schlüsseldienst die falsche Wohnung geräumt. Die Möbel von ${pick(h.mt).nm} stehen in ${h.adr} im Regen, das Klavier auch.`,o:[
  ['Hotel, neue Möbel, neues Klavier',(S,h)=>{lau(h,6);rf(S,1);st(S,4);return'Das neue Klavier klingt besser. Leider wird es jetzt auch gespielt.'},mi(2.6),[['wieder gut',1],['teuer',-1]]],
  ['Alles schnell zurücktragen und föhnen',(S,h)=>{if(chance(.35)){lau(h,-3);return'Fast wie vorher. Das Klavier spielt jetzt nur noch Moll.'}lau(h,-16);folge(S,rnd(1,2.5),'sturz',h);return'Das Parkett wellt sich, der Anwalt klingelt.'},()=>70,[['billig',1],['geht oft schief',-1]]],
  o_ab('Entschuldigen und abmahnen'),o_ku()]},
 {b:'vw',x0:(S,h)=>nice(btC(S,h,'fass','firma')*.6),t:(h,e,x)=>`Die Fassade von ${h.adr} wurde gestrichen, für ${eur(x)} zu viel. Der Maler ist der Cousin von ${e.nm}. Schön ist sie auch nicht.`,o:[
  ['Der Cousin streicht noch einmal, umsonst',(S,h)=>{hurt(h,'fass',-22);st(S,-6);return'Diesmal mit Wasserwaage. Der Cousin grüßt nicht mehr.'},0,[['Fassade wird besser',1],['Familienkrach',-1]]],
  ['Zahlen und künftig drei Angebote verlangen',(S,h)=>{hurt(h,'fass',-8);acht(S,14);return'Die neue Regel hängt an der Wand, in schöner Schrift.'},S=>S.ev.x,[['passiert nicht wieder',1],['teuer',-1]]],
  o_ku('Kündigen, das ist Betrug')]},
 {b:'vw',t:(h,e)=>`${e.nm} hat sich in ${h.adr} verliebt. In eine Mieterin. Sie zahlt seit gestern nur noch die halbe Miete, „aus dienstlichen Gründen“.`,o:[
  ['Liebe ja, Rabatt nein',(S,h)=>{st(S,-6);if(chance(.7))return'Sie zahlt wieder voll. Dafür wird jetzt jeden Abend für sie gekocht.';lau(h,-5);return'Sie macht Schluss. Im Büro läuft jetzt traurige Musik.'},0,[['meistens gut',0]]],
  ['Den beiden den Rabatt gönnen',(S,h)=>{st(S,40);lau(h,4);return'So gut gelaunt war im Büro noch nie jemand.'},mi(3),[['Stimmung ganz oben',1],['kostet',-1]]],
  o_ab('Abmahnen wegen Vetternwirtschaft')]},
 {b:'vw',x0:S=>nice(1400*S.lv),t:(h,e,x)=>`Der Dienstwagen steht im See. ${e.nm} sagt, das Navi sei schuld. Der Kran kostet ${eur(x)}.`,o:[
  ['Kran bezahlen und darüber lachen',S=>{st(S,22);return'Das Foto hängt im Büro. Alle zeigen es Besuchern.'},S=>S.ev.x,[['Stimmung steigt',1],['teuer',-1]]],
  ['Der Versicherung einen Sturm melden',S=>{if(chance(.55))return'Die Versicherung zahlt. Es war ja auch windig.';const c=nice(S.ev.x*2);pay(S,c,'Strafen');rf(S,-4);return`An dem Tag war Badewetter. Das kostet ${eur(c)} und eine Schlagzeile.`},0,[['spart alles',1],['ist Betrug',-1]]],
  ['Künftig gibt es ein Fahrrad',S=>{pay(S,nice(S.ev.x*.5),'Personal');st(S,-12);acht(S,8);return'Der Schrotthändler nimmt den Wagen. Das Fahrrad hat einen Korb.'},0,[['halber Preis',1],['Stimmung sinkt',-1]]]]},
 {b:'*',g:.8,w:(S,h,e)=>S.time-e.ab>6*MON&&e.ch!=='lang'&&e.ch!=='schussel',x0:(S,h,e,r)=>nice(bL(S,r)*.18),t:(h,e,x)=>`${pick(['Der Immo-Hai','Kronberg Invest'])} will ${e.nm} abwerben. „Ich bliebe gern. Aber ${eur(x)} mehr im Monat bräuchte ich schon.“`,o:[
  ['Die Gehaltserhöhung geben',S=>{const e=bE(S);e.l=+(e.l*1.18).toFixed(2);e.s=Math.min(100,e.s+25);return`${e.nm} bleibt und bestellt neue Stifte.`},0,[['bleibt sicher',1],['Lohn steigt dauerhaft',-1]]],
  ['Einmaliger Bonus und ein größerer Schreibtisch',S=>{if(chance(.7)){st(S,14);return'Der Schreibtisch hat sogar eine Schublade mit Schloss.'}const n=bE(S).nm;delete S.bu[S.ev.br];return`${n} nimmt den Bonus und den neuen Job.`},bW(1.2),[['klappt meistens',0]]],
  ['Reisende soll man nicht aufhalten',S=>{if(chance(.25)){st(S,-20);return'War nur ein Versuch. Es bleibt alles beim Alten, nur stiller.'}const n=bE(S).nm;delete S.bu[S.ev.br];return`${n} geht. Auf dem Tisch liegt ein Schlüssel und kein Zettel.`},0,[['Stelle wird wohl frei',-1]]]]},
 {b:'*',g:1.2,w:S=>Object.keys(S.bu||{}).length>1,x0:(S,h,e,r)=>Object.keys(S.bu).find(k=>k!==r),t:(h,e,x,S)=>`Im Büro fliegen die Hefter. ${e.nm} und ${S.bu[x].nm} streiten seit Tagen um das offene Fenster. Einer von beiden müsse gehen, sagen beide.`,o:[
  ['Betriebsausflug an den See',S=>{for(const r in S.bu)S.bu[r].s=Math.min(100,S.bu[r].s+20);return'Beide saßen im selben Tretboot. Es gab keine andere Möglichkeit, als zu reden.'},S=>nice(bLohn(S)*.35),[['Stimmung steigt bei allen',1]]],
  ['Machtwort: Fenster bleibt zu',S=>{st(S,12);const e=S.bu[S.ev.x];if(e)e.s=clamp(e.s-28,0,100);return'Einer freut sich, einer trägt jetzt Mütze.'},0,[['einer ist zufrieden',0],['einer schmollt',-1]]],
  ['Nichts tun',S=>{for(const r in S.bu)S.bu[r].s=clamp(S.bu[r].s-16,0,100);return'Es wird mit Klebeband eine Linie durchs Büro gezogen.'},0,[['alle sind genervt',-1]]]]},
 {b:'hw',t:h=>`Deine Handwerker haben eine Fassade frisch gestrichen. Sehr ordentlich, sehr weiß. Leider beim Nachbarn von ${h.adr}.`,o:[
  ['Beim Nachbarn klingeln und Geld verlangen',S=>{if(chance(.45)){const g=nice(700*S.lv);S.cash+=g;return`Er ist begeistert und zahlt ${eur(g)}.`}rf(S,-1);return'Er wollte Grau behalten. Jetzt will er es von dir zurück.'},0,[['etwa jedes zweite Mal',0]]],
  ['Als Geschenk verbuchen',S=>{rf(S,3);return'Die ganze Straße grüßt. Der Nachbar bringt Marmelade.'},S=>nice(450*S.lv),[['Ruf steigt',1],['kostet',-1]]],
  ['Den Schuldigen entlassen',S=>{S.st.hw=Math.max(0,S.st.hw-1);return'Er geht wortlos und nimmt den guten Pinsel mit.'},0,[['ein Handwerker weniger',-1]]]]},
 {b:'mk',x0:S=>nice(800*S.lv),t:(h,e,x)=>`Deine Maklerin hat von einem Bewerber für ${h.adr} ${eur(x)} „Trinkgeld“ genommen. Ein abgewiesener Bewerber hat es gefilmt.`,o:[
  ['Geld zurück, öffentlich entschuldigen',S=>{rf(S,2);return'Der Film hat jetzt ein gutes Ende und viele Herzen.'},S=>S.ev.x,[['Ruf steigt',1]]],
  ['Rauswerfen',S=>{S.st.mk=Math.max(0,S.st.mk-1);rf(S,1);return'Sie arbeitet ab morgen beim Immo-Hai. Dort nennt man das Provision.'},0,[['sauber',1],['eine Maklerin weniger',-1]]],
  ['Halbe-halbe machen',S=>{S.cash+=Math.round(S.ev.x/2);if(chance(.6)){rf(S,-8);return'Der Film war länger, als du dachtest. Du bist auch drauf.'}return'Niemand fragt. Ihr sprecht nie wieder darüber.'},0,[['etwas Geld',1],['kann den Ruf ruinieren',-1]]]]}];
EV.push(...MIST);

/* ---------- Läden im Erdgeschoss ----------
   h.eg = {k,g}: k = Laden (null = Lokal steht leer), g = wie gut er läuft (0–100). Ein Lokal ersetzt eine Wohnung.
   m = Pacht gemessen an einer Wohnungsmiete, a = mehr Bewerber, l = Laune der Mieter, mag = Viertel, in denen er gut läuft */
const LAD={
 cafe:{n:'Café',m:1.5,a:.06,l:3,i:'topf',mag:['alt','see','garten','hafen'],d:'Gut für die Laune, beliebt in der Altstadt'},
 baecker:{n:'Bäckerei',m:1.3,a:.03,l:5,i:'korb',mag:['dorf','neu','sonne','garten'],d:'Läuft überall, wo Familien wohnen'},
 buch:{n:'Buchladen',m:.95,a:.1,l:6,i:'liste',mag:['alt','garten','park'],d:'Wenig Pacht, macht das Haus begehrt'},
 kneipe:{n:'Kneipe',m:2.2,a:0,l:-9,i:'euro',mag:['hafen','alt','city'],d:'Zahlt am meisten, aber die Mieter schlafen schlecht'},
 arzt:{n:'Arztpraxis',m:1.9,a:.05,l:6,i:'herz',mag:['dorf','sonne','see','park'],nz:62,d:'Zahlt gut und sicher, will aber ein gepflegtes Haus'},
 galerie:{n:'Galerie',m:1.25,a:.14,l:2,i:'bild',mag:['alt','hafen','city'],d:'Lockt Gutverdiener an, läuft mal so, mal so'},
 rad:{n:'Fahrradladen',m:1.1,a:.05,l:3,i:'hammer',mag:['neu','garten','dorf','park'],d:'Solide, kommt fast nie in Not'},
 imbiss:{n:'Imbiss',m:1.75,a:0,l:-5,i:'topf',mag:['city','hafen','neu','sonne'],d:'Gute Pacht, riecht im Treppenhaus nach Pommes'}};
const LK=Object.keys(LAD),EGT=['alt','giebel','hof','arkade','fach','mfh','block','gruender','eck','speicher','loft'],EGQ={alt:.62,hafen:.4,city:.45,neu:.25,garten:.15,dorf:.2},egOk=h=>!!T[h.t]&&(EGT.includes(h.t))&&T[h.t].we>2;
const egWahl=h=>pick(LK.filter(k=>LAD[k].mag.includes(h.v)).concat(pick(LK))),eg=h=>h.eg&&h.eg.k?LAD[h.eg.k]:null,egF=h=>h.t==='arkade'?1.5:h.t==='giebel'?1.25:1;
const egP=(S,h,k)=>LAD[k].m*miete(S,h)/mF(h)*egF(h),egM=(S,h)=>eg(h)&&!(h.job&&h.job.k==='neu')?egP(S,h,h.eg.k)*(.55+h.eg.g/160):0;
// Wohin sich der Laden entwickelt: Viertel, Fassade, Ruf und wie viele gleiche es dort schon gibt
const egK=(S,h,k)=>S.h.filter(x=>x!==h&&x.eg&&x.eg.k===k&&x.v===h.v).length,egZ=(S,h,k)=>clamp(44+(LAD[k].mag.includes(h.v)?20:-6)+(h.b5.fass-55)*.3+(S.ruf-45)*.15+(h.t==='arkade'?12:0)-7*Math.min(4,Math.max(0,egK(S,h,k)-1))-(LAD[k].nz&&h.zu<LAD[k].nz?25:0)-(k==='kneipe'||k==='galerie'?4:0)+(k==='rad'?8:0),4,98);
const egC=(S,h)=>nice(9500*h.la*Math.sqrt(tm(h))*bauP(S)),egR=(S,h)=>nice(egM(S,h)*3);
function laden(S,id,k){const h=S.h[id];if(!h||h.o!=='me'||!bereit(h)||h.job)return no('');
 if(k==='raus'){if(!eg(h))return no('');const c=egR(S,h);if(S.cash<c)return fehlt(S,c);pay(S,c,'Läden');const n=eg(h).n;h.eg.k=null;h.eg.ls=S.time;return ok(`${n} zieht aus. Das Lokal ist frei.`)}
 if(k==='wohn'){if(!h.eg||h.eg.k)return no('');const c=nice(egC(S,h)*.6);if(S.cash<c)return fehlt(S,c);pay(S,c,'Läden');h.eg=null;fx(S,'fertig',h);return ok('Aus dem Lokal ist wieder eine Wohnung geworden.')}
 if(!Object.hasOwn(LAD,k)||eg(h))return no('');if(LAD[k].nz&&h.zu<LAD[k].nz)return no(`Eine ${LAD[k].n} zieht erst ab ${LAD[k].nz} % Zustand ein.`);
 if(h.eg){const c=nice(180+egP(S,h,k)*.4);if(S.cash<c)return fehlt(S,c);pay(S,c,'Läden');h.eg={k,g:45};S.z.lad=(S.z.lad||0)+1;fx(S,'fertig',h);return ok(`${LAD[k].n} eröffnet. Jetzt müssen nur noch Kunden kommen.`)}
 if(!egOk(h))return no('In diesem Haus ist kein Platz für einen Laden.');if(!frei(h))return no('Dafür muss unten eine Wohnung frei sein.');const c=egC(S,h);if(S.cash<c)return fehlt(S,c);pay(S,c,'Läden');h.eg={k,g:40};S.z.lad=(S.z.lad||0)+1;if(!frei(h)){h.ad=0;h.bw=null}fx(S,'fertig',h);return ok(`Schaufenster rein, Schild dran: ${LAD[k].n} eröffnet.`)}
function ladenMonat(S){for(const h of mine(S)){if(!h.eg||!bereit(h))continue;const e=h.eg;if(!e.k){if(chance(.12))say(S,`Das Lokal in ${h.adr} steht leer. Such dir einen neuen Laden aus.`,'n',h.id);continue}
  e.g=clamp(e.g+(egZ(S,h,e.k)-e.g)*.16+rnd(-7,7)*(e.k==='galerie'?1.8:1),0,100);if(e.g<16&&chance(.35)){say(S,`${LAD[e.k].n} in ${h.adr} ist pleite. Das Lokal steht leer.`,'w',h.id);S.cash-=nice(egP(S,h,e.k));e.k=null;e.ls=S.time}}}

/* ---------- Haken im Grundbuch ---------- */
const RX={erbe:{n:'ein Erbe hat nie unterschrieben',k:'Unbekannter Erbe',d:'Er kann später klagen und Geld verlangen.'},recht:{n:'eine Mieterin hat lebenslanges Wohnrecht',k:'Wohnrecht',d:'Eine Wohnung bringt lange keine Miete.'},last:{n:'eine Baulast verbietet das Aufstocken',k:'Baulast',d:'Das Haus darf nie höher werden.'},amt:{n:'das Amt verlangt neuen Brandschutz',k:'Auflage vom Amt',d:'Die Nachrüstung musst du bald bezahlen.'}};
const rxC=(S,h)=>h.rx?nice(h.rx==='erbe'?wertO(S,h)*.16:h.rx==='recht'?miete(S,h)*20:h.rx==='last'?wertO(S,h)*.06:wertO(S,h)*.08):0;
function rxKauf(S,h,rx){if(!rx)return;h.rx=rx==='last'?rx:0;const kn=h.rw||(S.wi[h.id]||{}).r;if(rx==='recht'){h.nw=S.time+24*MON;say(S,`${h.adr}: Eine Mieterin hat lebenslanges Wohnrecht und zahlt nichts.${kn?'':' Das stand im Grundbuch.'}`,kn?'n':'w',h.id)}else if(rx==='erbe'){if(chance(kn?.5:.85))klSpaeter(S,rnd(1.5,4),'erbe',h,nice(wertO(S,h)*(kn?.1:.18)))}else if(rx==='amt')klSpaeter(S,rnd(1,2.5),'amt',h,nice(wertO(S,h)*.08));else say(S,`${h.adr} hat eine Baulast: Aufstocken ist verboten.`,'n',h.id);h.rw=rx==='last'?1:0}

/* ---------- Klagen ----------
   S.kl = [{id,a,h,adr,g,x,q,t,ph,r,bw,aw,ri,ich}]: a = Art, g = Gegner, x = Streitwert, q = Chance zu gewinnen, ph = 'vor' (Beweise sammeln) oder 'saal',
   r = Runde, bw = benutzte Beweise, aw = Anwalt, ri = Richter, ich = 1, wenn du klagst. S.kw = was noch kommt */
const RI={ahrens:{n:'Richterin Ahrens',d:'Liest jede Seite. Mag Belege, hasst Theater.',m:{f:15,h:-3,a:-11,k:4}},lohse:{n:'Richter Lohse',d:'Fragt zuerst, wie es den Leuten geht. Mag Anstand.',m:{f:4,h:15,a:-14,k:1}},pfaff:{n:'Richterin Pfaff',d:'Schaut ständig auf die Uhr. Mag kurze Antworten.',m:{f:2,h:-7,a:-4,k:15}},brandt:{n:'Richter Brandt',d:'War früher selbst Anwalt. Mag mutige Angriffe.',m:{f:6,h:-5,a:14,k:-5}}};
const HF=(w)=>['Wollen Sie zum Schluss noch etwas sagen?',[['„Alles Wichtige steht in der Akte, Seite für Seite.“','f'],['„Mir tut leid, wie das gelaufen ist. Ich will es besser machen.“','h'],[w,'a'],['„Nein. Danke.“','k']]];
const KL={
 sturz:{n:'Schmerzensgeld',q:34,t:(h,x)=>`Vor ${h.adr} hat sich jemand verletzt. Die Anwältin sagt, du hättest das Haus besser pflegen müssen, und will ${eur(x)}.`,g:['Frau Lindner','Herr Aslan','Frau Petzold'],
  b:[['Wartungsbuch vorlegen','Zeigt, wann zuletzt repariert wurde',120,[8,20]],['Wetterdienst fragen','Vielleicht war es Glatteis',90,[-4,18]],['Gutachter schicken','Teuer, aber meistens stark',900,[12,28]]],
  f:[['Wann haben Sie das Haus zuletzt kontrolliert?',[['„Hier ist das Datum, mit Unterschrift.“','f'],['„Ich denke seitdem jeden Tag daran.“','h'],['„Wer nachts rennt, stolpert eben.“','a'],['„Im letzten Monat.“','k']]],HF('„Hier will jemand mit einem blauen Fleck reich werden.“')]},
 eigen:{n:'Vorgetäuschter Eigenbedarf',q:22,t:(h,x)=>`Deine frühere Mieterin aus ${h.adr} hat herausgefunden, dass niemand aus deiner Familie eingezogen ist. Sie will ${eur(x)}.`,g:['Frau Engelhardt','Herr Winkler'],
  b:[['Tante als Zeugin','Sie wollte ja wirklich einziehen. Fast',60,[-12,20]],['Briefwechsel sortieren','Kleinigkeiten, die helfen können',80,[4,14]],['Neue Wohnung für sie suchen','Zeigt guten Willen',700,[12,24]]],
  f:[['Wer wohnt jetzt in der Wohnung?',[['„Hier ist der Mietvertrag. Alles offen.“','f'],['„Meine Tante ist krank geworden. Es kam anders.“','h'],['„Das geht niemanden etwas an.“','a'],['„Jemand anderes.“','k']]],HF('„Sie hat doch längst eine schönere Wohnung!“')]},
 streit:{n:'Klage wegen Hausordnung',q:58,t:(h,x,g)=>`${g} aus ${h.adr} verklagt dich: 14 Punkte, von der Fußmatte bis zum Fahrradständer. Streitwert ${eur(x)}.`,g:['Herr Moser'],
  b:[['Nachbarn als Zeugen','Die erzählen gern',60,[6,20]],['Alte Klagen heraussuchen','Er hat das schon siebenmal versucht',150,[10,22]],['Fußmatte vermessen','Genau 60 mal 40. Oder nicht?',40,[-6,12]]],
  f:[['Punkt sieben: Warum ist die Fußmatte grau?',[['„Laut Hausordnung ist Grau erlaubt, Absatz drei.“','f'],['„Ich schenke ihm gern eine neue.“','h'],['„Er verklagt jeden, der ihm Guten Morgen sagt.“','a'],['„Weil sie grau ist.“','k']]],HF('„Das ist seine achte Klage in zwei Jahren.“')]},
 kauf:{n:'Verschwiegener Mangel',q:26,t:(h,x)=>`Die Käufer von ${h.adr} haben den Schaden gefunden, den du verschwiegen hast. Sie wollen ${eur(x)} zurück.`,g:['Familie Reuter','Herr und Frau Osei'],
  b:[['Kaufvertrag prüfen lassen','„Gekauft wie gesehen“ hilft manchmal',250,[-4,22]],['Alte Mails durchsuchen','Kann auch nach hinten losgehen',50,[-16,18]],['Handwerker bezahlen','Du lässt einen Teil reparieren',1200,[14,26]]],
  f:[['Haben Sie von dem Schaden gewusst?',[['„Im Vertrag steht: gekauft wie gesehen.“','f'],['„Ja. Ich hätte es sagen müssen.“','h'],['„Sie hätten ja selbst nachsehen können.“','a'],['„Nicht genau.“','k']]],HF('„Erst feilschen, dann klagen. Schönes Hobby.“')]},
 erbe:{n:'Vergessener Erbe',q:40,t:(h,x)=>`Ein Enkel aus Kanada sagt, dass ihm ein Teil von ${h.adr} gehört. Er hat den Verkauf nie unterschrieben und will ${eur(x)}.`,g:['Kevin Brinkmann, Toronto'],
  b:[['Stammbaum erforschen','Vielleicht ist er gar nicht verwandt',400,[-8,32]],['Notar befragen','Er hat den Vertrag beurkundet',250,[6,18]],['Mit der Familie reden','Die kennen ihn. Oder auch nicht',60,[-4,16]]],
  f:[['Wussten Sie von dem Enkel?',[['„Im Vertrag sind alle Erben aufgezählt. Er fehlt.“','f'],['„Nein. Aber ich verstehe, dass es ihn kränkt.“','h'],['„Zur Beerdigung war er jedenfalls nicht da.“','a'],['„Nein.“','k']]],HF('„Er hat das Haus noch nie gesehen.“')]},
 miete:{n:'Zu hohe Miete',q:36,t:(h,x)=>`Der Mieterverein hat nachgerechnet: Die Miete in ${h.adr} liegt weit über dem Üblichen. Er fordert ${eur(x)} zurück.`,g:['Mieterverein Nord'],
  b:[['Mietspiegel auswerten','Zahlen gegen Zahlen',180,[4,20]],['Fotos der Renovierung','Zeigt, was die Miete wert ist',60,[-6,18]],['Miete freiwillig senken','Senkt die Miete eine Stufe, kommt gut an',0,[20,28],'q']],
  f:[['Warum verlangen Sie so viel?',[['„Hier sind die Rechnungen der Sanierung.“','f'],['„Ich habe übertrieben. Das ändere ich.“','h'],['„Niemand wird gezwungen, hier zu wohnen.“','a'],['„Weil es bezahlt wurde.“','k']]],HF('„Der Verein klagt gegen jeden mit mehr als zwei Häusern.“')]},
 mangel:{n:'Mietminderung',q:20,t:(h,x)=>`Seit Monaten ist in ${h.adr} etwas kaputt. Die Mieter wollen ${eur(x)} zurück.`,g:['Hausgemeinschaft'],
  b:[['Schaden sofort beheben','Bezahlt den Notdienst',0,[24,34],'d'],['Handwerker als Zeugen','„Es gab keine Termine!“',150,[-4,16]],['Mit allen Kaffee trinken','Manche ziehen die Klage zurück',80,[4,16]]],
  f:[['Warum hat das so lange gedauert?',[['„Hier sind meine drei Anfragen beim Handwerker.“','f'],['„Das war falsch von mir. Entschuldigung.“','h'],['„Früher hatte man gar keine Heizung.“','a'],['„Zu viel zu tun.“','k']]],HF('„Dafür war das Treppenhaus immer sauber!“')]},
 lohn:{n:'Kündigungsschutz',q:28,t:(h,x,g)=>`${g} klagt gegen die Kündigung. Eine Abmahnung gab es nie. Es geht um ${eur(x)}.`,g:['Frau Adler'],
  b:[['Fehler auflisten','Was ist alles schiefgegangen?',0,[2,20]],['Kollegen befragen','Die waren dabei',80,[-8,20]],['Gutes Zeugnis anbieten','Nimmt den Druck raus',200,[8,18]]],
  f:[['Gab es vorher ein Gespräch?',[['„Hier ist das Bürotagebuch mit allen Fehlern.“','f'],['„Ich hätte früher reden müssen.“','h'],['„Die Kaffeemaschine hat mehr gearbeitet.“','a'],['„Nein.“','k']]],HF('„Ich habe für Arbeit bezahlt, nicht für Anwesenheit.“')]},
 neben:{n:'Nebenkosten',q:52,t:(h,x)=>`In ${h.adr} haben Mieter die Nebenkosten nachgerechnet und einen Fehler gefunden. Sie wollen ${eur(x)}.`,g:['Hausgemeinschaft','Herr Dr. Voss'],
  b:[['Alles neu ausrechnen','Dauert einen Abend',0,[-8,20]],['Steuerbüro beauftragen','Findet, was zu finden ist',350,[8,24]],['Zähler ablesen lassen','Zahlen lügen nicht',120,[-4,18]]],
  f:[['Wer hat die Abrechnung gemacht?',[['„Jeder Posten hat eine Rechnung. Hier.“','f'],['„Da ist mir ein Fehler passiert.“','h'],['„Die Kläger duschen eben sehr lange.“','a'],['„Ich.“','k']]],HF('„Es geht um elf Cent pro Tag.“')]},
 leumund:{n:'Falsche Verdächtigung',q:30,t:(h,x,g)=>`${g} aus ${h.adr} wurde von dir vor allen beschuldigt und war es nicht. Jetzt geht es um den guten Namen und ${eur(x)}.`,g:['Jemand'],
  b:[['Öffentlich entschuldigen','Zettel im Hausflur',0,[10,20]],['Hinweise zusammentragen','So abwegig war es nicht',60,[-6,18]],['Kuchen für das ganze Haus','Stimmung ist auch ein Beweis',90,[2,14]]],
  f:[['Warum haben Sie das vor allen gesagt?',[['„Die Hinweise sprachen dafür. Hier sind sie.“','f'],['„Das war falsch. Es tut mir leid.“','h'],['„Irgendwer muss es ja gewesen sein.“','a'],['„Ein Irrtum.“','k']]],HF('„Und wer hat dann die Pakete?“')]},
 kartell:{n:'Verbotene Absprache',q:18,t:(h,x)=>`Das Kartellamt hat eure Absprache bei den Versteigerungen entdeckt. Strafe: ${eur(x)}.`,g:['Bundeskartellamt'],
  b:[['Gegen Rico Hai aussagen','Er wird es sich merken',0,[22,36]],['Kontoauszüge ordnen','Kann auch schaden',150,[-14,16]],['Spezialanwältin fragen','Teuer, kennt das Amt',1800,[10,24]]],
  f:[['Was haben Sie mit Herrn Hai besprochen?',[['„Hier ist mein Kalender. Zwei Treffen, zehn Minuten.“','f'],['„Es war dumm, und ich bereue es.“','h'],['„Beim Kaffee redet man eben.“','a'],['„Wenig.“','k']]],HF('„Kümmern Sie sich lieber um die großen Fische.“')]},
 seller:{ich:1,n:'Klage gegen den Verkäufer',q:42,t:(h,x)=>`Der Verkäufer von ${h.adr} hat dir einen Schaden verschwiegen. Du kannst ${eur(x)} von ihm verlangen. Oder es lassen.`,g:['Der Vorbesitzer'],
  b:[['Alte Rechnungen suchen','Hat er es schon mal flicken lassen?',60,[-4,26]],['Nachbarn fragen','Die wissen so etwas immer',40,[-2,18]],['Gutachter schreiben lassen','Stark vor Gericht',700,[12,26]]],
  f:[['Warum haben Sie das vor dem Kauf nicht geprüft?',[['„Er hat auf dem Exposé „gepflegt“ geschrieben. Hier.“','f'],['„Ich habe ihm vertraut.“','h'],['„Weil er mir ins Gesicht gelogen hat.“','a'],['„Mein Fehler. Seiner war größer.“','k']]],HF('„Er hat die Stelle frisch überstrichen!“')]}};
const klF=(S,id)=>(S.kl||[]).find(k=>k.id===+id),klOffen=S=>(S.kl||[]).length,klC=(S,k)=>({v:nice(k.ich?k.x*(.22+.5*k.q/100):k.x*(.3+.5*(1-k.q/100))),a:nice(Math.max(250,k.x*.07)),s:nice(Math.max(900,k.x*.17)),g:nice(k.x*(k.ich?.12:.15))});
function klNeu(S,a,h,x,nm){const K=KL[a];if(!K.ich)x=Math.min(x,Math.max(2200,verm(S)*.12));x=nice(Math.max(400,x));if((S.kl||[]).length>2){if(K.ich)return;const c=nice(x*.6);pay(S,c,'Gericht');say(S,`${K.n}, ${h.adr}: Du hast keine Zeit für noch einen Prozess und zahlst ${eur(c)}.`,'w',h.id);return}
 if(!S.kl)S.kl=[];const g=nm||pick(K.g),k={id:S.nK=(S.nK||0)+1,a,h:h.id,adr:h.adr,g,x,q:clamp(K.q+ri(-7,7)+(S.ruf-45)*.15,5,90),t:3.4*MON,ph:'vor',r:0,bw:{},aw:0,ri:pick(Object.keys(RI)),ich:K.ich||0,neu:1};k.tx=K.t(h,x,g);S.kl.push(k);S.lK=S.time;S.feed++;say(S,K.ich?`${h.adr}: Der Verkäufer hat etwas verschwiegen. Du könntest klagen.`:`Post vom Gericht: ${K.n}, ${h.adr}.`,K.ich?'n':'w',h.id)}
const klSpaeter=(S,mon,a,h,x,nm)=>{(S.kw||(S.kw=[])).push({t:mon*MON,a,h:h.id,x,nm})};
function klWeg(S,k,o){S.kl=S.kl.filter(x=>x!==k);S.ku={...o,a:k.a,adr:k.adr,g:k.g,x:k.x};S.feed++}
function klVerg(S,id){const k=klF(S,id);if(!k)return no('');const c=klC(S,k).v;if(k.ich){S.cash+=c;klWeg(S,k,{w:1,vg:1,c});return ok(`Der Verkäufer zahlt ${eur(c)}, und die Sache ist erledigt.`)}if(S.cash<c)return fehlt(S,c);pay(S,c,'Gericht');klWeg(S,k,{w:1,vg:1,c});return ok(`Vergleich: Du zahlst ${eur(c)}, niemand muss vor Gericht.`)}
function klAn(S,id,s){const k=klF(S,id),n=+s===2?2:1;if(!k||k.aw>=n||k.ph!=='vor')return no('');const C=klC(S,k),c=n===2?C.s:C.a;if(S.cash<c)return fehlt(S,c);pay(S,c,'Gericht');k.q=clamp(k.q+(n===2?26:14)-(k.aw?14:0),3,96);k.aw=n;k.ko=(k.ko||0)+c;return ok(n===2?'Dr. Sommerfeld nimmt den Fall. Der Gegner wird nervös.':'Ein solider Anwalt übernimmt.')}
function klBew(S,id,i){const k=klF(S,id),b=k&&KL[k.a].b[+i];if(!b||k.bw[+i]!==undefined||k.ph!=='vor')return no('');const h=S.h[k.h];let c=b[2]?nice(b[2]*(.6+S.lv*.4)):0;if(b[4]==='d'){if(h.def&&!h.def.w)c=h.def.c;else c=0}if(S.cash<c)return fehlt(S,c);if(c)pay(S,c,'Gericht');if(b[4]==='d'&&h.o==='me'&&h.def&&!h.def.w)h.def.w={t:0,z:12};if(b[4]==='q'&&h.o==='me'&&h.q>-2)h.q--;const d=Math.round(rnd(b[3][0],b[3][1]));k.bw[+i]=d;k.q=clamp(k.q+d,3,96);return ok(d>9?'Das hilft dir sehr.':d>0?'Das hilft ein bisschen.':'Das ging nach hinten los.')}
// i = 'los' eröffnet die Verhandlung, 'lass' lässt eine eigene Klage fallen, sonst die gewählte Antwort
function klag(S,id,i){const k=klF(S,id);if(!k)return no('');if(i==='lass'){if(!k.ich)return no('');S.kl=S.kl.filter(x=>x!==k);return ok('Du lässt die Sache ruhen.')}if(i==='los'){if(k.ph!=='vor')return no('');k.ph='saal';k.r=0;k.t=90;return ok('')}
 const f=KL[k.a].f[k.r],o=f&&f[1][+i];if(k.ph!=='saal'||!o)return no('');const n=Object.values(k.bw).filter(x=>x>0).length;let d=RI[k.ri].m[o[1]];if(o[1]==='f'&&!n)d=-7;if(o[1]==='f'&&n>1)d+=3;d+=ri(-2,2);k.q=clamp(k.q+d,3,97);k.d=d;k.r++;k.t=90;if(k.r>=KL[k.a].f.length)urteil(S,k);return ok('')}
function urteil(S,k){const C=klC(S,k),w=chance(k.q/100);if(w){let c=k.ko||0;if(k.ich)c+=k.x;S.cash+=c;rf(S,k.ich?1:2);S.z.kl=(S.z.kl||0)+1;klWeg(S,k,{w:1,c,q:Math.round(k.q)})}else{const c=k.ich?C.g:k.x+C.g;pay(S,c,'Gericht');rf(S,k.ich?-1:-4);klWeg(S,k,{w:0,c,q:Math.round(k.q)})}}
function klTick(S,dt){if(S.kw)for(const w of S.kw.slice())if((w.t-=dt)<=0){S.kw=S.kw.filter(x=>x!==w);const h=S.h[w.h];if(w.a==='amt'){if(h.o==='me'&&!h.def){h.def={t:'Auflage: Brandschutz nachrüsten',k:'fass',c:w.x};say(S,`Das Amt verlangt neuen Brandschutz in ${h.adr}. Kosten: ${eur(w.x)}.`,'w',h.id)}}else klNeu(S,w.a,h,w.x,w.nm)}
 for(const k of(S.kl||[]).slice()){k.t-=dt;if(k.t>0)continue;if(k.ich){S.kl=S.kl.filter(x=>x!==k);continue}if(k.ph==='vor'){k.ph='saal';k.r=0;k.t=90;S.feed++;say(S,`Heute ist Verhandlung: ${KL[k.a].n}, ${k.adr}.`,'w',k.h)}else{k.q=clamp(k.q-8,3,96);urteil(S,k)}}}
// Wer Fehler liegen lässt, bekommt irgendwann Post
function klMonat(S){for(const h of mine(S))if(h.def&&!h.def.w)h.dz=(h.dz||0)+1;else if(h.dz)h.dz=0;if(duell(S))return;if(!S.alle&&S.quest<=10||klOffen(S)>1||S.time-(S.lK||-1e9)<4*MON)return;const H=mine(S).filter(h=>bereit(h)&&h.n).sort(()=>Math.random()-.5);
 for(const h of H){if(h.dz>2&&chance(.45))return klNeu(S,'mangel',h,straf(S,miete(S,h)*h.n*Math.min(4,h.dz)*.7));if((h.b5.dach<18||h.b5.fass<18)&&chance(.1))return klNeu(S,'sturz',h,straf(S,miete(S,h)*7));if(h.q>2&&chance(.045*(h.q-1)))return klNeu(S,'miete',h,straf(S,miete(S,h)*h.n*h.q*.45))}
 if(H.length>4&&chance(.03))klNeu(S,'neben',H[0],straf(S,miete(S,H[0])*Math.min(12,H[0].n)*.7))}

/* ---------- Fälle: Wer war's? ----------
   Jede Mieterart hat sechs Merkmale. Hinweise verraten je eines vom Täter, so bleibt am Ende einer übrig.
   S.fall = {k,h,L:[{nm,k}],w,sp:[[Merkmal,ja]],o,t} */
const MM=[['jung','nicht mehr jung'],['nachts wach','schläft nachts'],['hat Kinder','keine Kinder'],['werkelt gern','zwei linke Hände'],['hat ein Tier','kein Tier'],['gut bei Kasse','knapp bei Kasse']],
 MB=['100001','110000','001010','000100','010001','110100','000110','110011','000010','010100','001000','000001'],
 SPU=[[['Auf der Kamera sieht man Turnschuhe und Kopfhörer.','Der Zettel ist voller Abkürzungen, die nur junge Leute benutzen.'],['Die Handschrift ist alt und schön, wie aus der Schule von früher.','Am Tatort lag ein Stofftaschentuch mit Bügelfalte.']],
  [['Es passierte um drei Uhr nachts, und jemand war hellwach.','Der Bäcker sah nachts um vier noch Licht und einen Schatten.'],['Es passierte am helllichten Tag. Nachtmenschen lagen da im Bett.','Um halb zehn abends war Ruhe, da ging der Täter schlafen.']],
  [['Am Tatort klebt ein Rest Gummibärchen in Kinderhöhe.','Jemand hat dabei leise ein Kinderlied gesummt.'],['Der Täter schimpfte über „die Bobbycars der anderen“.','Eine Zeugin ist sicher: ohne Kinder unterwegs.']],
  [['Die Schrauben sind sauber herausgedreht. Das kann nicht jeder.','Hier war Profi-Werkzeug im Spiel.'],['Alles wurde mit einem Buttermesser aufgehebelt. Sehr ungeschickt.','Der Täter hat sich beim Schrauben den Daumen verletzt.']],
  [['An der Klinke hängen Tierhaare.','Neben der Spur sind kleine Pfotenabdrücke.'],['Der Hund vom Nachbarn bellte den Täter an, er roch nach keinem Tier.','Der Täter muss niesen, sobald ein Tier in der Nähe ist.']],
  [['Am Tatort liegt ein Beleg über 48 € für ein Frühstück.','Es riecht nach teurem Parfüm.'],['Der Täter hat Pfandflaschen mitgenommen.','In der Tasche des Täters klimperten nur Münzen.']]],
 FA={paket:{n:'Die verschwundenen Pakete',t:h=>`In ${h.adr} verschwinden seit Wochen Pakete. Zuletzt ein Sprudler, zwei Paar Schuhe und ein lebensgroßer Pappaufsteller.`,s:'Die Pakete stapelten sich hinter der Tür. „Ich wollte sie alle noch abgeben.“'},
  brief:{n:'Die bösen Briefe',t:h=>`Jemand in ${h.adr} schreibt anonyme Briefe. In jedem steht ein Geheimnis, und leider stimmen sie alle.`,s:'Unter dem Bett lagen Klebestift, Schere und dreißig Zeitschriften.'},
  kasse:{n:'Die leere Hauskasse',t:h=>`Das Geld für das Hoffest in ${h.adr} ist weg. 640 € und die gute Keksdose.`,s:'Die Keksdose stand im Regal. Das Geld kommt in Raten zurück.'},
  graffiti:{n:'Die Nacht der Sprühdose',t:h=>`Über Nacht ist die Fassade von ${h.adr} voller lila Enten. Handwerklich gut, aber nicht bestellt.`,s:'An den Fingern war noch Lila. „Es sind Schwäne!“'},
  wasser:{n:'Der Wasserdieb',t:h=>`Der Wasserverbrauch in ${h.adr} hat sich verdreifacht. Jemand zapft heimlich den Hausanschluss an.`,s:'Im Schlafzimmer stand ein Whirlpool für sechs Personen.'},
  strom:{n:'Der Ausfall um acht',t:h=>`Jeden Abend Punkt acht fliegt in ${h.adr} die Hauptsicherung, immer beim Krimi. Jemand macht das mit Absicht.`,s:'„Ich wollte nur, dass alle mal miteinander reden.“'},
  zwerg:{n:'Entführt: der Gartenzwerg',t:h=>`Der Gartenzwerg von ${h.adr} ist weg. Heute kam ein Foto: Er steht vor dem Eiffelturm. Dazu eine Forderung über 200 €.`,s:'Der Zwerg war nie in Paris. Es war eine Fototapete.'}};
function fallNeu(S,h){const L=[];for(const m of h.mt.slice().sort(()=>Math.random()-.5))if(L.length<5&&!m.kl&&!L.some(x=>x.k===m.k))L.push({nm:m.nm,k:m.k});if(L.length<3)return false;const K=Object.keys(FA),l=S.lF||[],k=pick(K.filter(x=>!l.includes(x)));S.lF=[k,...l].slice(0,4);S.fall={k,h:h.id,L,w:ri(0,L.length-1),sp:[],t:5*MON,neu:1,tx:FA[k].t(h)};S.nF=S.time+rnd(11,17)*MON;S.feed++;say(S,`${FA[k].n}: Wer in ${h.adr} war das?`,'n',h.id);return true}
const spurC=S=>nice((40+S.fall.sp.length*70)*(.7+S.lv*.35)),passt=(S,x)=>S.fall.sp.every(([d,j])=>+MB[x.k][d]===j);
// Eine Spur schließt nach Möglichkeit jemanden aus, sonst wäre sie langweilig
function fallSpur(S){const f=S.fall;if(!f||f.sp.length>4)return no('');const c=spurC(S);if(S.cash<c)return fehlt(S,c);const T0=MB[f.L[f.w].k],R=f.L.filter(x=>passt(S,x)),D=[0,1,2,3,4,5].filter(d=>!f.sp.some(s=>s[0]===d)),g=D.filter(d=>{const n=R.filter(x=>MB[x.k][d]!==T0[d]).length;return n&&(n<R.length-1||R.length<3||f.sp.length>1)}),d=pick(g.length?g:D);pay(S,c,'Ereignisse');f.sp.push([d,+T0[d],pick(SPU[d][T0[d]==='1'?0:1])]);return ok('')}
function fallWahl(S,i){const f=S.fall,x=f&&f.L[+i];if(!x)return no('');const h=S.h[f.h],w=f.L[f.w],r=+i===f.w,m=h.o==='me'&&h.mt.find(m=>m.nm===x.nm&&m.k===x.k);S.fall=null;S.feed++;if(r){const g=nice((700+miete(S,h)*2)*(6-f.sp.length)/3);S.cash+=g;rf(S,3);for(const y of h.mt)vt(y,y===m?-10:12);lau(h,14);S.z.fall=(S.z.fall||0)+1;S.fe={r:1,k:f.k,nm:x.nm,g};return ok('')}
 if(m)vt(m,-40);lau(h,-14);rf(S,-3);if(chance(.45))klSpaeter(S,1,'leumund',h,nice(miete(S,h)*4),x.nm);S.fe={r:0,k:f.k,nm:x.nm,w:w.nm};return ok('')}
function fallLass(S){const f=S.fall;if(!f)return no('');const h=S.h[f.h];S.fall=null;lau(h,-10);for(const y of h.mt)vt(y,-6);return ok('Du hältst dich raus. Im Haus misstraut jetzt jeder jedem.')}

/* ---------- Aufträge vom Rathaus: freiwillig, mit Frist ---------- */
const AUFT={
 fam:{n:'Platz für Familien',t:n=>`Die Stadt sucht Wohnungen für Familien. Nimm ${n} neue Familien auf.`,n0:S=>ri(1,Math.min(4,S.lv)),z:10,f:(S,a)=>[(S.z.fam||0)-a.x,a.n]},
 sanier:{n:'Schandfleck weg',w:S=>mine(S).some(h=>bereit(h)&&h.zu<56),t:(n,h)=>`${h.adr} soll wieder schön werden. Bring das Haus auf ${n} % Zustand.`,n0:()=>82,hs:S=>pick(mine(S).filter(h=>bereit(h)&&h.zu<56)).id,z:11,f:(S,a)=>[S.h[a.h].o==='me'?S.h[a.h].zu:0,a.n]},
 laden:{n:'Lebendige Straßen',w:S=>mine(S).some(egOk),t:n=>`Leere Schaufenster machen traurig. Hab ${n} Läden, die gut laufen (ab 50 %).`,n0:S=>1+mine(S).filter(h=>eg(h)&&h.eg.g>=50).length,z:12,f:(S,a)=>[mine(S).filter(h=>eg(h)&&h.eg.g>=50).length,a.n]},
 voll:{n:'Keine leeren Wohnungen',w:S=>hz(S)>2,t:()=>'Wohnungen sind knapp. Vermiete alles, was du hast, bis nichts mehr frei ist.',n0:()=>1,z:7,f:S=>[mine(S).filter(bereit).every(h=>!frei(h)&&!h.wk)?1:0,1]},
 bau:{n:'Neue Wohnungen',w:S=>S.lv>2,t:n=>`Die Stadt wächst. Bau oder stock so auf, dass du ${n} Wohnungen mehr hast als heute.`,n0:S=>Math.max(4,Math.round(units(S)*.2)),z:14,x:units,f:(S,a)=>[units(S)-a.x,a.n]},
 ruhe:{n:'Ein gutes Zeugnis',t:n=>`Die Bürgermeisterin will dich als Vorbild zeigen. Bring deinen Ruf auf ${n}.`,w:S=>S.ruf<74,n0:S=>Math.min(80,Math.round(S.ruf)+9),z:12,f:(S,a)=>[S.ruf,a.n]}};
const aufSt=S=>{const a=S.at;if(!a)return null;const[v,m]=AUFT[a.k].f(S,a);return{v:Math.max(0,Math.min(m,v)),m,ok:v>=m}};
function auftrNeu(S){const K=Object.keys(AUFT).filter(k=>k!==S.lA&&(!AUFT[k].w||AUFT[k].w(S)));if(!K.length)return;const k=pick(K),A=AUFT[k],a={k,n:A.n0(S),st:0,t:2.2*MON};if(A.hs)a.h=A.hs(S);a.x=k==='fam'?S.z.fam||0:A.x?A.x(S):0;a.g=nice(Math.max(1500,cash(S).miete*1.1,S.lv*2600));a.z=A.z;a.tx=A.t(a.n,a.h!==undefined?S.h[a.h]:null);S.at=a;S.lA=k;S.nA=S.time+rnd(13,20)*MON;S.feed++;say(S,`Das Rathaus hat einen Auftrag für dich: ${A.n}.`,'n')}
function auftrag(S,j){const a=S.at;if(!a||a.st)return no('');if(j==='nein'){S.at=null;return ok('Das Rathaus fragt jemand anderen.')}a.st=1;a.t=a.z*MON;a.x=a.k==='fam'?S.z.fam||0:AUFT[a.k].x?AUFT[a.k].x(S):0;return ok(`Angenommen. Du hast ${a.z} Monate.`)}
function auftrTick(S,dt){const a=S.at;if(!a)return;a.t-=dt;if(a.st&&aufSt(S).ok){S.cash+=a.g;rf(S,4);S.z.auf=(S.z.auf||0)+1;S.at=null;say(S,`Auftrag geschafft: ${AUFT[a.k].n}. Das Rathaus zahlt ${eur(a.g)}.`,'g');return}if(a.t<=0){S.at=null;if(a.st){rf(S,-5);say(S,`Auftrag verpasst: ${AUFT[a.k].n}. Die Bürgermeisterin ist enttäuscht.`,'w')}}}

/* ---------- Aktien ----------
   S.kurs[k] = {p,f,h}: p = Kurs, f = wohin er zieht, h = Verlauf (2 Punkte je Monat). S.dep[k] = {n,e}: Stück und was sie gekostet haben */
const AKTI={
 fonds:{n:'Stadtfonds',d:'40 Firmen in einem Papier. Wächst langsam, stürzt selten.',v:.012,w:.0052,dv:.0022,r:1,p:100},
 bank:{n:'Nordbank',d:'Verdient an Krediten. Steigt, wenn die Zinsen steigen.',v:.024,w:.0045,dv:.0038,r:2,p:42},
 bau:{n:'Bauwerk AG',d:'Baut Häuser. Mag Zuzug, leidet in der Baustoffkrise.',v:.032,w:.0062,dv:.0025,r:2,p:68},
 kron:{n:'Kronberg Immobilien',d:'Folgt den Hauspreisen in der Stadt.',v:.026,w:.005,dv:.0034,r:2,p:120},
 hai:{n:'Immo-Hai AG',d:'Rico Hais Firma. Große Klappe, große Sprünge.',v:.06,w:.0068,dv:0,r:3,p:23},
 sol:{n:'Solarwind',d:'Junge Technikfirma. Kann sich verdoppeln oder halbieren.',v:.078,w:.0085,dv:0,r:3,p:15}};
const AK=Object.keys(AKTI),NEWS={bank:[['Die Nordbank meldet Rekordgewinn.',1.14],['Die Nordbank hat sich bei einem Großkredit verzockt.',.8]],bau:[['Bauwerk AG baut das neue Stadion.',1.2],['Bauwerk AG hat eine Brücke falsch herum gebaut.',.78]],kron:[['Kronberg vermietet drei Türme auf einen Schlag.',1.15],['Bei Kronberg stehen zwei Bürotürme leer.',.82]],hai:[['Rico Hai kündigt einen Turm mit Haifischbecken an. Die Börse jubelt.',1.4],['Hausdurchsuchung bei Immo-Hai. Rico spricht von einem Missverständnis.',.6]],sol:[['Solarwind hat ein neues Modul erfunden.',1.55],['Bei Solarwind brennt das Lager.',.58]],fonds:[]};
function kursStart(S){S.kurs={};for(const k of AK){const p=AKTI[k].p*rnd(.9,1.1),h=[];let q=p*rnd(.86,.98);for(let i=0;i<24;i++){q+=(p-q)*.12+q*rnd(-1,1)*AKTI[k].v;h.push(+q.toFixed(2))}S.kurs[k]={p:h[23],f:p,h}}}
function kursTick(S,dt){if(!S.kurs)kursStart(S);S.kT=(S.kT||0)-dt;if(S.kT>0)return;S.kT=5;const m=5/MON,w=S.welt?S.welt.k:'';S.kZ=(S.kZ||0)+1;
 for(const k of AK){const A=AKTI[k],K=S.kurs[k];let z=1;if(w==='crash')z=k==='kron'?.72:k==='hai'?.6:k==='bank'?.85:.9;else if(w==='zins')z=k==='bank'?1.2:k==='bau'||k==='sol'?.84:.93;else if(w==='bau')z=k==='bau'?.76:1;else if(w==='zuzug')z=k==='bau'?1.16:k==='kron'?1.1:1.03;else if(w==='flaute')z=k==='kron'?.88:.97;
  const st=AKTI[k].p*Math.pow(1+A.w,Math.min(400,S.time/MON));K.f*=1+(A.w+(st/K.f-1)*.02)*m;K.p=Math.max(A.p*.08,K.p+(K.f*z-K.p)*.16*m*2+K.p*rnd(-1,1)*A.v*Math.sqrt(m)*1.7);if(S.kZ%3===0){K.h.push(+K.p.toFixed(2));if(K.h.length>48)K.h.shift()}}
 if(chance(.05*m*3)){const k=pick(AK.filter(k=>NEWS[k].length)),n=pick(NEWS[k]);S.kurs[k].f*=n[1];S.kurs[k].p*=1+(n[1]-1)*.55;say(S,n[0],'n')}}
const kursG=(S,k)=>S.kurs&&S.kurs[k]?S.kurs[k].p:AKTI[k].p,depot=S=>{let a=0;for(const k in S.dep||{})a+=S.dep[k].n*kursG(S,k);return a};
function aktie(S,k,g){if(!Object.hasOwn(AKTI,k)||S.lv<2)return no('Aktien gibt es ab dem Kellerbüro.');g=Math.floor(+g);if(!(g>=100))return no('');if(S.cash<g)return fehlt(S,g);pay(S,g,'Aktien');const D=S.dep||(S.dep={}),d=D[k]||(D[k]={n:0,e:0});d.n+=g*.99/kursG(S,k);d.e+=g;S.z.akt=(S.z.akt||0)+1;return ok(`${AKTI[k].n} für ${eur(g)} gekauft. 1 % Gebühr ist weg.`)}
function aktieV(S,k,a){const d=(S.dep||{})[k];a=clamp((+a||100)/100,.01,1);if(!d)return no('');const g=d.n*a*kursG(S,k)*.99,e=d.e*a;S.cash+=g;d.n*=1-a;d.e*=1-a;if(a>=1||d.n*kursG(S,k)<1)delete S.dep[k];return ok(`Verkauft für ${eur(g)}. ${g>=e?'Gewinn':'Verlust'}: ${eur(Math.abs(g-e))}.`)}

/* ---------- Eigene Geschäfte ---------- c = Preis je Stufe, e = Gewinn im Monat je Stufe, f = was gerade gut oder schlecht läuft */
const BIZ={
 wasch:{n:'Waschsalon',i:'topf',c:16000,e:330,lv:3,d:'Läuft besser, je mehr Mieter du hast',f:S=>[clamp(.5+bew(S)/60,.5,1.5),bew(S)>30?'viele Mieter waschen hier':'mehr Mieter bringen mehr Wäsche']},
 lager:{n:'Möbellager',i:'koffer',c:28000,e:520,lv:3,d:'Ruhiges Geschäft, bringt fast immer gleich viel',f:()=>[1,'läuft gleichmäßig']},
 hand:{n:'Handwerksfirma',i:'hammer',c:48000,e:820,lv:3,d:'Firmen arbeiten für dich 12 % billiger',f:S=>S.welt?.k==='bau'?[.4,'Baustoffe sind gerade teuer']:S.welt?.k==='zuzug'?[1.4,'alle wollen bauen']:[1,'normale Auftragslage']},
 ferien:{n:'Ferienwohnungen',i:'sonne',c:70000,e:1350,lv:3,d:'Im Sommer viel, im Winter wenig',f:S=>[[.35,1,1.8,.95][jz(S)],['im Winter kommt kaum jemand','es geht langsam los','Hochsaison','Nachsaison'][jz(S)]]},
 solar:{n:'Solarfirma',i:'blitz',c:110000,e:1900,lv:3,d:'Verdient gut, wenn Strom teuer ist',f:S=>[(jz(S)===0?.6:jz(S)===2?1.25:1)*(S.en&&S.en.f>1.2&&S.en.t>S.time?1.5:1),jz(S)===0?'wenig Sonne':'die Sonne scheint']},
 park:{n:'Parkhaus',i:'auto',c:190000,e:3000,lv:4,d:'Sicheres Geld aus der City',f:S=>[S.welt?.k==='flaute'?.8:1.05,'gut gefüllt']}};
const bizC=(S,k)=>nice(BIZ[k].c*Math.pow(1.25,((S.biz||{})[k]||0))),bizE1=(S,k)=>((S.biz||{})[k]||0)*BIZ[k].e*BIZ[k].f(S)[0]*((S.bz||{})[k]>S.time?.15:1),bizE=S=>{let a=0;for(const k in S.biz||{})a+=bizE1(S,k);return a},bizW1=(S,k)=>{let a=0;for(let i=0;i<((S.biz||{})[k]||0);i++)a+=BIZ[k].c*Math.pow(1.25,i);return a*.7},bizW=S=>{let a=0;for(const k in S.biz||{})a+=bizW1(S,k);return a};
function biz(S,k){const B=Object.hasOwn(BIZ,k)&&BIZ[k];if(!B)return no('');if(S.lv<B.lv)return no(`Dafür brauchst du: ${ZEN[B.lv].n}.`);const l=(S.biz||{})[k]||0;if(l>2)return no('Größer geht es nicht.');const c=bizC(S,k);if(S.cash<c)return fehlt(S,c);pay(S,c,'Geschäfte');(S.biz||(S.biz={}))[k]=l+1;S.z.biz=(S.z.biz||0)+1;return ok(l?`${B.n} ausgebaut auf Stufe ${l+1}.`:`${B.n} eröffnet. Glückwunsch!`)}
function bizV(S,k){if(!(S.biz||{})[k])return no('');const g=nice(bizW1(S,k));S.cash+=g;delete S.biz[k];return ok(`${BIZ[k].n} verkauft für ${eur(g)}.`)}
const BIP={wasch:'Im Waschsalon ist ein roter Socken in 40 Maschinen geraten',lager:'Im Möbellager sind die Motten',hand:'Die Handwerksfirma hat ein Bad im falschen Haus gebaut',ferien:'Ein Gast hat die Ferienwohnung mit einem Lama geteilt',solar:'Ein Hagelsturm hat die Solarmodule zerlegt',park:'Im Parkhaus ist die Schranke auf einen Porsche gefallen'};
function geldMonat(S){for(const k in S.dep||{}){const g=S.dep[k].n*kursG(S,k)*AKTI[k].dv;if(g>0){S.cash+=g;S.dv=(S.dv||0)+g}}for(const k in S.biz||{})if(!((S.bz||{})[k]>S.time)&&chance(.018)){(S.bz||(S.bz={}))[k]=S.time+2.5*MON;say(S,`${BIP[k]}. Zwei Monate lang kommt fast nichts rein.`,'w')}}
// Bevor die Bank ein Haus nimmt, werden Aktien und Geschäfte zu Geld gemacht
function notverkauf(S){const a=depot(S)*.97,b=bizW(S)*.8;if(a+b<1)return false;S.cash+=a;S.dep=null;if(S.cash<0&&b){S.cash+=b;S.biz=null;say(S,'Du warst zu lange im Minus. Deine Aktien und Geschäfte sind verkauft.','w')}else say(S,'Du warst zu lange im Minus. Deine Aktien sind verkauft.','w');return true}

/* ---------- Analyse: was die Zahlen sagen ---------- */
const mMittel=(S,v)=>{const L=sicht(S).filter(h=>h.v===v&&woh(h)&&!uni(h)),a=L.slice(0,24).map(h=>wertO(S,h)/Math.max(1,miete(S,{...h,q:0})*we(h)*12));return a.length?a.reduce((x,y)=>x+y,0)/a.length:9};
// Ein Haus unter der Lupe: rd = was das eigene Geld darin im Jahr bringt (in %), v = Rat, g = Grund
function anaH(S,h){const nt=netto(S,h),ra=h.kr?h.kr.r:0,w=wert(S,h),ek=Math.max(w*.08,w-(h.kr?h.kr.s:0)),m=nt-ra,rd=m*12/ek*100,vm=netto(S,{...voll(S,h),q:h.q}),ren=alC(S,h),nach0=netto(S,{...h,b5:Object.fromEntries(BK.map(k=>[k,Math.max(h.b5[k],90)]))}),plus=nach0-nt;let v='halten',g='Läuft gut. Hier musst du gerade nichts tun.';
 if(h.wk)v='reno',g='Eine Wohnung ist zerstört und bringt nichts.';else if(h.def&&!h.def.w)v='reno',g=`${h.def.t}: Jeder Monat Warten kostet Laune und kann zur Klage führen.`;else if(frei(h)&&bereit(h))v='voll',g=`${frei(h)} ${frei(h)>1?'Wohnungen stehen':'Wohnung steht'} leer. Voll vermietet wären es ${eur(vm-nt)} mehr im Monat.`;
 else if(h.zu<52)v='reno',g=`Der Zustand ist schlecht. Eine Sanierung kostet ${eur(ren)} und macht das Haus ${eur(Math.max(0,wert(S,{...h,b5:Object.fromEntries(BK.map(k=>[k,90])),zu:90})-w))} wertvoller.`;
 else if(h.n&&h.q<3&&h.l>66&&laune(S,h,h.q+1)>54&&!(h.fair>S.time))v='miete',g='Die Leute sind zufrieden, obwohl du wenig verlangst. Eine Stufe mehr ist drin.';else if(h.q>2&&h.l<48)v='runter',g='Die Miete ist hoch und die Laune schlecht. Das endet mit Auszug oder Klage.';
 else if(m<0)v='weg',g=`Das Haus kostet dich ${eur(-m)} im Monat, obwohl es vermietet ist.`;else if(we(h)<=2&&S.lv>2&&hz(S)>=ZEN[S.lv].max-1)v='tausch',g='Bringt gutes Geld, belegt aber einen der letzten Plätze in deinem Büro. Ein größeres Haus bringt dort mehr.';return{nt,ra,m,w,ek,rd,v,g,ren,plus}}
// Kleines Haus gegen großes: Verkaufserlös als Eigenkapital, der Rest kommt von der Bank
function tausch(S,h){const e=sellP(S,h);if(e<3000)return null;const a=anaH(S,h);let b=null;for(const o of S.off){const x=S.h[o.h];if(we(x)<=we(h)||o.art==='blind')continue;const l=leihe(S,x,o.p,.8),ek=o.p*(1+NEB)-l;if(ek>S.cash*.8+e)continue;const m=netto(S,{...voll(S,x),q:0,b5:{...x.b5}})-l*rateF(S);if(m>a.m&&(!b||m>b.m))b={id:x.id,adr:x.adr,p:o.p,l,ek,m,we:we(x)}}return{e,m:a.m,b}}
// Kennzahlen vor dem Kauf. fk = Kaufpreis in Jahresmieten, sz = drei schlechte Tage
function kennz(S,h,p){const r=rechne(S,h,p),w=weiss(S,h),jm=miete(S,{...h,q:0})*we(h)*12,m=r.freiGut,eine=miete(S,h)*1.02;return{fk:p/Math.max(1,jm),fm:mMittel(S,h.v),nr:r.gut*12/(p+r.neb)*100,rd:m*12/Math.max(1,r.ek)*100,m,sz:[['Eine Wohnung steht leer',m-eine],['Zinsen steigen um 5 % im Jahr',m-r.l*.0042],['Großer Schaden im ersten Jahr',m-(w.g?.35:.8)*5200*menge(h)*h.la/12-140]]}}
// Kreditlage: q = Schulden gemessen am Besitz, l = Rate gemessen an dem, was die Häuser bringen
function kredit(S){const C=cash(S),d=S.debt+hyp(S),w=hw(S)+depot(S)+bizW(S),n=C.miete+C.biz-C.kosten,r=C.rate+C.zins,L=Math.max(0,((mine(S).reduce((a,x)=>a+(bereit(x)?netto(S,x):0),0)-lohn(S)-buero(S))*.85-C.rate-C.zins)/rateF(S));return{d,w,q:d/Math.max(1,w),r,n,l:r/Math.max(1,n),mehr:Math.max(0,Math.min(L,hw(S)*.8-d)),st:C.sum-d*.0042,sum:C.sum,pol:(r+C.lohn+C.buero+C.kosten),mon:S.cash/Math.max(1,r+C.lohn+C.buero+C.kosten)}}

/* ---------- Berater ---------- */
const BEV={rolf:{n:'Onkel Rolf',b:'Hatte mal einen Kiosk',w:90,lv:1,d:'Billig und herzlich. Etwa jeder dritte Tipp ist nur Bauchgefühl, und das sagt er auch.'},sander:{n:'Frau Sander',b:'Steuerberaterin',w:420,lv:2,d:'Vorsichtig. Warnt früh vor Schulden, Klagen und zu wenig Geld auf dem Konto.'},falk:{n:'Herr Falk',b:'Finanzberater',w:1500,lv:3,d:'Rechnet alles durch: verkaufen, tauschen, anlegen, größer werden.'}};
function berater(S,k){if(k==='weg'){if(!S.be)return no('');const n=BEV[S.be.k].n;S.be=null;return ok(`${n} wünscht dir viel Glück.`)}const B=Object.hasOwn(BEV,k)&&BEV[k];if(!B||S.lv<B.lv||S.be&&S.be.k===k)return no('');S.be={k,ab:S.time};S.z.ber=1;return ok(`${B.n} setzt sich zu dir und schlägt die Mappe auf.`)}
/* Tipps: a = Bereich, p = Dringlichkeit, t = Rat, d = Grund, l = was man daraus lernt, go = wohin der Knopf führt */
function tipps(S){const k=S.be&&S.be.k,T=[],K=kredit(S),H=mine(S).filter(bereit),A=H.map(h=>[h,anaH(S,h)]),add=(a,p,t,d,l,go,b)=>T.push({a,p,t,d,l,go,b});
 for(const x of S.kl||[])if(!x.ich)add('r',95,`Kümmere dich um die Klage: ${KL[x.a].n}`,x.q>55?`Du gewinnst wahrscheinlich (${Math.round(x.q)} %). Kämpfen lohnt sich.`:x.q<35?`Deine Chance liegt bei nur ${Math.round(x.q)} %. Ein Vergleich über ${eur(klC(S,x).v)} ist billiger als eine Niederlage.`:'Es steht auf der Kippe. Sammle Beweise, bevor du entscheidest.','Vergleichen heißt: weniger zahlen, dafür sicher. Je besser die Beweise, desto billiger der Vergleich.',['klage',x.id]);
 if(K.sum<0)add('r',92,'Du machst jeden Monat Minus',`${eur(-K.sum)} fehlen im Monat. Bei deinem Konto reicht das noch ${Math.max(0,Math.floor(S.cash/-K.sum))} Monate.`,'Ein reicher Vermieter kann trotzdem pleitegehen: wenn das Geld in Häusern steckt und auf dem Konto nichts liegt.',['zahlen','geld']);
 if(K.mon<1.5&&K.pol>500)add('r',80,'Leg ein Polster an',`Dein Konto deckt nur ${K.mon.toFixed(1).replace('.',',')} Monate Kosten. Drei sollten es sein.`,'Das Polster ist kein totes Geld. Es verhindert, dass du im falschen Moment verkaufen musst.',['zahlen','kredit']);
 if(K.l>.6)add('r',78,'Deine Raten sind zu hoch',`Von 100 €, die deine Häuser bringen, gehen ${Math.round(K.l*100)} € an die Bank.`,'Unter 50 € ist gesund. Darüber reicht ein Leerstand, und es wird eng.',['zahlen','kredit']);
 for(const[h,a]of A){if(a.v==='voll')add('h',70+Math.min(8,frei(h)),`Vermiete ${h.adr}`,a.g,'Leerstand ist der teuerste Fehler: Die Kosten laufen weiter, die Miete nicht.',['haus',h.id,'mieter']);else if(a.v==='reno'&&(h.def||h.wk||S.cash>a.ren*.5))add('h',h.def||h.wk?76:52,`Richte ${h.adr} her`,a.g,'Dach zuerst: Ein dichtes Dach verhindert die meisten Schäden.',['haus',h.id,'reno']);else if(a.v==='miete')add('h',48,`Verlang etwas mehr in ${h.adr}`,a.g,'10 % mehr Miete kosten Laune. Bei zufriedenen Mietern merkst du davon fast nichts.',['haus',h.id,'miete']);else if(a.v==='runter')add('r',66,`Geh in ${h.adr} mit der Miete runter`,a.g,'Ein Auszug kostet mehr als eine Stufe weniger Miete.',['haus',h.id,'miete']);else if(a.v==='weg'||a.v==='tausch'){const t=tausch(S,h);add('g',46,t&&t.b?`Tausch ${h.adr} gegen ${t.b.adr}`:`Denk über den Verkauf von ${h.adr} nach`,t&&t.b?`Verkauf bringt ${eur(t.e)}. Mit Kredit reicht das für ${t.b.we} Wohnungen: ${eur(t.b.m)} statt ${eur(t.m)} im Monat.`:a.g,'Kleine Häuser verstopfen dein Büro. Der Erlös ist Eigenkapital für ein größeres Haus.',t&&t.b?['haus',t.b.id]:['haus',h.id,'verkauf'])}}
 const n=ZEN[S.lv+1];if(n&&hz(S)>=ZEN[S.lv].max-1)add('g',60,`Bau dein Büro aus: ${n.n}`,`Mehr als ${ZEN[S.lv].max} Häuser schaffst du jetzt nicht.`,'Wachstum braucht Verwaltung. Größere Büros kosten aber jeden Monat mehr.',['zentrale','ausbau']);
 const gut=S.off.map(o=>{const h=S.h[o.h];if(kannKaufen(S,h))return null;const r=rechne(S,h,o.p);return r.ek<S.cash*.8&&r.freiGut>0?{o,h,r}:null}).filter(Boolean).sort((a,b)=>b.r.freiGut/b.r.ek-a.r.freiGut/a.r.ek)[0];
 if(gut)add('g',58,`Sieh dir ${gut.h.adr} an`,`Voll vermietet blieben etwa ${eur(gut.r.freiGut)} im Monat bei ${eur(gut.r.ek)} eigenem Geld. Prüfen musst du trotzdem.`,'Rechne immer mit dem Geld, das nach Rate und Kosten übrig bleibt, nicht mit der Miete.',['haus',gut.h.id]);
 const viel=S.cash-K.pol*4;if(viel>8000&&!gut&&S.lv>1)add('g',44,'Dein Geld liegt faul herum',`${eur(viel)} mehr, als du als Polster brauchst. Ein Fonds oder ein eigenes Geschäft bringt dafür etwas ein.`,'Kredit mit hohem Zins zuerst tilgen, dann anlegen. Mehr als der Zins bringen Aktien selten sicher.',['zahlen','anlegen']);
 const D=S.dep||{},dg=depot(S);for(const x in D)if(AKTI[x].r===3&&D[x].n*kursG(S,x)>dg*.6&&dg>5000)add('r',50,`Zu viel ${AKTI[x].n}`,'Mehr als die Hälfte deiner Aktien steckt in einem wackligen Papier.','Streuen: Wer viele Papiere hat, verliert nie alles auf einmal.',['zahlen','anlegen']);
 const le=H.find(h=>egOk(h)&&!h.eg&&frei(h)&&S.cash>egC(S,h)*1.6)||H.find(h=>h.eg&&!h.eg.k);if(le)add('g',47,`Mach einen Laden in ${le.adr} auf`,`Unten bringt ein Laden etwa ${eur(egP(S,le,'cafe')*.85)} im Monat, eine Wohnung ${eur(miete(S,le))}.`,'Läden zahlen mehr als Wohnungen, können aber pleitegehen. Zwei gleiche in einem Viertel nehmen sich die Kunden weg.',['haus',le.id,'laden']);
 if(S.welt){const w={crash:['Jetzt kaufen','Häuser sind gerade billig. Wer Geld hat, greift zu.','Kaufen, wenn alle Angst haben. Dafür braucht man ein Polster.',['portal']],zins:['Warte mit neuen Krediten','Zinsen sind gerade doppelt so hoch, und die Rate bleibt dann so.','Die Rate wird beim Kauf festgelegt. Ein paar Monate Geduld sparen viel Geld.',['zahlen','kredit']],bau:['Verschiebe große Baustellen','Baustoffe kosten gerade fast ein Drittel mehr.','Nur Notfälle reparieren, den Rest später.',['haeuser']],zuzug:['Jetzt neu vermieten','Viele suchen. Du kannst Bewerber genauer aussuchen.','Bei großer Nachfrage zählt der bessere Mieter, nicht der schnellste.',['haeuser']],flaute:['Halte deine Mieter','Wer jetzt auszieht, wird schwer zu ersetzen.','In der Flaute ist gute Laune mehr wert als hohe Miete.',['haeuser']]}[S.welt.k];if(w)add('g',62,...w)}
 T.sort((a,b)=>b.p-a.p);{const l={};for(let i=0;i<T.length;i++){const t=T[i];if(t.p<90&&l[t.l])T.splice(i--,1);l[t.l]=1}}if(k==='rolf'){const L=T.filter(t=>t.a!=='g'||t.p>55).slice(0,2),m=mNr(S);const F=[['Kauf Solarwind, alles!','Mein Nachbar hat gehört, das geht durch die Decke.',['zahlen','anlegen']],['Lass den Gutachter weg','Der findet nur Sachen. Früher haben wir einfach geklopft.',['portal']],['Erhöh überall die Miete','Die gewöhnen sich dran. Glaub ich.',['haeuser']],['Freitags kauft man keine Häuser','Freitags hab ich immer Pech gehabt.',['portal']],['Eine Kneipe gehört in jedes Haus','Da ist wenigstens was los!',['haeuser']]];if(m%3!==1){const f=F[m%F.length];L.push({a:'b',p:40,t:f[0],d:f[1],l:'Bauchgefühl ist kein Beweis. Prüf die Zahlen selbst, bevor du auf so einen Tipp hörst.',go:f[2],b:1})}return L.slice(0,3)}
 if(k==='sander')return T.filter(t=>t.a!=='g').slice(0,4);return T.slice(0,6)}

/* ---------- Mehr Entscheidungen ---------- f = nur als Fortsetzung, nm = Name dafür */
const dann=(S,mon,nm,h)=>{(S.dn||(S.dn=[])).push({t:mon*MON,nm,h:h.id})},schaden=(S,h,t,k,f)=>{if(!h.def)h.def={t,k,c:nice(we(h)*200*h.la*f+300)};fx(S,'defekt',h)},viele=(S,h)=>nice(miete(S,h)*Math.max(2,Math.min(9,we(h))));
EV.push(
 {x:'krypto',t:(h,a)=>`${wer(a)} hat zwanzig Rechner laufen. Die Wohnung hat 41 Grad, die Katze der Nachbarn liegt nur noch dort vor der Tür. ${a.nm} bietet dir an, mitzuverdienen.`,o:[
  ['Beteiligen und den Keller vermieten',(S,h)=>{const m=EA(S,h);if(chance(.45)){const g=viele(S,h)*3;S.cash+=g;if(m){m.bd*=.6;heil(m);vt(m,16)}return`Der Kurs explodiert. Dein Anteil: ${eur(g)}. Danach verkauft ${m?m.nm:'er'} die Rechner und macht Urlaub.`}schaden(S,h,'Zähler verschmort','heiz',1.6);rest(h,-10,m);return'Der Kurs ist abgestürzt und der Zähler verschmort. Beides am selben Abend.'},mi(1.4),[['kann viel bringen',0],['Brandgefahr',-1]]],
  ['Eigenen Stromzähler verlangen',(S,h)=>{const m=EA(S,h);if(m&&chance(.68)){heil(m);vt(m,-6);return'Nach der ersten Rechnung stehen die Rechner im Netz zum Verkauf.'}if(m)weg(S,h,m,m.n);return'Er zieht aus. Zwanzig Rechner in einem Kleinwagen.'},()=>240,[['löst das Problem',1],['Mieter geht vielleicht',-1]]],
  ['Weiterlaufen lassen',(S,h)=>{const m=EA(S,h);if(m){m.sx+=1.5;m.bd+=10}rest(h,-7,m);pay(S,mi(1.2)(S,h),'Reparaturen');return'Die Stromrechnung kommt. Sie hat ein Komma an einer Stelle, an der sonst keins ist.'},0,[['Strom wird teuer',-1],['Schaden wächst',-1]]]]},
 {x:'kueche',t:(h,a)=>`${wer(a)} kocht abends für vierzig Gäste. In der eigenen Wohnung, ohne Erlaubnis. Eine Zeitung nennt es „das beste Restaurant der Stadt, dritter Stock links“.`,o:[
  ['Ein richtiges Lokal einrichten',(S,h)=>{const m=EA(S,h);if(m){m.bd*=.5;heil(m);vt(m,40)}if(egOk(h)&&!h.eg&&m){const i=h.mt.indexOf(m);if(we(h)>1){m.n--;h.n--;if(m.n<1)h.mt.splice(i,1);h.eg={k:'imbiss',g:82};fx(S,'fertig',h)}rf(S,2);return'Unten ist jetzt ein echtes Restaurant. Vor der Tür steht eine Schlange.'}rf(S,3);return'Du hilfst bei der Suche nach einem Lokal. Zur Eröffnung ist ein Tisch nach dir benannt.'},mi(4),[['wird legal',1],['kann richtig gut laufen',1],['teuer',-1]]],
  ['Freitags erlauben, sonst nicht',(S,h)=>{const m=EA(S,h);if(m){m.sx=Math.max(0,m.sx-2);m.st=1;vt(m,14)}rest(h,-4,m);folge(S,2,'hygiene',h);return'Freitags riecht es jetzt offiziell nach Gulasch.'},0,[['alle kommen halbwegs klar',1],['Amt könnte prüfen',-1]]],
  ['Küche verbieten',(S,h)=>{const m=EA(S,h);rest(h,-6,m);if(m&&chance(.6)){heil(m);vt(m,-25);return'Es gibt wieder Käsebrot. Die Nachbarn vermissen den Geruch, sagen sie.'}if(m)weg(S,h,m,m.n);return'Er zieht aus und nimmt die Rezepte mit. Das Haus trauert.'},0,[['Ruhe im Haus',1],['Nachbarn fanden es gut',-1]]]]},
 {x:'zoo',t:(h,a)=>`${wer(a)} vermisst Gisela. Gisela ist eine Tigerpython, drei Meter lang, und irgendwo in den Rohren. Im Erdgeschoss traut sich niemand mehr aufs Klo.`,o:[
  ['Reptilien-Experten rufen',(S,h)=>{const m=EA(S,h);rest(h,8,m);if(m){m.bd*=.6;heil(m);vt(m,18)}rf(S,1);return'Gisela lag hinter der Heizung und schlief. Sie wohnt jetzt im Zoo. Besuch ist sonntags.'},mi(1.7),[['sicher',1],['teuer',-1]]],
  ['Rohre mit Kamera absuchen',(S,h)=>{const m=EA(S,h);if(chance(.55)){rest(h,5,m);if(m)heil(m);return'Gefunden! Die Kamera hat auch drei Ringe und ein Gebiss entdeckt.'}rest(h,-12,m);hurt(h,'bad',10);return'Gisela mag die Kamera nicht. Es ist jetzt eine sehr kurze Kamera.'},()=>320,[['klappt jedes zweite Mal',0]]],
  ['Zettel aushängen: Bitte Deckel zu',(S,h)=>{const m=EA(S,h);rest(h,-20,m);rf(S,-3);const n=h.mt.find(x=>x!==m);if(n&&chance(.6))weg(S,h,n,1);return'Gisela taucht am Sonntag auf. Beim Kaffeekranz. In der Torte.'},0,[['kostet nichts',1],['Nachbarn ziehen aus',-1]]]]},
 {x:'koenig',t:(h,a)=>`${a.nm} hat in ${h.adr} das „Königreich Balkonien“ ausgerufen. Mit Fahne, Pass und eigener Währung. Die Miete kommt jetzt in Balkon-Talern.`,o:[
  ['Als Botschafter verhandeln',(S,h)=>{const m=EA(S,h);if(m&&chance(.55)){heil(m);m.r=0;vt(m,30);rf(S,3);return'Ihr unterschreibt einen Staatsvertrag: Euro gegen Anerkennung. Du bist jetzt Baron.'}if(m)vt(m,-6);return'Die Verhandlungen scheitern an der Frage, wer zuerst durch die Tür geht.'},()=>90,[['klappt oft',0],['gute Geschichte für die Zeitung',1]]],
  ['Räumungsklage gegen ein Königreich',(S,h)=>{const m=EA(S,h);if(m)klagen(m);rest(h,3,m);return'Der Richter hat dreimal nachgefragt, ob das ein Scherz ist.'},mi(1),[['dauert, wirkt sicher',1],['kostet',-1]]],
  ['Führungen durchs Königreich anbieten',(S,h)=>{const m=EA(S,h),g=viele(S,h);S.cash+=g;rest(h,-12,m);if(m)m.sx+=1;return`Touristen zahlen Eintritt: ${eur(g)}. Die Nachbarn müssen jetzt durch den Zoll.`},0,[['bringt Geld',1],['nervt das ganze Haus',-1]]]]},
 {x:'schrauber',t:(h,a)=>`${wer(a)} baut im Wohnzimmer eine Harley zusammen. Darunter wohnt jemand, dem seit gestern Öl in die Suppe tropft.`,o:[
  ['Garage im Hof anbieten',(S,h)=>{const m=EA(S,h);if(m){m.bd*=.6;heil(m);vt(m,30);m.st=0}rest(h,8,m);return'Die Harley zieht um. Zur Einweihung dreht er eine Runde mit der ganzen Nachbarschaft.'},mi(2.4),[['alle sind froh',1],['teuer',-1]]],
  ['Sofort alles rausräumen lassen',(S,h)=>{const m=EA(S,h);if(m&&chance(.5)){heil(m);vt(m,-22);return'Das Motorrad kommt durchs Fenster. Der Motor zuerst.'}if(m)weg(S,h,m,m.n);return'Er geht. Die Ölflecken bleiben.'},0,[['jedes zweite Mal gut',0],['Wohnung kann leiden',-1]]],
  ['Eine Probefahrt verlangen',(S,h)=>{const m=EA(S,h);if(m){vt(m,22);m.sx+=1.2;m.bd+=8}rest(h,-10,m);return'Es war großartig. Unten im Erdgeschoss ist die Suppe weiterhin schwarz.'},0,[['macht Spaß',1],['löst nichts',-1]]]]},
 // Größere Geschichten
 {w:(S,h)=>h.zu<70||S.time>900?1:0,g:1.4,t:h=>`Beim Aufräumen im Keller von ${h.adr} ist eine Wand umgefallen. Dahinter führt ein gemauerter Gang ins Dunkle. Er ist nicht auf den Plänen.`,o:[
  ['Mit Lampe und Helm hineingehen',(S,h)=>{dann(S,.7,'gang',h);return'Der Gang ist lang. Du findest eine Weinflasche von 1911 und einen Pfeil an der Wand.'},(S,h)=>nice(200*S.lv),[['niemand weiß, wohin er führt',0]]],
  ['Fachleute vom Museum rufen',S=>{rf(S,5);return'Ein alter Schmugglergang! Das Museum macht ein Schild an deine Tür.'},0,[['guter Ruf',1],['kein Geld',0]]],
  ['Zumauern',()=>'Drei Reihen Steine, und es hat ihn nie gegeben.',mi(.4),[['sicher und langweilig',0]]]]},
 {nm:'gang',w:()=>0,t:h=>`Der Gang von ${h.adr} endet unter dem Rathaus. Dort steht eine Kiste mit Akten: Pläne, welche Viertel die Stadt als Nächstes aufwertet.`,o:[
  ['Lesen, merken, zurücklegen',S=>{S.idx=clamp(S.idx*.97,.6,2);for(let i=0;i<3;i++)offer(S.rund||S);const o=S.off.slice(-3);for(const x of o){x.p=x.p0=nice(x.p*.8);x.min=nice(x.p*.9)}if(chance(.3))S.kw=(S.kw||[]).concat({t:4*MON,a:'kartell',h:S.start,x:nice(12000*S.lv)});return'Drei Besitzer wissen noch nicht, was ihre Häuser bald wert sind. Du schon. Sieh in den Angeboten nach.'},0,[['drei billige Angebote',1],['könnte vor Gericht enden',-1]]],
  ['Der Bürgermeisterin zurückgeben',S=>{rf(S,7);S.cash+=nice(1500*S.lv);return'Sie wird blass, dann rot, dann schreibt sie dir einen Finderlohn auf.'},0,[['ehrlich',1],['Finderlohn',1]]],
  ['An Rico Hai verkaufen',S=>{const g=nice(9000*S.lv);S.cash+=g;S.firm.hai.geld+=g*2;rf(S,-6);return`${eur(g)} in kleinen Scheinen. Rico kauft am nächsten Tag drei Häuser.`},0,[['viel Geld',1],['macht den Hai stärker',-1]]]]},
 {w:(S,h)=>S.lv>1&&(frei(h)>1||h.zu<45)?1:0,g:1.5,t:h=>`Acht junge Leute haben die leeren Räume in ${h.adr} besetzt. Sie haben ein Klavier, zwei Ziegen und einen Plan für den Innenhof.`,o:[
  ['Vertrag anbieten: Wohnen gegen Arbeit',(S,h)=>{for(const k of BK)h.b5[k]=Math.min(95,h.b5[k]+16);zus(h);rest(h,6);rf(S,3);dann(S,3,'hofkunst',h);return'Sie streichen, sägen und reparieren. Die Ziegen mähen den Rasen.'},0,[['Haus wird besser',1],['Wohnungen bringen erst nichts',-1]]],
  ['Von der Polizei räumen lassen',(S,h)=>{rf(S,-6);hurt(h,'fass',12);return'Das Klavier bleibt auf der Treppe stehen. Ein Video davon hat 400.000 Aufrufe.'},(S,h)=>nice(700*S.lv),[['schnell vorbei',1],['schlechte Presse',-1]]],
  ['Abwarten',(S,h)=>{hurt(h,'bad',9);rest(h,-9);if(chance(.5)){rf(S,2);return'Nach zwei Monaten ziehen sie weiter. Eine Ziege bleibt.'}return'Aus acht sind zwanzig geworden. Sie machen Musik. Viel Musik.'},0,[['kostet nichts',1],['Nachbarn leiden',-1]]]]},
 {nm:'hofkunst',w:()=>0,t:h=>`Der Innenhof von ${h.adr} ist jetzt ein Kunstwerk aus Türen, Lampen und Badewannen. Eine Galeristin aus Berlin will es kaufen und abbauen.`,o:[
  ['Verkaufen',(S,h)=>{const g=nice(6500*S.lv*rnd(.8,1.5));S.cash+=g;lau(h,-10);return`${eur(g)}, und der Hof ist wieder grau. Die Ziege sieht dich lange an.`},0,[['viel Geld',1],['Haus ist traurig',-1]]],
  ['Stehen lassen und den Hof öffnen',(S,h)=>{h.la=Math.min(h.la*1.06,3.2);lau(h,14);rf(S,5);return'Sonntags kommen die Leute aus der ganzen Stadt. Die Lage ist jetzt mehr wert.'},0,[['Haus wird dauerhaft wertvoller',1]]]]},
 {w:S=>S.lv>1&&!(S.en&&S.en.t>S.time)?1:0,g:1.6,t:()=>'Die Strompreise schwanken wie verrückt. Dein Versorger bietet dir an, den Preis für zwei Jahre festzulegen. Er ist etwas höher als heute.',o:[
  ['Preis festlegen',S=>{S.en={t:S.time+24*MON,f:1.08};return'Fest ist fest. Du schläfst gut, auch wenn der Preis fällt.'},0,[['Nebenkosten 8 % höher',-1],['zwei Jahre sicher',1]]],
  ['Beim schwankenden Preis bleiben',S=>{folge(S,rnd(1.5,3),'strom',S.h[S.ev.h]);return'Du sparst dir den Aufschlag. Mal sehen, wie der Winter wird.'},0,[['kann billiger werden',0],['kann viel teurer werden',0]]],
  ['Selbst Strom erzeugen',S=>{S.en={t:S.time+30*MON,f:.8};return'Auf jedem Dach ein paar Module. Der Zähler läuft rückwärts, wenn die Sonne scheint.'},S=>nice(900*S.lv+units(S)*140),[['Nebenkosten 20 % niedriger',1],['kostet jetzt viel',-1]]]]},
 {w:S=>S.lv>1&&!S.firm.hai.weg&&!(S.ka>S.time)?1:0,g:1.2,t:()=>'Rico Hai lädt dich zum Essen ein. „Wir zwei bieten uns ständig hoch. Lass uns das lassen. Ich halte mich zurück, du hältst dich zurück. Muss ja keiner wissen.“',o:[
  ['Einschlagen',S=>{S.ka=S.time+12*MON;if(chance(.5))klSpaeter(S,rnd(5,11),'kartell',S.h[S.start],nice(9000*S.lv+verm(S)*.015));return'Ihr stoßt an. Ein Jahr lang steigt Rico früh aus.'},0,[['Versteigerungen werden billiger',1],['verboten, kann vor Gericht enden',-1]]],
  ['Ablehnen',S=>{rf(S,1);return'„Schade“, sagt Rico und isst auch noch deinen Nachtisch.'},0,[['sauber geblieben',1]]],
  ['Aufnehmen und zur Zeitung bringen',S=>{if(chance(.55)){rf(S,6);S.firm.hai.geld*=.55;return'„Haifisch im Netz“ steht am Montag auf der Titelseite. Rico muss Strafe zahlen.'}rf(S,-3);return'Auf der Aufnahme hört man nur Besteck. Rico weiß jetzt, was du vorhattest.'},()=>120,[['trifft den Hai hart',1],['kann schiefgehen',-1]]]]},
 {w:(S,h)=>S.lv>1?1:0,g:1.1,t:h=>`Bei Bauarbeiten neben ${h.adr} liegt eine alte Fliegerbombe. Alle müssen raus, für mindestens eine Nacht. ${h.n>1?'Im Flur weinen Kinder, eine Katze sitzt auf dem Schrank.':'Der Mieter steht mit einem Koffer im Flur.'}`,o:[
  ['Hotel für alle bezahlen',(S,h)=>{rest(h,20);lau(h,14);rf(S,3);return'Es gab Frühstücksbuffet. Einige fragen, wann die nächste Bombe kommt.'},(S,h)=>nice(110*h.n+80),[['alle sind dir dankbar',1]]],
  ['Turnhalle der Stadt nutzen',(S,h)=>{rest(h,-4);return'Feldbetten, Linsensuppe und ein Mann, der im Schlaf Opern singt. Es ging gut.'},0,[['kostet nichts',1]]],
  ['Selbst bei der Entschärfung helfen',(S,h)=>{if(chance(.7)){rf(S,7);return'Du hältst die Taschenlampe. Hinterher zittern die Knie, und die Stadt redet von dir.'}hurt(h,'fen',30);hurt(h,'fass',14);return'Sie musste gesprengt werden. Alle leben. Die Fenster nicht.'},0,[['macht dich berühmt',1],['Haus kann leiden',-1]]]]},
 {w:(S,h)=>zwei(h,m=>[3,8].includes(m.k)&&!m.x,()=>true),g:1.2,t:(h,a)=>`${wer(a)} zieht ins Heim und lässt dir ein Bild da. „Hing immer überm Sofa.“ Ein Kunsthändler wird beim Anblick sehr still und bietet dir 3.000 € bar.`,o:[
  ['Sofort verkaufen',S=>{const g=nice(3000*Math.max(1,S.lv*.7));S.cash+=g;return`${eur(g)}. Der Händler rennt fast zum Auto.`},0,[['sicheres Geld',1],['vielleicht viel zu wenig',-1]]],
  ['Echtheit prüfen lassen',S=>{if(chance(.42)){const g=nice(24000*S.lv*rnd(.7,1.4));S.cash+=g;return`Ein echter Expressionist! Bei der Auktion: ${eur(g)}.`}return'Ein sehr schönes Poster. Aus einem Möbelhaus. 1987.'},S=>nice(1100*S.lv),[['kann ein Vermögen sein',1],['oder nichts',-1]]],
  ['Der Familie zurückgeben',(S,h)=>{const a=EA(S,h);if(a)vt(a,30);rf(S,5);return'Die Enkelin weint. Auf der Rückseite steht ein Liebesbrief.'},0,[['herzlich, guter Ruf',1]]]]},
 {w:S=>hz(S)>2&&S.lv>1?1:0,g:1.3,t:()=>'Die Stadt zahlt Zuschüsse für Sanierungen. Dein Bekannter vom Amt sagt: „Schreib einfach das Doppelte rein. Machen alle.“',o:[
  ['Ehrlich beantragen',S=>{const g=nice(2200*S.lv*rnd(.8,1.2));S.cash+=g;return`Vier Formulare, drei Stempel, ${eur(g)}.`},0,[['sicheres Geld',1]]],
  ['Das Doppelte reinschreiben',S=>{const g=nice(5000*S.lv);S.cash+=g;if(chance(.5))folge(S,rnd(3,6),'zuschuss',S.h[S.ev.h],g);return`${eur(g)} sind da. Dein Bekannter zwinkert.`},0,[['mehr Geld',1],['kann auffliegen',-1]]],
  ['Lassen, zu viel Papier',()=>'Du hast einen Nachmittag gewonnen.',0,[['nichts passiert',0]]]]},
 {w:(S,h)=>h.mt.length>2&&we(h)<=12?1:0,g:1.2,t:h=>`In ${h.adr} ist heimlich eine Schauspielerin eingezogen, die alle aus dem Krimi kennen. Vor der Tür stehen Fotografen. Einer bietet dir Geld für den Hintereingang.`,o:[
  ['Schlüssel geben',(S,h)=>{const g=nice(1800*S.lv);S.cash+=g;rf(S,-5);rest(h,-12);return`${eur(g)}. Am Freitag ist dein Treppenhaus in allen Zeitschriften, mit Wäscheständer.`},0,[['Geld sofort',1],['Verrat spricht sich herum',-1]]],
  ['Fotografen mit dem Gartenschlauch vertreiben',(S,h)=>{rest(h,12);lau(h,8);if(chance(.6)){rf(S,4);return'Sie lacht so laut, dass man es bis zur Kirche hört. In der Talkshow erzählt sie davon.'}klNeu(S,'sturz',h,straf(S,miete(S,h)*3),'Ein Fotograf');return'Eine Kamera war nicht wasserdicht. Der Fotograf hat einen Anwalt.'},0,[['alle feiern dich',1],['Kamera könnte kaputtgehen',-1]]],
  ['Sie um ein Hoffest-Konzert bitten',(S,h)=>{if(chance(.5)){lau(h,18);rf(S,3);return'Sie singt drei Lieder. Der Hof ist voll bis auf die Dächer.'}const m=h.mt[h.mt.length-1];weg(S,h,m,1);return'Sie zieht noch in der Nacht aus. Ohne Lied.'},()=>150,[['jedes zweite Mal ein Traum',0]]]]},
 {w:(S,h)=>h.b5.dach>35?1:0,g:1,t:h=>`Auf dem Dach von ${h.adr} brütet ein Storchenpaar. Das Dach darf jetzt niemand anfassen, sagt der Naturschutz. Unten stehen Leute mit Ferngläsern.`,o:[
  ['Kamera aufs Nest stellen',(S,h)=>{const g=nice(300*S.lv+500);S.cash+=g;rf(S,4);lau(h,8);return`Zwölftausend Leute sehen zu, wie die Störche schlafen. Spenden: ${eur(g)}.`},()=>220,[['guter Ruf',1]]],
  ['Nachts umsiedeln',(S,h)=>{if(chance(.4))return'Am Morgen sitzen sie auf dem Haus von Rico Hai. Auch gut.';rf(S,-8);pay(S,straf(S,nice(1500*S.lv)),'Strafen');return'Eine Vogelfreundin hat alles gefilmt. Der Storch auch.'},0,[['verboten',-1],['Dach ist frei',1]]],
  ['In Ruhe lassen',(S,h)=>{lau(h,4);return'Im Herbst fliegen sie los. Auf dem Gehweg liegt ein Dankeschön.'},0,[['nichts passiert',0]]]]},
 {w:S=>S.lv>2&&!S.biz?1:S.lv>2?.5:0,g:1,t:()=>'Eine junge Erfinderin zeigt dir ein Fahrrad, das Pakete ausliefert und dabei pfeift. Sie braucht Geld für die ersten zwanzig Stück und will dafür ein Drittel der Firma abgeben.',o:[
  ['Einsteigen',S=>{folge(S,rnd(4,8),'erfindung',S.h[S.ev.h],nice(6000*S.lv));return'Ihr schüttelt euch die Hände. Das Fahrrad pfeift.'},S=>nice(6000*S.lv),[['kann sich verfünffachen',1],['meistens ist das Geld weg',-1]]],
  ['Eine Werkstatt billig vermieten',S=>{rf(S,4);S.cash+=nice(400*S.lv);return'Sie zieht in eine Garage. In der Straße pfeift es jetzt ständig.'},0,[['wenig Geld, guter Ruf',1]]],
  ['Höflich ablehnen',()=>'Sie nimmt es sportlich und fährt pfeifend davon.',0,[['nichts passiert',0]]]]},
 {w:(S,h)=>eg(h)?1:0,g:1.8,t:h=>`${LAD[h.eg.k].n} in ${h.adr} läuft schlecht. Der Inhaber bittet dich um ein halbes Jahr weniger Pacht. „Sonst mache ich Ende des Monats zu.“`,o:[
  ['Pacht senken',(S,h)=>{if(h.eg)h.eg.g=Math.min(95,h.eg.g+(chance(.7)?26:4));lau(h,4);return'Er hängt ein Schild ins Fenster: „Danke an die beste Vermieterei der Stadt.“'},(S,h)=>nice(egM(S,h)*2.2),[['Laden erholt sich meistens',1],['kostet zwei Pachten',-1]]],
  ['Gemeinsam ein Straßenfest machen',(S,h)=>{if(chance(.6)){if(h.eg)h.eg.g=Math.min(98,h.eg.g+34);lau(h,10);rf(S,2);return'Die ganze Straße war da. Die Kasse auch.'}return'Es regnete quer. Vier Leute kamen, drei davon mit dir verwandt.'},(S,h)=>nice(450+S.lv*200),[['klappt oft',0],['alle haben etwas davon',1]]],
  ['Pacht ist Pacht',(S,h)=>{if(chance(.55)&&h.eg){h.eg.k=null;h.eg.ls=S.time;return'Am Ersten ist das Schaufenster leer.'}if(h.eg)h.eg.g=Math.max(18,h.eg.g-10);return'Er macht weiter, aber er grüßt nicht mehr.'},0,[['volle Pacht',1],['Laden könnte schließen',-1]]]]},
 {w:S=>S.dep&&depot(S)>2000?1:0,g:1.4,t:()=>'Ein Mann mit Sonnenbrille flüstert dir im Café zu: „Morgen kommt eine Meldung über Solarwind. Eine große. Du hast das nicht von mir.“',o:[
  ['Kräftig einsteigen',S=>{const c=stark(S,8000*S.lv);aktie(S,'sol',c);const K=S.kurs.sol,g=chance(.45);K.f*=g?1.7:.6;K.p*=g?1.45:.68;if(g&&chance(.35))klSpaeter(S,4,'kartell',S.h[S.start],nice(c*.8));return g?'Die Meldung kommt, der Kurs springt. Jetzt nur nicht zu lange warten.':'Die Meldung kommt: Das Lager brennt. Der Mann mit der Sonnenbrille ist verschwunden.'},0,[['kann viel bringen',0],['Tipps von Fremden sind oft falsch',-1]]],
  ['Lieber alles Solarwind verkaufen',S=>{if((S.dep||{}).sol)aktieV(S,'sol',100);S.kurs.sol.p*=chance(.5)?1.3:.72;return'Du bist raus. Was auch immer kommt, es betrifft dich nicht mehr.'},0,[['sicher',1]]],
  ['Nicht darauf hören',S=>{S.kurs.sol.p*=chance(.45)?1.35:.7;return'Du trinkst deinen Kaffee aus. Die Meldung kam übrigens wirklich.'},0,[['nichts riskiert',1]]]]});
const EVN=nm=>EV.findIndex(e=>e.nm===nm);
Object.assign(FOLGE,{
 hygiene:(S,h)=>{const m=h.mt.find(m=>m.x==='kueche');if(!m||!chance(.6))return 0;const c=straf(S,miete(S,h)*3);pay(S,c,'Strafen');vt(m,-10);return`Das Gesundheitsamt war zum Essen in ${h.adr}. Es hat geschmeckt. Strafe: ${eur(c)}`},
 strom:S=>{if(chance(.5)){S.en={t:S.time+12*MON,f:1.55};return'Die Strompreise explodieren. Ein Jahr lang kosten deine Häuser viel mehr'}S.en={t:S.time+14*MON,f:.84};return'Glück gehabt: Strom ist billig wie lange nicht. Deine Nebenkosten sinken'},
 zuschuss:(S,h,x)=>{const c=straf(S,x*1.8);pay(S,c,'Strafen');rf(S,-6);return`Der doppelte Zuschuss ist aufgeflogen. Rückzahlung und Strafe: ${eur(c)}`},
 erfindung:(S,h,x)=>{if(chance(.34)){const g=nice(x*rnd(3.5,6));S.cash+=g;return`Die pfeifenden Fahrräder sind überall. Dein Anteil: ${eur(g)}`}return'Die pfeifenden Fahrräder wurden verboten. Zu viele Hunde liefen hinterher. Dein Geld ist weg'}});
/* ---------- Mehr Post von Mietern ---------- */
Object.assign(TH,{
 spuk:{g:1,w:(S,h)=>h.mt.length>1?1.5:0,t:()=>'Bitte lachen Sie nicht. Jede Nacht um 2:14 Uhr läuft jemand über den Dachboden. Da oben wohnt aber niemand. Gestern hat es geklopft. Dreimal.',o:[
  {t:'Ich übernachte heute mit Ihnen auf dem Dachboden.',d:'Du findest heraus, was es ist',f:(S,h,m)=>{vt(m,14);return{t:'Es ist 2:13 Uhr. Wir sitzen mit Decken und Kakao. Da … hören Sie das? Es kommt näher.',n:'spuk2'}}},
  {t:'Ich schicke einen Kammerjäger.',d:'Kostet, ist meistens die Lösung',c:()=>180,f:(S,h,m)=>{if(chance(.7)){vt(m,10);return'Es war ein Marder. Er hatte eine Socke von mir und schien stolz darauf.'}vt(m,-4);return'Der Kammerjäger hat nichts gefunden. Er wollte aber auch nicht länger bleiben.'}},
  {t:'Das ist nur das alte Holz.',d:'Kostet nichts',f:(S,h,m)=>{vt(m,-10);spaet(S,2,'spuk',h,m);return'Holz klopft nicht dreimal.'}}]},
 spuk2:{f:1,t:()=>'',o:[
  {t:'Licht an!',d:'Jetzt sofort',f:(S,h,m)=>{const z=Math.random();if(z<.4){vt(m,20);lau(h,6);return'Es war Herr Kowalski, schlafwandelnd, im Bademantel, mit einem Besen. Er fegt nachts den Dachboden. Seit elf Jahren.'}if(z<.75){const g=nice(700*S.lv);S.cash+=g;vt(m,22);return`Waschbären! Und ihr Nest ist aus alten Wertpapieren gebaut. Die Bank gibt uns noch ${eur(g)} dafür.`}vt(m,16);return'Da war niemand. Aber in den Staub hat jemand geschrieben: „Danke für den Kakao.“ Ich ziehe trotzdem nicht aus.'}},
  {t:'Leise bleiben und zuhören.',d:'Vielleicht erfährst du mehr',f:(S,h,m)=>{vt(m,15);rf(S,2);return'Ein Mädchen von nebenan übt hier oben heimlich Stepptanz. Wir haben geklatscht. Sie tritt jetzt beim Hoffest auf.'}}]},
 lotto:{g:1,w:(S,h)=>h.mt.length>1?1.4:0,t:()=>'Unser Haus hat sechs Richtige! Also fast, fünf. Wir spielen zusammen, und einer meint, der Schein lag in Ihrem Briefkasten, also gehört Ihnen ein Teil. Was meinen Sie?',o:[
  {t:'Der Gewinn gehört euch. Feiert schön!',d:'Alle freuen sich',f:(S,h,m)=>{vt(m,20);lau(h,14);for(const x of h.mt)x.r=0;return'Sie sind eingeladen! Übrigens haben gerade alle ihre Mietschulden bezahlt.'}},
  {t:'Ich nehme meinen Anteil gern.',d:'Geld, aber es bleibt etwas hängen',f:(S,h,m)=>{const g=nice(1400*S.lv);S.cash+=g;vt(m,-12);lau(h,-5);return`Gut, ${eur(g)} für Sie. Die Party ist dann aber ohne Sie.`}},
  {t:'Steckt alles in den Innenhof!',d:'Klappt nur, wenn sie dich mögen',f:(S,h,m)=>{if(h.l>55){hurt(h,'fass',-18);lau(h,12);return'Abgestimmt: sieben dafür, einer schläft. Wir bekommen Bänke und einen Kirschbaum!'}vt(m,-6);return'Alle haben gelacht. Nicht mit Ihnen.'}}]},
 stille:{g:1,w:(S,h)=>h.mt.some(m=>m.k===3||m.k===8)&&h.mt.length>1?1.6:0,t:h=>{const n=h.mt.find(m=>m.k===3||m.k===8);return`Bei ${n?n.nm:'nebenan'} brennt seit drei Tagen Licht, und niemand macht auf. Die Zeitungen stapeln sich. Ich mache mir Sorgen.`},o:[
  {t:'Ich komme sofort mit dem Zweitschlüssel.',d:'Schnell, aber du darfst eigentlich nicht rein',f:(S,h,m)=>{vt(m,16);if(chance(.6)){rf(S,4);lau(h,10);return'Gestürzt, aber wach! Der Arzt sagt, ein paar Stunden später wäre es schlimm geworden. Das Haus wird Ihnen das nie vergessen.'}const n=h.mt.find(x=>x.k===3||x.k===8);if(n)vt(n,-14);return'Zurück vom Tanzkurs auf Teneriffa. Und ziemlich sauer, dass wir in der Küche standen.'}},
  {t:'Ruf bitte die Polizei.',d:'Der richtige Weg, dauert länger',f:(S,h,m)=>{vt(m,6);if(chance(.6)){rf(S,1);return'Sie sind da und haben die Tür geöffnet. Alles wird gut. Es war knapp.'}hurt(h,'fass',4);return'Die Tür ist jetzt kaputt. Und drinnen lief nur der Fernseher. Urlaub.'}},
  {t:'Das geht uns nichts an.',d:'Bequem',f:(S,h,m)=>{vt(m,-20);if(chance(.5)){rf(S,-6);lau(h,-16);return'Der Krankenwagen war gerade noch rechtzeitig da. Ich habe allen erzählt, was Sie geantwortet haben.'}return'Heute früh wieder aufgetaucht, mit Sonnenbrand. Trotzdem: Schämen Sie sich.'}}]},
 bienen:{g:1,w:(S,h)=>h.b5.dach>40?1.2:0,t:()=>'Ich möchte vier Bienenvölker aufs Dach stellen. Der Honig reicht für alle. Die Nachbarin hat allerdings eine Allergie und eine sehr laute Stimme.',o:[
  {t:'Mach das. Honig für alle!',d:'Schön, mit Risiko',f:(S,h,m)=>{vt(m,18);if(chance(.7)){lau(h,8);rf(S,2);spaet(S,4,'honig',h,m);return'Sie sind eingezogen! 160.000 neue Mieter, alle fleißig.'}lau(h,-10);return'Ein Volk hat sich in den Briefkästen niedergelassen. Die Post kommt erst mal nicht.'}},
  {t:'Nur mit Netz und Schild.',d:'Kostet etwas, dafür sicher',c:()=>190,f:(S,h,m)=>{vt(m,12);lau(h,6);spaet(S,4,'honig',h,m);return'Mit Netz geht es sogar der Nachbarin gut. Sie hat zwei Gläser bestellt.'}},
  {t:'Leider nein.',d:'Nichts passiert',f:(S,h,m)=>{vt(m,-7);return'Schade. Die Bienen hatten sich schon gefreut.'}}]},
 spion:{g:1,w:S=>S.lv>1&&!S.firm.hai.weg?1.4:0,t:h=>`Gestern Nacht hat jemand ${h.adr} vermessen. Mit Laser! Ich habe das Nummernschild: HAI 1. Und er hat eine Mappe verloren.`,o:[
  {t:'Bring mir die Mappe!',d:'Du siehst, was der Hai plant',f:(S,h,m)=>{vt(m,8);for(let i=0;i<2;i++)offer(S.rund||S);for(const o of S.off.slice(-2)){o.p=o.p0=nice(o.p*.84);o.min=nice(o.p*.9)}return'Zwei Adressen sind rot umkringelt, die wollte er morgen kaufen. Sie stehen jetzt in Ihren Angeboten. Seien Sie schneller!'}},
  {t:'Schick sie ihm zurück, mit Gruß.',d:'Eleganter Zug',f:(S,h,m)=>{vt(m,4);if(chance(.5)){S.cash+=nice(900*S.lv);return'Er hat einen Umschlag geschickt. „Für deine Ehrlichkeit. Rico.“ Da ist Geld drin!'}return'Er hat zurückgeschrieben: „Danke, Kleiner.“ Mehr nicht.'}},
  {t:'Häng Kopien an jede Laterne.',d:'Trifft den Hai, macht ihn wütend',f:(S,h,m)=>{vt(m,14);rf(S,3);S.firm.hai.geld*=.8;if(chance(.4)){hurt(h,'fass',14);return'Die ganze Straße lacht. Heute früh war allerdings Farbe an unserer Hauswand.'}return'Die ganze Straße lacht. Er hat sein Auto umgeparkt.'}}]},
 hochzeit:{g:1,w:(S,h)=>h.mt.length>1?1.2:0,v:m=>[0,1,4,6].includes(m.k),t:()=>'Ich heirate! Und zwar den Menschen von gegenüber, wir haben uns im Treppenhaus kennengelernt. Dürfen wir im Hof feiern? Es kommen ungefähr 120 Leute und ein Pferd.',o:[
  {t:'Natürlich! Und die Torte geht auf mich.',d:'Unvergesslich',c:()=>260,f:(S,h,m)=>{vt(m,34);lau(h,12);rf(S,2);h.fe=120;return'Das Pferd hat die Torte gegessen. Es war der schönste Tag unseres Lebens.'}},
  {t:'Ja, aber um elf ist Schluss.',d:'Vernünftig',f:(S,h,m)=>{vt(m,14);if(chance(.35)){lau(h,-8);return'Um elf war Schluss. Mit der ersten Band. Die zweite spielte bis vier.'}lau(h,4);return'Punkt elf haben wir leise weitergetanzt, auf Socken.'}},
  {t:'Bitte nicht im Hof.',d:'Spart Ärger, kostet Gefühl',f:(S,h,m)=>{vt(m,-18);return'Dann eben auf dem Parkplatz vom Supermarkt. Es war trotzdem schön. Sie waren nicht eingeladen.'}}]},
 zeuge:{g:1,w:(S,h)=>h.mt.length>2?1.1:0,t:()=>'Ich muss Ihnen etwas beichten. Der große Wasserschaden damals, das war ich. Badewanne, Telefonat mit meiner Mutter, zwei Stunden. Die Versicherung weiß es nicht. Sie auch nicht. Bis jetzt.',o:[
  {t:'Danke für die Ehrlichkeit. Vergessen wir es.',d:'Stärkt das Vertrauen',f:(S,h,m)=>{vt(m,34);return'Ich habe drei Jahre schlecht geschlafen. Heute nicht mehr. Danke.'}},
  {t:'Dann zahlst du den Schaden in Raten.',d:'Etwas Geld zurück',f:(S,h,m)=>{const g=nice(900*S.lv);S.cash+=g;vt(m,-4);return`Das ist fair. Die erste Rate über ${eur(g)} ist unterwegs.`}},
  {t:'Das melde ich der Versicherung.',d:'Korrekt und kalt',f:(S,h,m)=>{vt(m,-34);rf(S,1);if(chance(.4)){weg(S,h,m,1);return'Ich habe es Ihnen erzählt, weil ich Ihnen vertraut habe. Ich ziehe aus.'}return'Dann erzähle ich Ihnen eben nie wieder etwas.'}}]},
 meer:{g:1,w:()=>1,v:m=>m.k===3||m.k===8,t:()=>'Ich bin 91 und war noch nie am Meer. Meine Kinder sagen, das geht nicht mehr. Ich habe den Koffer trotzdem gepackt. Fahren Sie zufällig in die Richtung?',o:[
  {t:'Morgen früh um sechs hole ich Sie ab.',d:'Ein Tag, den keiner vergisst',c:()=>140,f:(S,h,m)=>{vt(m,45);rf(S,4);lau(h,8);return'Wir standen bis zu den Knien drin. Ich habe eine Muschel für Sie. Sagen Sie bitte nichts den Kindern.'}},
  {t:'Ich frage Ihre Kinder, ob das geht.',d:'Vernünftig',f:(S,h,m)=>{vt(m,-6);if(chance(.5)){vt(m,20);return'Sie haben geschimpft. Und dann ein Wohnmobil gemietet, für alle. Danke, dass Sie angerufen haben.'}return'Sie haben den Koffer wieder ausgepackt. Ich hatte Sie anders eingeschätzt.'}},
  {t:'Ich schicke Ihnen eine Postkarte.',d:'Nett gemeint',f:(S,h,m)=>{vt(m,-3);return'Die hängt jetzt am Kühlschrank. Es rauscht nur leider nicht.'}}]},
 wette:{g:1,w:(S,h)=>S.lv>1?1.1:0,v:m=>[3,6,9,1].includes(m.k),t:()=>'Ich schlage Ihnen etwas vor: eine Partie Schach. Gewinne ich, wohne ich drei Monate umsonst. Gewinnen Sie, zahle ich drei Monate doppelt. Ich war übrigens nur Dritter bei der Kreismeisterschaft.',o:[
  {t:'Abgemacht. Ich nehme Weiß.',d:'Etwa 4 zu 6 gegen dich',f:(S,h,m)=>{const g=nice(miete(S,h)*3);vt(m,16);if(chance(.42)){S.cash+=g;return`Matt in 31 Zügen. Ich verbeuge mich und überweise ${eur(g)}.`}S.cash-=g;return`Schach und matt. Sie haben tapfer gekämpft. Ich zahle dann ${eur(g)} weniger.`}},
  {t:'Lieber um einen Kasten Limo.',d:'Freundschaftlich',c:()=>20,f:(S,h,m)=>{vt(m,18);return'Sie haben verloren, aber sehr unterhaltsam. Nächsten Dienstag wieder?'}},
  {t:'Um die Miete wird nicht gespielt.',d:'Nichts passiert',f:(S,h,m)=>{vt(m,-2);return'Verstehe. Hätte ich an Ihrer Stelle auch gesagt. Bei meinem Springer.'}}]},
 baby:{g:1,w:()=>1,v:m=>[0,2,10].includes(m.k),t:()=>'Unser Baby kam gestern im Aufzug … also im Treppenhaus, zweiter Stock, neben Ihrem Aushang zur Mülltrennung! Alle sind gesund. Wir überlegen, es nach Ihnen zu nennen.',o:[
  {t:'Das ist mir eine Ehre! Ein Kinderwagen ist unterwegs.',d:'Großes Herz',c:()=>280,f:(S,h,m)=>{vt(m,36);rf(S,2);return'Der Zweitname ist jetzt amtlich. Der Drittname ist Mülltrennung. Nur Spaß. Fast.'}},
  {t:'Herzlichen Glückwunsch! Soll ich ein Zimmer anbauen?',d:'Sie bleiben ewig, kostet mehr',c:(S,h)=>nice(miete(S,h)*2),f:(S,h,m)=>{vt(m,45);lau(h,6);m.r=0;return'Sie sind verrückt! Wir bleiben, bis das Kind auszieht.'}},
  {t:'Schön. Bitte an die Ruhezeiten denken.',d:'Autsch',f:(S,h,m)=>{vt(m,-26);return'Das Baby liest Ihre Nachricht gerade. Es weint.'}}]},
 app:{g:1,w:S=>S.lv>1?1.2:0,v:m=>[0,1,7,4].includes(m.k),t:()=>'Ich habe eine App gebaut, die Nachbarn sagt, wann die Waschmaschine frei ist. 400 Leute nutzen sie schon! Für den nächsten Schritt fehlt Geld. Steigen Sie ein?',o:[
  {t:'Ich bin dabei.',d:'Riskant, kann sich lohnen',c:S=>nice(1500*S.lv),f:(S,h,m)=>{vt(m,18);spaet(S,rnd(4,7),'app',h,m,nice(1500*S.lv));return'Danke! Sie stehen jetzt im Impressum. Ganz oben.'}},
  {t:'Teste sie erst in all meinen Häusern.',d:'Kostet nichts, hilft beiden',f:(S,h,m)=>{vt(m,12);for(const x of mine(S))if(x.n)lau(x,2);return'Läuft! In Ihren Häusern streitet niemand mehr um die Waschmaschine.'}},
  {t:'Viel Glück, aber ohne mich.',d:'Nichts passiert',f:(S,h,m)=>{vt(m,-3);return'Kein Problem. Merken Sie sich trotzdem meinen Namen.'}}]},
 tausch:{w:(S,h)=>h.mt.length>1?1.3:0,t:h=>{const n=h.mt[h.mt.length-1];return`${n.nm} und ich wollen die Wohnungen tauschen. Ich brauche mehr Licht, dort will man weniger Treppen. Dürfen wir?`},o:[
  {t:'Klar, und ich zahle den Maler.',d:'Beide sind froh',c:()=>240,f:(S,h,m)=>{vt(m,18);lau(h,8);hurt(h,'bad',-4);return'In zwei Stunden war alles getauscht. Nur die Goldfische waren kurz verwirrt.'}},
  {t:'Ja, aber mit neuem Vertrag.',d:'Etwas mehr Miete möglich',f:(S,h,m)=>{if(chance(.6)){S.cash+=nice(miete(S,h)*.6);vt(m,-4);return'Na gut. Die Unterschriften liegen im Briefkasten, die Gebühr auch.'}vt(m,-12);return'Dann lassen wir es. Schade, es hätte so gut gepasst.'}},
  {t:'Bitte alles so lassen.',d:'Bequem',f:(S,h,m)=>{vt(m,-9);return'Dann sitze ich weiter im Dunkeln und denke an Sie.'}}]}});
Object.assign(SPAET,{
 spuk:(S,h,m)=>{vt(m,-6);return'Es klopft jetzt auch tagsüber. Ich schlafe bei meiner Schwester. Die Miete zahle ich natürlich.'},
 honig:(S,h,m)=>{const g=nice(260*S.lv);S.cash+=g;vt(m,10);lau(h,5);return`Erste Ernte: 84 Gläser! Ihr Anteil am Verkauf: ${eur(g)}. Ein Glas steht vor Ihrer Tür.`},
 app:(S,h,m,x)=>{if(chance(.4)){const g=nice(x*rnd(2.5,5));S.cash+=g;vt(m,20);return`Eine große Firma hat die App gekauft! Ihr Anteil: ${eur(g)}. Ich wasche jetzt nur noch in Seide.`}vt(m,-2);return'Die App ist eingestellt. Es gab ein Problem mit einer Waschmaschine in Portugal. Das Geld ist leider weg.'}});
Object.assign(LB,{spuk:'dem Dachboden',lotto:'dem Lottoschein',stille:'dem Licht nebenan',bienen:'den Bienen',spion:'der Mappe',hochzeit:'der Hochzeit',meer:'dem Meer',baby:'dem Baby',app:'der App',tausch:'dem Tausch',wette:'dem Schach',zeuge:'der Badewanne'});

/* ---------- Takt für alles Neue ---------- */
function mehrTick(S,dt){klTick(S,dt);if(duell(S))return;auftrTick(S,dt);
 if(S.fall){S.fall.t-=dt;if(S.h[S.fall.h].o!=='me')S.fall=null;else if(S.fall.t<=0)fallLass(S)}else if((S.quest>10||S.modus!=='frei')&&S.time>(S.nF??(S.nF=S.time+rnd(2,6)*MON))){const L=mine(S).filter(h=>bereit(h)&&new Set(h.mt.map(m=>m.k)).size>2).sort(()=>Math.random()-.5);if(!L.length||!fallNeu(S,L[0]))S.nF=S.time+3*MON}
 if(!S.at&&S.lv>1&&S.time>(S.nA??(S.nA=S.time+rnd(3,7)*MON)))auftrNeu(S);
 if(S.dn&&!S.ev)for(const d of S.dn.slice())if((d.t-=dt)<=0&&!S.ev){S.dn=S.dn.filter(x=>x!==d);const h=S.h[d.h],k=EVN(d.nm);if(k<0||h.o!=='me'||!bereit(h))continue;S.lEv=k;S.ev={k,h:h.id,t:80,nm:null,mk:null};S.ev.tx=EV[k].t(h);S.feed++}}
function mehrMonat(S,C){const o=Object.values(S.m).reduce((a,b)=>a+b,0);(S.mh||(S.mh=[])).push([Math.round(C.miete),Math.round(C.biz||0),Math.round(C.kosten),Math.round(C.rate+C.zins),Math.round(C.lohn+C.buero),Math.round(o)]);if(S.mh.length>12)S.mh.shift();ladenMonat(S);klMonat(S);geldMonat(S)}

/* ---------- Alte Spielstände auf den neuen Stand bringen: läuft genau einmal ---------- */
// nurP: im Mehrspieler sind Stadt und Kurse schon frisch, dann nur noch der Spieler selbst
function auffrischen(S,nurP){if(S.fr)return false;if(!nurP)kursStart(S);S.z=S.z||{};
 if(!nurP)for(const h of S.h){if(h.t==='alt'&&(h.o==='p'||FIRM[h.o])&&!S.off.some(o=>o.h===h.id)&&!(S.auk&&S.auk.h===h.id)&&h.seed%10<7){const t=['fach','fach','giebel','giebel','hof','arkade','giebel'][h.seed%7];h.t=t;h.s=t==='hof'&&h.s>1?2:1;h.mt=[];h.n=Math.min(h.n,we(h))}
  if(!h.eg&&h.o!=='me'&&!(S.leute&&S.leute[h.o])&&egOk(h)&&!h.mt.length&&h.seed%100<(EGQ[h.v]||.12)*100){h.eg={k:egWahl(h),g:ri(45,80)};h.n=Math.min(h.n,we(h))}}
 let q=S.quest||0;if(q>=18)q+=2;if(q>=23)q+=2;S.quest=q;S.fr=1;S.nv=1;return true}

/* ---------- Aufgaben: führen durchs Spiel und geben Geld ---------- */
// t = Text, f = [Stand, Ziel], r = Belohnung, go = wohin der Tipp führt, k = Kapitel
const KAP=['Die Bruchbude','Kleine Vermietung','Ein Name in der Stadt','Bauherr','Der Konzern','Dein nächster Schritt'];
const st0=S=>S.h[S.start],Q=[
 {k:0,t:'Mach das Dach dicht',f:S=>[st0(S).b5.dach,75],r:400,go:'reno'},
 {k:0,t:'Gib eine Anzeige für die leere Wohnung auf',f:S=>[S.z.ad,1],r:200,go:'mieter'},
 {k:0,t:'Such dir einen Bewerber aus',f:S=>[S.z.ein,1],r:600,go:'mieter'},
 {k:0,t:'Erneuere die Bäder, das bringt mehr Miete',f:S=>[st0(S).b5.bad,75],r:600,go:'reno'},
 {k:0,t:'Probier eine höhere Miete aus',f:S=>[S.z.q,1],r:400,go:'miete'},
 {k:0,t:'Bring dein Haus auf 75 % Zustand',f:S=>[Math.max(...mine(S).filter(woh).map(h=>h.zu)),75],r:1500,go:'reno'},
 {k:0,t:'Beantworte die Nachricht einer Mietpartei',f:S=>[S.z.post,1],r:300,go:'post'},
 {k:0,t:'Prüfe ein Haus, das zum Verkauf steht',f:S=>[S.z.pruef,1],r:300,go:'portal'},
 {k:0,t:'Kauf ein zweites Haus',f:S=>[hz(S),2],r:2000,go:'portal'},
 {k:0,t:'Bau dein Büro zum Kellerbüro aus',f:S=>[S.lv,2],r:2500,go:'ausbau'},
 {k:1,t:'Öffne ein neues Viertel auf dem Stadtplan',f:S=>[S.z.vier||0,1],r:1500,go:'plan'},
 {k:1,t:'Stell einen Handwerker ein',f:S=>[S.st.hw,1],r:1500,go:'personal'},
 {k:1,t:'Bau in ein Haus ein Extra ein',f:S=>[S.z.ex,1],r:2500,go:'extra'},
 {k:1,t:'Biete bei einer Versteigerung mit',f:S=>[S.z.bot,1],r:1500,go:'auktion'},
 {k:1,t:'Vermiete 8 Wohnungen',f:S=>[bew(S),8],r:5000,go:'mieterliste'},
 {k:1,t:'Stell eine Maklerin ein',f:S=>[S.st.mk,1],r:3000,go:'personal'},
 {k:1,t:'Stell jemanden fürs Büro ein',f:S=>[S.z.bue||0,1],r:3000,go:'personal'},
 {k:1,t:'Hol dir einen Berater, der dir Tipps gibt',f:S=>[S.z.ber||0,1],r:2000,go:'berater'},
 {k:1,t:'Kauf deine ersten Aktien',f:S=>[S.z.akt||0,1],r:2000,go:'anlegen'},
 {k:1,t:'Bring deinen Ruf auf 45',f:S=>[S.ruf,45],r:5000,go:'haeuser'},
 {k:1,t:'Verdiene 6.000 € im Monat',f:S=>[cash(S).sum,6000],r:8000,go:'haeuser'},
 {k:1,t:'Zieh ins Ladenbüro um',f:S=>[S.lv,3],r:15000,go:'ausbau'},
 {k:2,t:'Bau ein Haus auf eigenem Grund',f:S=>[S.z.bau||0,1],r:15000,go:'bau'},
 {k:2,t:'Vermiete ein Lokal an einen Laden',f:S=>[S.z.lad||0,1],r:9000,go:'laden'},
 {k:2,t:'Eröffne ein eigenes Geschäft',f:S=>[S.z.biz||0,1],r:12000,go:'anlegen'},
 {k:2,t:'Stock ein Haus auf',f:S=>[mine(S).filter(h=>h.s>1).length,1],r:15000,go:'extra'},
 {k:2,t:'Besitze 50 Wohnungen',f:S=>[units(S),50],r:30000,go:'portal'},
 {k:2,t:'Schaffe ein Extra-Paar, zum Beispiel ein Wohlfühlhaus',f:S=>[mine(S).filter(h=>Object.keys(SET).some(k=>set(h,k))).length,1],r:20000,go:'extra'},
 {k:2,t:'Hol dir ein Viertel: 30 % der Häuser',f:S=>[Math.floor(Math.max(...VK.map(k=>vAnt(S,k)))*100),30],r:50000,go:'portal'},
 {k:2,t:'Bau das Bürohaus',f:S=>[S.lv,4],r:80000,go:'ausbau'},
 {k:3,t:'Kauf einer Firma ein Haus ab',f:S=>[S.z.firma,1],r:60000,go:'portal'},
 {k:3,t:'Bau einen Park, Laden oder eine Kita',f:S=>[mine(S).filter(h=>X[h.t]).length,1],r:90000,go:'bau'},
 {k:3,t:'Kauf ein Wahrzeichen',f:S=>[mine(S).filter(uni).length,1],r:120000,go:'plan'},
 {k:3,t:'Besitze 200 Wohnungen',f:S=>[units(S),200],r:300000,go:'haeuser'},
 {k:3,t:'Bau die Firmenzentrale',f:S=>[S.lv,5],r:600000,go:'ausbau'},
 {k:4,t:'Übernimm eine ganze Firma',f:S=>[Object.values(S.firm).filter(f=>f.weg).length,1],r:1e6,go:'portal'},
 {k:4,t:'Kauf oder bau drei Hochhäuser',f:S=>[mine(S).filter(h=>T[h.t]&&T[h.t].fl>8).length,3],r:2e6,go:'plan'},
 {k:4,t:'Besitze ein Viertel aller Häuser',f:S=>[Math.floor(stadtA(S)*100),25],r:4e6,go:'portal'},
 {k:4,t:'Bau den Konzernturm',f:S=>[S.lv,6],r:5e6,go:'ausbau'},
 {k:4,t:'Die halbe Stadt gehört dir',f:S=>[Math.floor(stadtA(S)*100),50],r:0,go:'portal'}];
function quest(S){const q=(duell(S)?QD:Q)[S.quest];if(!q)return null;const[v,m]=q.f(S);return{...q,v,m,done:v>=m,nr:S.quest}}
function claim(S){const q=quest(S);if(!q||!q.done)return no('');S.cash+=q.r;S.quest++;return ok(q.r?`Geschafft! Belohnung: ${eur(q.r)}`:'Geschafft!')}

/* ---------- Zeit ---------- */
function hausTick(S,h,dt,m,D){
 if(h.job){h.job.t+=dt;if(h.job.t>=h.job.z){if(h.job.k==='stock'){h.s++;say(S,`${h.adr}: ${T[h.t].we} neue Wohnungen sind fertig.`,'g',h.id)}else{S.z.bau=(S.z.bau||0)+1;say(S,`${(T[h.t]||X[h.t]).n} fertig: ${h.adr}.`,'g',h.id)}h.job=null;fx(S,'fertig',h)}}
 if(!bereit(h))return;
 if(h.fe&&(h.fe-=dt)<=0)h.fe=0;
 const M=mix(S,h),w=(duell(S)?.15:.55)*M.v*(1-D.hm*.45)*m;for(const k of BK)h.b5[k]=Math.max(4,h.b5[k]-w*(k!=='dach'&&h.b5.dach<30?1.5:1));zus(h);
 if(h.re){h.re.t+=dt;if(h.re.t>=h.re.z)renoFertig(S,h)}
 // Bewerber kommen, warten und gehen wieder
 if(h.bw){for(const b of h.bw)b.t-=dt;const n=h.bw.length;h.bw=h.bw.filter(b=>b.t>0);if(h.bw.length<n)S.verpasst=(S.verpasst||0)+1;if(!h.bw.length)h.bw=null}
 if(h.ad){if(!frei(h)){h.ad=0;h.bw=null}else if(!h.bw||h.bw.length<3){h.adT+=dt/adZeit(S,h);if(h.adT>=1){h.adT=0;bewerber(S,h)}}}
 // Auszug: selten, bei schlechter Laune öfter
 h.l+=(laune(S,h)-h.l)*Math.min(1,.55*m);
 const p0=.007+Math.max(0,52-h.l)*.0024;for(const e of h.mt.slice()){const p=p0*(1.75-(e.v??55)/73)*m*(schl(e)?.25:1);if(chance(1-Math.pow(1-p,e.n))){weg(S,h,e,Math.max(1,Math.round(e.n*.12)));if(we(h)<=12&&S.lv<4)say(S,`${h.adr}: ${BW[e.k].s} ${e.nm} zieht aus.`.replace(/(“) \S+/,'$1'),h.l<45?'w':'n',h.id)}}
 // Versteckte Mängel brechen irgendwann auf, dann wird es teurer
 if(h.ma.length){for(const k of h.ma)if(!(h.mb||{})[k]&&chance(.055*m)){h.mb=h.mb||{};h.mb[k]=2;h.l=Math.max(0,h.l-14);fx(S,'defekt',h);say(S,`${h.adr}: ${MA[k].n}! Das kostet jetzt mehr, als wenn du es früher gewusst hättest.`,'w',h.id);if(h.kd&&S.time-h.kd<16*MON)klNeu(S,'seller',h,maC(h,k)*1.1)}const k=BK[ri(0,4)];if(!h.re)h.b5[k]=Math.max(4,h.b5[k]-1.1*m*h.ma.length)}
 problem(S,h,dt,m,D);
 if(h.kr){h.kr.s-=(h.kr.r-h.kr.s*h.kr.z)*m;if(h.kr.s<=1){h.kr=null;say(S,`${h.adr} ist abbezahlt!`,'g',h.id)}}
 // Schäden: ein dichtes Dach verhindert die meisten
 if(!h.def&&!h.job&&S.time>90&&chance((.004+Math.pow((100-h.b5.dach)/100,2)*.055+Math.pow((100-h.b5.heiz)/100,2)*(jz(S)===0?.07:.012))*m)){const d=pick([['Heizung ausgefallen','heiz'],['Rohrbruch im Bad','bad'],['Wasser tropft durchs Dach','dach']]);h.def={t:d[0],k:d[1],c:nice(we(h)*rnd(150,360)*h.la)};fx(S,'defekt',h);if((S.st.hm||duell(S))&&chance(D.hm)&&S.cash>h.def.c*1.5){pay(S,h.def.c*.7,'Reparaturen');h.def.w={t:0,z:14}}else say(S,`${h.adr}: ${h.def.t}.`,'w',h.id)}
 if(h.def&&h.def.w&&(h.def.w.t+=dt)>=h.def.w.z){h.def=null;h.l=Math.min(100,h.l+8);fx(S,'fertig',h)}
 if(h.def&&h.def.k&&!h.def.w)h.b5[h.def.k]=Math.max(4,h.b5[h.def.k]-1.5*m);
 if(!h.streik&&h.n&&h.l<27&&!S.pj.anwalt&&chance(.5*m)){h.streik=1;S.ruf=Math.max(0,S.ruf-6);fx(S,'streik',h);say(S,`Mietstreik in ${h.adr}! Die Mieter zahlen nur noch einen Teil.`,'w',h.id)}else if(h.streik&&(h.l>42||!h.n)){h.streik=0;say(S,`Der Mietstreik in ${h.adr} ist vorbei.`,'g',h.id)}}
function personal(S,dt,D){if((S.pT=(S.pT||0)-dt)>0)return;S.pT=2;const H=mine(S).filter(h=>bereit(h)&&!h.job);
 // Handwerker: jeder nimmt sich das schlechteste freie Bauteil
 let n=S.st.hw-H.filter(h=>h.re&&h.re.w==='hw').length;if(n>0)for(const[h,k]of H.filter(h=>!h.re).map(h=>[h,BK.reduce((a,b)=>h.b5[b]<h.b5[a]?b:a)]).filter(a=>a[0].b5[a[1]]<62).sort((a,b)=>a[0].b5[a[1]]-b[0].b5[b[1]])){if(n<=0)break;if(S.cash>btC(S,h,k,'hw')*1.6){reno(S,h.id,k,'hw');n--}}
 // Hausmeister: repariert Schäden, sobald er dazukommt
 if(S.st.hm||duell(S))for(const h of H)if(h.def&&!h.def.w&&chance(D.hm*.25)&&S.cash>h.def.c*1.5){pay(S,h.def.c*.7,'Reparaturen');h.def.w={t:0,z:14}}
 // Maklerin: inseriert und nimmt den besten Bewerber
 if(S.st.mk||duell(S))for(const h of H){if(!frei(h)||!chance(D.mk*.7))continue;if(!h.ad){if(S.cash>adC(h)*3)inserat(S,h.id)}else if(h.bw){const b=h.bw.map((b,i)=>[i,note(S,h,b)-(b.r&&chance(.8)?9:0)-(b.x&&b.x!=='perle'&&chance(.75)?9:0)]).sort((a,b)=>b[1]-a[1])[0];if(b[1]>-4)nimm(S,h.id,b[0]);else absage(S,h.id,b[0])}}}
// Wie gut passt ein Bewerber? Für die Maklerin und den Testspieler
const note=(S,h,b)=>{const B=BW[b.k],t={...h,mt:h.mt.concat({k:b.k,n:b.n,r:0}),n:h.n+b.n};return(B.m-1)*14+B.l*.25+(wunsch(S,h,b.k)?2:-1)-(krach(t)-krach(h))*9-(B.v-1)*2-(B.g==='ferien'?1:0)};
// Ein Schritt: erst die Stadt, dann die eigene Verwaltung. Im Mehrspieler läuft weltTick einmal und ichTick je Spieler
/* ---------- Duell: jeder gegen jeden in ein bis zwei Stunden ----------
   S.ende = Länge in Sekunden. Drei Phasen öffnen die Viertel, dieselben für alle.
   S.du = {ph Phase, n nächstes Ereignis, w laufender Wettkampf, a letztes Ereignis, ko {k,n} wer alle Viertel hält, sieg}
   DU.f = Mieten im Duell, DU.zen = eigene Preise fürs Büro, gr = wann Phase 2 und 3 beginnen */
const DU={f:.9,cash:35000,ph:[['Aufbau',['dorf','neu']],['Kampf',['alt','hafen']],['Finale',['park']]],gr:[.25,.75],alle:235,ko:16,wette:20,geld:12000,
 zen:{3:{c:70000,h:6,ruf:0,neu:['Bis zu 14 Häuser','Aufstocken und Mehrfamilienhäuser']},4:{c:380000,h:10,ruf:0,neu:['Bis zu 32 Häuser','Wohnblocks und Terrassenhäuser','Rivalen Häuser abkaufen']},5:{c:3500000,h:20,ruf:0,ph:3,neu:['Bis zu 90 Häuser','Hochhäuser und Wolkenkratzer']}}};
const duV=k=>DU.ph.findIndex(p=>p[1].includes(k))+1,duPhase=S=>S.ende?1+DU.gr.filter(g=>S.time>=g*S.ende).length:1,duW=(S,v)=>VI[v].w*(duPhase(S)>2?2:1);
// Wie viele Punkte bis zum Schluss noch höchstens zu holen sind
function duRest(S){let p=0;for(let t=(Math.floor(S.time/MON)+1)*MON;t<=S.ende;t+=MON){const a=t/S.ende,n=1+DU.gr.filter(g=>a>=g).length;for(let i=0;i<n;i++)for(const v of DU.ph[i][1])p+=VI[v].w*(n>2?2:1)}return p+Math.ceil((S.ende-S.time)/DU.alle/2)*DU.wette}
// Alle starten gleich: drei gleich gute Häuser in einem eigenen Block, etwas Geld, ein kleines Büro
function duStart(S){const b=S.h[S.start].b,L=S.h.filter(h=>h.b===b);['klein','klein','doppel','klein'].forEach((t,i)=>{const h=L[i];Object.assign(h,{t,s:1,eg:null,rx:0,la:.95,ma:[],mb:{},ex:null,lux:0,job:null,re:null,def:null,b5:teile(56,56),mt:[],wk:0});zus(h);h.n=i?we(h):1;if(i){Object.assign(h,{o:'me',g:'alle',q:0,l:60,mt:[0,3,9,6].slice(0,we(h)).map((k,j)=>({k,n:1,r:0,nm:NAM[(i*4+j)%NAM.length],v:55}))});h.n=h.mt.length}else h.o='p'});
 S.start=L[2].id;Object.assign(S,{cash:DU.cash,lv:2,ruf:50,quest:0,nPost:1e9,nEv:rnd(150,240),nv:0});S.vo={};for(const k of DU.ph[0][1])S.vo[k]=1;S.log=[{t:'Du startest mit drei Häusern und einem Kellerbüro. Alle anderen auch.',k:'i',h:S.start,d:S.time}]}
function duOffen(S,ph){for(const k of DU.ph[ph-1][1]){for(const p of S.alle){p.vo[k]=1;p.z.vier=(p.z.vier||0)+1}if(S.wv[k])continue;S.wv[k]=1;const f=S.h.filter(h=>h.v===k&&h.o==='p'&&woh(h)&&!uni(h));for(const q in FIRM){S.firm[q].geld+=60000;for(let i=0;i<2;i++){const x=pick(f);if(x&&!S.off.some(o=>o.h===x.id))x.o=q}}for(let i=0;i<3;i++)offer({h:S.h,off:S.off,vo:{[k]:1},cash:S.cash,lv:S.lv,idx:S.idx,auk:S.auk,time:S.time,fx:[]})}}
const duLetzt=S=>{const L=stand(S);if(L.length<2)return null;const a=L[0],z=L[L.length-1];return a.p-z.p>=18||a.v>z.v*1.5&&S.time>300?(a.p-z.p>=18?z:L.slice().sort((x,y)=>x.v-y.v)[0]).k:null};
// Wer zurückliegt, darf manche Angebote zuerst sehen und bekommt sie etwas billiger
function vortritt(S,O){const k=duLetzt(S);if(!k||!chance(.45))return;O.fur=k;O.fuT=S.time+45;O.p=O.p0=nice(O.p*.88);O.min=nice(O.min*.88);const P=S.alle.find(p=>p.ich===k);if(P)say(P,`Nur für dich: ${S.h[O.h].adr}, 45 Sekunden vor allen anderen.`,'g',O.h)}
// Wettkämpfe: Wer schafft in vier Monaten am meisten? Alle bekommen sie zur selben Zeit
const WET={kauf:{n:'Kaufrausch',t:'Wer kauft in vier Monaten die meisten Häuser?',e:'Häuser',f:P=>P.z.kauf||0},ex:{n:'Schöner wohnen',t:'Wer baut in vier Monaten die meisten Extras ein?',e:'Extras',f:P=>P.z.ex||0},we:{n:'Wohnraum für alle',t:'Wer schafft in vier Monaten die meisten neuen Wohnungen?',e:'Wohnungen',f:P=>units(P)}};
const wetM=(S,P)=>{const w=S.du&&S.du.w;return w?Math.max(0,WET[w.k].f(P)-(w.b[P.ich]||0)):0},fuer=(P,f)=>P.fuer?P.fuer(f):f();
function duTick(S,dt){const D=S.du;if(!D)return;const ph=duPhase(S);if(ph>D.ph){D.ph=ph;duOffen(S,ph);say(S,`Phase ${ph}: ${DU.ph[ph-1][0]}. ${DU.ph[ph-1][1].map(k=>VI[k].n).join(' und ')} ${DU.ph[ph-1][1].length>1?'sind':'ist'} offen${ph>2?', und alle Punkte zählen doppelt':''}.`,'g')}
 if(D.w){D.w.t-=dt;D.w.s={};for(const P of S.alle)D.w.s[P.ich]=fuer(P,()=>wetM(S,P));if(D.w.t<=0){const s=D.w.s,m=Math.max(...Object.values(s)),L=Object.keys(s).filter(k=>s[k]===m),W=WET[D.w.k];D.w=null;if(!m)say(S,`${W.n}: Niemand hat etwas geschafft. Keine Punkte.`,'n');else{const p=Math.round(DU.wette/L.length);for(const k of L){S.pkt[k]=(S.pkt[k]||0)+p;const P=S.alle.find(P=>P.ich===k);P.cash+=DU.geld/L.length}say(S,`${W.n}: ${L.map(k=>S.leute[k].n).join(' und ')} ${L.length>1?'teilen sich den Sieg, je':'gewinnt'} ${p} Punkte.`,'g')}}}
 if((D.n-=dt)<=0){D.n=DU.alle;const N=['w','welt','auk'].filter(k=>k!==D.a&&!(k==='auk'&&S.auk)&&!(k==='w'&&(D.w||S.ende-S.time<5*MON))),k=pick(N);D.a=k;
  if(k==='w'){const q=pick(Object.keys(WET).filter(x=>x!==D.lw));D.lw=q;D.w={k:q,t:4*MON,z:4*MON,b:{},s:{}};for(const P of S.alle)D.w.b[P.ich]=fuer(P,()=>WET[q].f(P));say(S,`Wettkampf: ${WET[q].t}`,'g')}
  else if(k==='welt'){const w=pick(WELT.filter(w=>w.lv<=3));S.welt={...w,t:Math.min(w.z,120)};say(S,`${w.n}: ${w.d}`,'n')}
  else{const L=sicht(S).filter(h=>woh(h)&&h.o==='p'&&!uni(h)&&!S.off.some(o=>o.h===h.id)&&wert(S,h)<Math.max(90000,S.cash*3)).sort((a,b)=>wert(S,b)-wert(S,a))[0];if(L){besetzt(L);auktion(S,L)}}}}
function duMonat(S){const D=S.du,K=kronen(S);if(!D)return;for(const v in K)S.pkt[K[v]]=(S.pkt[K[v]]||0)+duW(S,v);
 // Wer alle offenen Viertel lange genug hält oder nicht mehr einzuholen ist, gewinnt sofort
 const V=VK.filter(k=>S.wv[k]),e=V.length>2&&V.every(k=>K[k]&&K[k]===K[V[0]])?K[V[0]]:null;D.ko=e?{k:e,n:D.ko&&D.ko.k===e?D.ko.n+1:1}:null;if(e&&D.ko.n===DU.ko-6)say(S,`${S.leute[e].n} hält alle Viertel. In drei Minuten ist das Duell entschieden.`,'w');
 const L=stand(S);if(e&&D.ko.n>=DU.ko)D.sieg={k:e,w:'alle'};else if(L.length>1&&S.ende&&L[0].p-L[1].p>duRest(S))D.sieg={k:L[0].k,w:'punkte'}}
/* Angriffe: kosten Geld und können schiefgehen. angInfo sagt vorher, was es kostet und wie die Chancen stehen */
const ANG={abw:{n:'Mieter abwerben',i:'pers',d:'Mieter ziehen aus. Hast du etwas frei, kommen sie zu dir.',x:'Klappt es nicht, leidet dein Ruf.'},klag:{n:'Anzeige beim Amt',i:'waag',d:'Der Gegner muss sich vor Gericht verteidigen.',x:'Ist nichts dran, zahlst du die Kosten doppelt.'},treib:{n:'Preis hochtreiben',i:'gavel',d:'Ein Strohmann bietet mit, der Gegner zahlt mehr.',x:'Fliegt es auf, musst du das Haus selbst nehmen.'}};
function angInfo(S,k,z){const H=S.h.filter(h=>h.o===z&&bereit(h)&&h.n),A=S.auk,no2=g=>({c:0,p:0,g});if(!ANG[k]||!S.leute||!S.leute[z]||z===S.ich)return no2('');if((S.angT||0)>S.time)return no2(`Wieder in ${Math.ceil(S.angT-S.time)} Sekunden`);
 if(k==='treib'){if(!A||A.ph!=='live'||A.von!==z)return no2('Geht, wenn dieser Gegner in einer Versteigerung führt');if(A.p>wertO(S,S.h[A.h])*1.3)return no2('Der Preis ist schon verrückt hoch');return{c:nice(A.p*.03),p:.7,h:A.h}}
 if(S.leute[z].sch>S.time)return no2('Wurde gerade erst angegriffen');if(!H.length)return no2('Hier gibt es gerade nichts zu holen');
 if(k==='abw'){const h=H.sort((a,b)=>a.l-b.l||b.n-a.n)[0];return{c:nice(900+h.n*420),p:clamp(.2+(72-h.l)/55+(S.ruf-50)/200,.1,.9),h:h.id}}
 const s=h=>Math.max(0,h.q-1)*.2+Math.max(0,60-h.zu)*.012+(h.def?.25:0),h=H.sort((a,b)=>s(b)-s(a)||b.n-a.n)[0];return{c:nice(2500+h.n*350),p:clamp(.22+s(h),.15,.9),h:h.id}}
function angriff(S,k,z){const i=angInfo(S,k,z);if(!duell(S)||!i.c)return no(i.g||'Das geht gerade nicht.');if(S.cash<i.c)return fehlt(S,i.c);const O=S.rund&&S.rund.alle.find(P=>P.ich===z);if(!O)return no('');const h=S.h[i.h],ich=S.leute[S.ich].n;pay(S,i.c,'Angriffe');S.angT=S.time+50;S.z.ang=(S.z.ang||0)+1;const gut=chance(i.p);if(k!=='treib')S.leute[z].sch=S.time+70;
 if(k==='abw'){if(!gut){rf(S,-4);say(O,`${ich} wollte dir in ${h.adr} Mieter abwerben. Keiner ging mit.`,'g',h.id);return ok('Keiner wollte wechseln. Das hat sich herumgesprochen.')}
  let n=0,mit=0;const m0=Math.max(1,Math.round(h.n*.4));for(const m of h.mt.slice().sort((a,b)=>(a.v??55)-(b.v??55))){if(n>=m0)break;const x=Math.min(m.n,m0-n);weg(S,h,m,x);n+=x;const t=mine(S).find(q=>frei(q)>=x&&!q.job);if(t){rein(t,{k:m.k,n:x,r:0,nm:m.nm,v:58});mit+=x;fx(S,'ein',t,x)}}
  say(O,`${ich} hat dir in ${h.adr} ${n>1?n+' Mietparteien':'eine Mietpartei'} abgeworben!`,'w',h.id);return ok(`${n>1?n+' Parteien ziehen':'Eine Partei zieht'} in ${h.adr} aus${mit?`, ${mit} davon zu dir`:''}.`)}
 if(k==='klag'){if(!gut){S.cash-=i.c;rf(S,-3);say(O,`${ich} hat dich beim Amt angezeigt. Es war nichts dran.`,'g',h.id);return ok(`Nichts dran. Du zahlst noch einmal ${eur(i.c)}.`)}
  fuer(O,()=>klNeu(O,h.q>1?'miete':'mangel',h,ein(S,{...h,o:'me'})*4+4000));say(O,`${ich} hat dich beim Amt angezeigt.`,'w',h.id);return ok(`Das Amt klagt gegen ${S.leute[z].n}.`)}
 const A=S.auk;if(gut){A.p=Math.round(A.p+A.s*3);A.n++;A.log.unshift(['','','Ein Unbekannter am Telefon treibt den Preis hoch.']);A.uhr=Math.max(A.uhr,8);fx(S.rund,'gebot',S.h[A.h],z);return ok(`${S.leute[z].n} führt jetzt bei ${eur(A.p)}.`)}
 rf(S,-4);const p=minGebot(A);if(!kannBieten(S)&&rechne(S,S.h[A.h],p).ek<=S.cash)biete(S,A,S.ich,p,'Der Strohmann ist aufgeflogen!');return ok('Aufgeflogen! Jetzt führst du selbst. Hoffentlich überbietet dich jemand.')}
// Aufgaben im Duell: führen Schritt für Schritt durch alles, was man können muss. Für alle gleich
const kronN=S=>Object.values(kronen(S)).filter(k=>k==='me').length,QD=[
 {t:'Lass ein Haus komplett sanieren',f:S=>[S.z.alles||0,1],r:4000,go:'reno'},
 {t:'Prüfe ein Haus, das zum Verkauf steht',f:S=>[S.z.pruef,1],r:2000,go:'portal'},
 {t:'Kauf dein viertes Haus',f:S=>[hz(S),4],r:6000,go:'portal'},
 {t:'Verlang irgendwo mehr Miete',f:S=>[S.z.q,1],r:3000,go:'miete'},
 {t:'Hab in einem Viertel die meisten Wohnungen',f:S=>[kronN(S),1],r:8000,go:'gegner'},
 {t:'Kauf einen Bauplatz im Neuland und bau ein Haus',f:S=>[S.z.bau||0,1],r:10000,go:'bau'},
 {t:'Greif einen Gegner an',f:S=>[S.z.ang||0,1],r:5000,go:'gegner'},
 {t:'Bau dein Büro zum Ladenbüro aus',f:S=>[S.lv,3],r:15000,go:'ausbau'},
 {t:'Biete bei einer Versteigerung mit',f:S=>[S.z.bot,1],r:8000,go:'auktion'},
 {t:'Stock ein Haus auf',f:S=>[mine(S).filter(h=>h.s>1).length,1],r:12000,go:'extra'},
 {t:'Halte zwei Viertel gleichzeitig',f:S=>[kronN(S),2],r:20000,go:'gegner'},
 {t:'Besitze 60 Wohnungen',f:S=>[units(S),60],r:30000,go:'portal'},
 {t:'Bau das Bürohaus',f:S=>[S.lv,4],r:50000,go:'ausbau'},
 {t:'Kauf ein Wahrzeichen',f:S=>[mine(S).filter(uni).length,1],r:60000,go:'plan'},
 {t:'Halte drei Viertel gleichzeitig',f:S=>[kronN(S),3],r:80000,go:'gegner'}].map(q=>({k:5,...q}));

function tick(S,dt){if(S.over)return;weltTick(S,dt);ichTick(S,dt)}
function weltTick(S,dt){const a=Math.floor(S.time/MON);S.time+=dt;
 S.zins=clamp(S.zins+((S.welt?.k==='zins'?.012:.0055)-S.zins)*.05*dt,.003,.02);S.idx=clamp(S.idx+((S.welt?.k==='crash'?.76:1)*(1+S.time/36000)-S.idx)*.04*dt,.6,2);
 for(const o of S.off)if(o.h!==S.offen)o.t-=dt;for(const o of S.off.filter(o=>o.t<=0)){S.off=S.off.filter(x=>x!==o);const h=S.h[o.h],k=pick(Object.keys(FIRM)),f=S.firm[k];if(chance(o.p<wert(S,h)*1.05?.7:.15)&&!f.weg&&f.geld>o.p&&S.h.filter(x=>x.o===k).length<sicht(S).length*.17){f.geld-=o.p;h.o=k;fx(S,'firma',h);say(S,`${FIRM[k].n} war schneller und hat ${h.adr} gekauft.`,'h',h.id)}}
 if((S.nOff-=dt)<=0){S.nOff=duell(S)?rnd(11,20):rnd(26,52);if(S.off.length<(duell(S)?8:4+S.lv))offer(S)}
 if(S.welt){S.welt.t-=dt;if(S.welt.t<=0){S.welt=null;S.nWelt=rnd(360,600)}}else if(!duell(S)&&(S.nWelt-=dt)<=0){const w=pick(WELT.filter(w=>w.lv<=S.lv));S.welt={...w,t:w.z};say(S,`${w.n}: ${w.d}`,'n')}
 if(duell(S)&&S.alle)duTick(S,dt);auktionTick(S,dt);if(!S.auk&&(S.nAuk-=dt)<=0){S.nAuk=rnd(130,240);if(S.alle||S.quest>7)auktion(S)}
 kursTick(S,dt);if(Math.floor(S.time/MON)>a){firmenMonat(S);if(S.modus==='krone')kroneMonat(S);if(duell(S))duMonat(S);if(S.modus==='team'&&!S.firm.hai.weg){S.firm.hai.geld+=4000;const L=sicht(S).filter(h=>h.o==='p'&&woh(h)&&!uni(h)&&!S.off.some(o=>o.h===h.id)&&!(S.auk&&S.auk.h===h.id)&&wert(S,h)<S.firm.hai.geld);if(L.length&&chance(.55)){const h=pick(L);S.firm.hai.geld-=wert(S,h)*.8;h.o='hai';fx(S,'firma',h);say(S,`Immo-Hai schnappt sich ${h.adr}.`,'h',h.id)}}}}
function ichTick(S,dt){if(S.over)return;const m=dt/MON,C=cash(S),D={hm:deck(S,'hm'),mk:deck(S,'mk')};S.cash+=C.sum*m;DC=D;NC=S.h.filter(h=>X[h.t]);
 let sl=0,sn=0,fe=0,oe=0;for(const h of mine(S)){hausTick(S,h,dt,m,D);if(!bereit(h)||!h.n)continue;sl+=h.l*h.n;sn+=h.n;if(set(h,'oeko'))oe+=h.n;for(const e of h.mt)if(BW[e.k].g==='ferien')fe+=e.n}
 personal(S,dt,D);DC=NC=null;pruefTick(S,dt);postTick(S,dt);bueroTick(S,dt,m);
 // Ruf folgt langsam der Laune aller Mieter
 if(sn)S.ruf=clamp(S.ruf+((sl/sn-55)*.95+42-fe/sn*30+oe/sn*8-S.ruf)*.022*m,0,100);if(S.lv>=3)S.pp=Math.min(300+S.st.pl*1200,S.pp+S.st.pl*12*m);
 if(S.zj){S.zj.t+=dt;if(S.zj.t>=S.zj.z){S.zj=null;S.lv++;S.neu=S.lv;if(!duell(S)&&VK.some(k=>!S.vo[k]&&VI[k].r<=ZEN[S.lv].r))S.vt=(S.vt||0)+1}}
 if(S.ev){S.ev.t-=dt;if(S.ev.t<=0)decide(S,EV[S.ev.k].d??(EV[S.ev.k].b?EV[S.ev.k].o.findIndex(o=>o[0]!=='Kündigen'&&!o[2]):EV[S.ev.k].o.length-1),1)}else if((S.nEv-=dt)<=0)neuEv(S);folgen(S,dt);mehrTick(S,dt);
 // Feuer ist selten, aber ohne Versicherung bitter
 if(S.lv>=2&&chance(.0014*m*Math.sqrt(hz(S)))){const h=pick(mine(S).filter(bereit));if(h&&!h.job){for(const k of BK)hurt(h,k,45);for(const e of h.mt.slice())weg(S,h,e,Math.ceil(e.n*.6));fx(S,'feuer',h);if(S.pj.vers){S.cash+=wert(S,h)*.25;say(S,`Feuer in ${h.adr}! Zum Glück zahlt die Versicherung.`,'w',h.id)}else say(S,`Feuer in ${h.adr}! Du bist nicht versichert.`,'w',h.id)}}
 // Minus: erst Warnung, dann verkauft die Bank
 if(S.cash<0){S.cash+=S.cash*.025*m;S.minus+=dt*(S.cash<limit(S)?1.6:.7);if(S.minus>=60&&notverkauf(S)){S.minus=25}else if(S.minus>=60){const hs=mine(S).sort((a,b)=>wert(S,b)-wert(S,a)),h=hs[0];if(hs.length<2){S.over=true;return}const p=nice(wert(S,h)*.72)-(h.kr?h.kr.s:0);S.cash+=p;leerB(h);const t=Math.min(S.debt,Math.max(0,S.cash*.5));S.debt-=t;S.cash-=t;h.o=woh(h)?'p':'f';if(!woh(h))h.t=null;h.job=null;S.minus=20;if(S.auk&&S.auk.h===h.id)S.auk=null;S.ruf=Math.max(0,S.ruf-10);say(S,`Zwangsverkauf! Die Bank hat ${h.adr} weit unter Wert verkauft.`,'w',h.id)}}else S.minus=Math.max(0,S.minus-dt*2);
 if((S.hT+=dt)>=MON){S.hT-=MON;monat(S,C)}
 if(!S.won&&S.lv>=5){if(stadtA(S)>=.5){S.won=true;S.sieg=1}}}
function monat(S,C){for(const h of mine(S))if(bereit(h)&&h.n)fx(S,'miete',h,netto(S,h));
 for(const k of VK){const a=vAnt(S,k)>=.3;if(a&&!S.vk[k])say(S,`${VI[k].n} ist jetzt dein Viertel: 6 % mehr Miete dort.`,'g');S.vk[k]=a?1:0;S.vw[k]=mine(S).some(h=>h.v===k&&uni(h))?1:0}
 if(S.lv>=4){const s=share(S),a=s.me/s.all;if(!S.dk&&a>.3&&S.ruf<55){S.dk=1;for(const h of mine(S))if(h.q>0)h.q=0;say(S,'Mietendeckel! Dem Stadtrat gehört dir zu viel. Bis dein Ruf bei 65 ist, gilt höchstens der übliche Preis.','w')}else if(S.dk&&S.ruf>=65){S.dk=0;say(S,'Der Stadtrat hebt den Mietendeckel auf.','g')}}
 mehrMonat(S,C);S.hist.push([Math.round(verm(S)),Math.round(C.sum)]);if(S.hist.length>240)S.hist.shift();S.lm=S.m;S.m={};auszeichnen(S);if(mNr(S)%12===0&&mNr(S)>5&&!duell(S))jahr(S)}
return{duell,DU,duV,duPhase,duStart,duRest,WET,wetM,ANG,angInfo,angriff,QD,LAD,egK,egOk,eg,egM,egC,laden,RX,rxC,sellV,bekannt,KL,klVerg,klAn,klBew,klag,klOffen,klC,FA,fallNeu,klNeu,auftrNeu,RI,MM,MB,egC,egP,egR,egZ,LK,spurC,fallSpur,fallWahl,fallLass,AUFT,auftrag,aufSt,AKTI,aktie,aktieV,depot,kursG,BIZ,biz,bizV,bizE,bizE1,bizC,bizW,bizW1,passt,BEV,berater,tipps,anaH,tausch,kennz,kredit,mMittel,auffrischen,nice,BUE,CHA,bL,bLohn,bA,bZ,bonC,kursC,stelle,zeugnis,einst,keiner,kuend,regel,bonus,kurs,mist,LEICHT,stand,PM,schl,ruiniert,zimmer,rufC,schauC,mahnC,klagC,wkC,rausM,schau,mahn,klage,wohn,wer,seeIn,vierV,XR,ZR,UNI,auf,uni,stadtA,oeffne,abwerben,abwC,abwP,MOD,AUF,zieh,aufN,kronen,MON,eur,clamp,T,X,ZEN,FIRM,BT,BK,EX,SET,LUX,MG,BW,WU,STAFF,DECK,PR,EV,KAP,Q,VI,VK,SP,W,dreh,zelle,BP,fresh,we,mine,woh,bereit,sicht,nach,units,bew,hz,frei,deck,mF,miete,wunsch,krach,mix,andrang,adZeit,laune,kosten,ein,netto,wert,hw,lohn,cash,verm,limit,rahmen,stockC,neuC,btC,btZ,alC,alZ,luxC,exC,adC,festC,abC,prC,rausC,ex,exN,set,vAnt,share,deckel,ich,reno,alles,luxus,extra,tap,setQ,allQ,inserat,ziel,inserAlle,pruef,nimm,absage,raus,fest,note,preis,kannKaufen,buy,sell,fix,stock,build,abriss,baustellen,maxBau,hireCost,hire,fire,proj,upNeed,upOk,up,loanS,loan,repay,takeC,take,decide,quest,claim,tick,weltTick,ichTick,startHaus,MA,MK,maC,PF,pfC,NEB,weiss,pruefe,grenze,rateF,raten,hyp,leihe,rechne,fin,handeln,tilg,mangel,CHAR,VOR,UHR,auktion,kannBieten,minGebot,bieten,versteigern,firmV,TH,SCH,absender,pOffen,antwort,schreib,lies,gesehen,datum,mNr,jz,AZ,rang,wem,wertO,sellP,EXPO,
 // Was ein Spieler tun darf. Der Mehrspieler-Server nimmt nur diese Befehle an
 AKT:['stelle','zeugnis','einst','keiner','kuend','regel','bonus','kurs','reno','alles','luxus','extra','tap','setQ','allQ','inserat','ziel','inserAlle','pruef','nimm','absage','raus','schau','mahn','klage','wohn','fest','pruefe','handeln','fin','buy','sell','versteigern','bieten','mangel','tilg','fix','stock','build','abriss','hire','fire','proj','up','loan','repay','take','decide','antwort','schreib','lies','gesehen','claim','oeffne','abwerben','laden','klVerg','klAn','klBew','klag','fallSpur','fallWahl','fallLass','auftrag','aktie','aktieV','biz','bizV','berater','angriff']}
})();
if(typeof module!=='undefined')module.exports=Game;
