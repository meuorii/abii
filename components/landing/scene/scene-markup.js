// Generated from the approved "Abii landing pages mockups" canvas. Plain SVG strings, no runtime
// dependencies beyond the shared Abii art. Groups marked data-part are driven by scene-art.tsx.
import * as a from "../../abii/abii-art";
import * as p from "../../abii/abii-props";

let uid=0;
const R=(x,y,w,h,r,f,e="")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
const C=(x,y,r,f,e="")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const E=(x,y,rx,ry,f,e="")=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${e}/>`;
const P=(d,f,e="")=>`<path d="${d}" fill="${f}" ${e}/>`;
const L=(d,c,w,e="")=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${e}/>`;
const G=(c,t,e="")=>`<g ${t?`transform="${t}"`:""} ${e}>${c}</g>`;
const anim=(cls,body,delay=0)=>`<g class="${cls}" style="animation-delay:-${delay}s">${body}</g>`;
const grad=(stops,x2=0,y2=1)=>{const id="rv"+(++uid);return [`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o,c,op=1])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${op}"/>`).join("")}</linearGradient>`,`url(#${id})`]};


const books=(x,y)=>R(x,y-16,86,16,4,"#F8769C")+R(x+8,y-30,70,14,4,"#FFF8F1")+R(x+4,y-44,78,14,4,"#AFD19B");
// ---- Abii ----
const cheeks=`<g opacity=".4">${[420,840].map(x=>`<ellipse cx="${x}" cy="447" rx="72" ry="52" fill="url(#abii-blush)"/>`).join("")}</g>`;
const paw=(x,y,r)=>G(E(0,0,86,92,"url(#abii-skin)")+E(0,0,86,92,"url(#abii-rim)")+E(0,22,42,36,"#F296A8")+[[-44,-34],[0,-52],[44,-34]].map(([i,j])=>E(i,j,18,20,"#F296A8")).join(""),`translate(${x} ${y}) rotate(${r})`);
const seatLegs=E(455,960,128,84,"url(#abii-skin)",'transform="rotate(-18 455 960)"')+E(801,960,128,84,"url(#abii-skin)",'transform="rotate(18 801 960)"')+paw(405,1018,-16)+paw(851,1018,16);
const ink="#262223";
const arc=(d,w=12)=>`<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round"/>`;
const star=(x,y,r)=>`<path d="M${x} ${y-r}Q${x+r*.18} ${y-r*.18} ${x+r} ${y}Q${x+r*.18} ${y+r*.18} ${x} ${y+r}Q${x-r*.18} ${y+r*.18} ${x-r} ${y}Q${x-r*.18} ${y-r*.18} ${x} ${y-r}z" fill="#FFFFFF"/>`;
const blinkEyes=`<g class="blink">${a.eyeL+a.eyeR}</g>`;
const EYES={open:blinkEyes,happy:a.happyEyes,
  wink:`<g class="blink">${a.eyeL}</g>`+arc("M726,354 Q753,314 780,354"),
  sleepy:arc("M480,336 Q507,370 534,336")+arc("M726,336 Q753,370 780,336"),
  sparkle:`<g class="blink">${[507,753].map(x=>`<ellipse cx="${x}" cy="343" rx="32" ry="40" fill="url(#abii-black)"/>`+star(x+9,328,19)+star(x-11,358,9)).join("")}</g>`,
  lookup:`<g transform="translate(12 -14)">${blinkEyes}</g>`+arc("M476,286 Q506,268 538,280",10)+arc("M722,268 Q752,250 786,266",10),
  lookdown:`<g transform="translate(0 12)">${blinkEyes}</g>`};
const MOUTH={o:arc("M630,408V446",11)+`<ellipse cx="630" cy="484" rx="27" ry="33" fill="#6B2F38"/><ellipse cx="630" cy="500" rx="17" ry="12" fill="#F28B9B"/>`};const ACC={
  glasses:`<g fill="#FFFFFF" fill-opacity=".14" stroke="#8A5A50" stroke-width="13"><circle cx="503" cy="343" r="68"/><circle cx="757" cy="343" r="68"/></g>`+`<path d="M571,336q59,-30 118,0" fill="none" stroke="#8A5A50" stroke-width="13"/>`,
  // Ear cups sit exactly on the ears (ear centres 365,270 and 895,270), with the band just over the head.
  headset:`<path d="M362,252C372,40 888,40 898,252" fill="none" stroke="#5B4650" stroke-width="30" stroke-linecap="round"/>`+[[362,-20],[898,20]].map(([x,r])=>`<g transform="rotate(${r} ${x} 274)"><ellipse cx="${x}" cy="274" rx="52" ry="68" fill="#5B4650"/><ellipse cx="${x}" cy="274" rx="28" ry="44" fill="#F8769C"/></g>`).join("")+`<path d="M912,328C956,450 868,524 742,520" fill="none" stroke="#5B4650" stroke-width="16" stroke-linecap="round"/><ellipse cx="728" cy="518" rx="30" ry="22" fill="#F8769C"/>`,
  nightcap:`<path d="M424,206C500,30 760,20 900,120C970,170 990,260 986,330C940,250 880,230 836,206C700,150 560,160 424,206z" fill="#B9A0C9"/><path d="M416,216Q630,128 846,214" fill="none" stroke="#FFF6F4" stroke-width="44" stroke-linecap="round"/><circle cx="986" cy="342" r="42" fill="#FFF6F4"/>`,
  party:`<g transform="rotate(14 740 170)"><path d="M668,200L744,-10L820,200Q744,232 668,200z" fill="#F8769C"/><path d="M700,112l96,30M722,52l50,16" stroke="#FFE29A" stroke-width="22"/><circle cx="744" cy="-14" r="30" fill="#FFE29A"/></g>`};
// Same footprint and lean as the book prop, drawn behind the resting arms so Abii's own paws hold it.
const holdFolder=(c="#F8769C")=>`<g transform="rotate(7 626 738)"><path d="M496,622q0-22 22-22h82q10 0 17 7l24 25h93q22 0 22 22v60H496z" fill="${c}"/><path d="M522,648h214v90H522z" fill="#FFFDFB"/><rect x="496" y="686" width="260" height="204" rx="22" fill="${c}"/><rect x="496" y="686" width="260" height="204" rx="22" fill="#FFFFFF" opacity=".28"/><path d="M536,708H716" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity=".7"/></g>`;
const chinArm=`<g transform="translate(580 582) scale(-.7 .8) translate(-235 -450)">${a.waveArmL}</g>`;
// (cx,base): where Abii sits or stands. live: eyes and head follow the cursor.
function abii(cx,base,s,{sit=false,eyes="open",mouth="gentleMouth",head=0,arms="rest",prop="",live=true,acc="",hold="",tool="",idle="sway",nod="",alt=null}={}){
  // A wink is a short moment, never a held face: open eyes with one that closes now and then.
  const winking=`<g class="blink">${a.eyeL}<g class="wink-open">${a.eyeR}</g></g><g class="wink-shut" opacity="0">${arc("M726,354 Q753,314 780,354")}</g>`;
  let open=eyes==="wink"?winking:EYES[eyes]||EYES.open, mouthArt=MOUTH[mouth]||a[mouth];
  // alt = [eyes, mouth, delay]: a second expression Abii changes into for a moment.
  if(alt){
    const [altEyes,altMouth,delay]=alt;
    const swap=(base,next)=>`<g class="face-base" style="animation-delay:-${delay}s">${base}</g><g class="face-alt" opacity="0" style="animation-delay:-${delay}s">${next}</g>`;
    open=swap(open,EYES[altEyes]);
    mouthArt=swap(mouthArt,MOUTH[altMouth]||a[altMouth]);
  }
  const face=live
    ?`<g data-part="eye"><g data-part="open">${open}</g><g data-part="happy" opacity="0">${a.happyEyes}</g></g>${a.nose}<g data-part="open">${mouthArt}</g><g data-part="happy" opacity="0">${a.bigMouth}</g>`
    :`${open}${a.nose}${mouthArt}`;
  let headArt=a.earL+a.earR+a.headBase+cheeks+face+(ACC[acc]||"");
  if(nod)headArt=`<g class="head-${nod}">${headArt}</g>`;
  headArt=live?`<g data-part="head">${G(headArt,head?`rotate(${head} 630 575)`:"")}</g>`:G(headArt,`rotate(${head} 630 575)`);
  const wave=`<g class="wave">${a.waveArmL}</g>`;
  let back="",front=a.restArmL+a.restArmR;
  if(arms==="wave"){back=wave;front=a.restArmR;}
  if(arms==="cheer"){back=wave+`<g class="wave-r">${a.waveArmR}</g>`;front="";}
  const out=`<g transform="rotate(20 470 590)">${a.restArmL}</g><g transform="rotate(-20 790 590)">${a.restArmR}</g>`;
  if(arms==="open"){back=out;front="";}
  if(arms==="hold"){front=hold+a.restArmL+a.restArmR;}
  if(arms==="chin"){front=a.restArmR;}
  if(arms==="raise"){back=a.waveArmR;front=a.restArmL;}
  if(arms==="point"){back=wave;front=a.restArmR;}
  if(live&&arms==="rest"&&!prop){back=`<g data-part="wave" opacity="0">${wave}</g>`;front=`<g data-part="rest">${a.restArmL}</g>${a.restArmR}`;}
  const body=`<g class="tail">${a.tail}</g>${back}${sit?"":a.legs}<g class="breathe">${a.body}${sit?seatLegs:""}${prop?p[prop]:""}${front}${headArt}${arms==="chin"?chinArm:""}${tool}</g>`;
  const art=G(`<g class="idle idle-${idle}">${body}</g>`,`translate(${(cx-630*s).toFixed(1)} ${(base-(sit?1100:1085)*s).toFixed(1)}) scale(${s})`);
  return E(cx,base,(sit?300:240)*s,22*s+4,"#4B3A40",'opacity=".16"')+(live?`<g data-part="body">${art}</g>`:art);
}
const SM="", FILL="", W=1440, H=800, FL=648;
const shell=(w,h,body)=>({w,h,body});
const q=(n,b)=>`<g data-part="${n}">${b}</g>`, same=(n,b)=>b;
let id=0;
const shadow=(x,y,rx,o=.14)=>E(x,y,rx,rx*.09+3,"#4B3A40",`opacity="${o}"`);
const vg=(x,y,w,h,c1,c2,r=0)=>{const [d,u]=grad([[0,c1],[1,c2]]);return d+R(x,y,w,h,r,u)};
const room=(w,h,fl,c1,c2,floor)=>vg(-40,-20,w+80,fl+20,c1,c2)+R(-40,fl,w+80,h-fl+40,0,floor)+R(-40,fl-14,w+80,14,0,"#FFFFFF",'opacity=".65"')+R(-40,fl,w+80,4,0,"#4B3A40",'opacity=".07"');
const planks=(w,h,fl)=>Array.from({length:17},(_,i)=>{const x=i*(w/16);return L(`M${x} ${fl+6}L${(x-w/2)*1.5+w/2} ${h}`,"#4B3A40",2,'opacity=".07"')}).join("");
const terrazzo=(w,h,fl)=>Array.from({length:90},(_,i)=>E((i*173)%w,fl+14+((i*61)%(h-fl-20)),3+(i%3),2+(i%2),["#F8769C","#AFD19B","#F2C66A","#B9A0C9"][i%4],'opacity=".35"')).join("");
const arch=(cx,top,w,bot)=>`M${cx-w/2} ${bot}V${top+w/2}a${w/2} ${w/2} 0 0 1 ${w} 0V${bot}z`;
// arched window with a river view (Abii is an otter)
const view=(cx,top,w,bot,live,{sky1="#FFE6EC",sky2="#FFF2DA",sun="#FFD08A",hill="#C6DCB6",water="#C3DFEA",night=false}={})=>{const c="cl"+(++id),Q=live?q:same;
  return P(arch(cx,top-22,w+44,bot+10),"#FFFFFF",'opacity=".7"')+P(arch(cx,top-10,w+20,bot+4),"#E8B994")+`<clipPath id="${c}"><path d="${arch(cx,top,w,bot)}"/></clipPath><g clip-path="url(#${c})">`+vg(cx-w/2,top,w,bot-top,sky1,sky2)+
  Q("p1",C(cx+w*.2,top+w*.34,w*.11,sun)+(night?C(cx+w*.25,top+w*.31,w*.09,sky1):anim("drift",E(cx-w*.22,top+w*.34,w*.16,w*.045,"#FFFFFF")+C(cx-w*.25,top+w*.31,w*.065,"#FFFFFF")))+
  P(`M${cx-w} ${bot}V${bot-w*.32}q${w*.35} ${-w*.22} ${w*.75} ${-w*.04}t${w*.8} ${-w*.1}l${w*.5} ${w*.1}V${bot}z`,hill))+
  R(cx-w/2-20,bot-w*.2,w+40,w*.2,0,water)+[0,1,2,3].map(i=>anim("ripple",L(`M${cx-w*.4+i*w*.21} ${bot-w*.15+(i%2)*w*.07}h${w*.09}`,"#FFFFFF",4),i*1.3)).join("")+
  `</g>`+L(`M${cx} ${top}V${bot}M${cx-w/2} ${top+w/2}H${cx+w/2}`,"#E8B994",9)+R(cx-w/2-30,bot,w+60,18,8,"#D9A57F")};
const beam=(x,y,w,fl,dx)=>P(`M${x} ${y}h${w}L${x+w+dx} ${fl+130}h${-w*1.5}z`,"#FFFFFF",'opacity=".2"');
const pendant=(x,len,c="#F8769C",k=1)=>L(`M${x} -20V${len}`,"#B98773",3)+anim("glow",C(x,len+44*k,58*k,"#FFE7A8",'opacity=".5"'))+P(`M${x-48*k} ${len+40*k}a${48*k} ${44*k} 0 0 1 ${96*k} 0z`,c)+E(x,len+41*k,20*k,9*k,"#FFF1C4");
const hang=(x,y,k,d=0)=>G(L("M0 -600V0M-26 34L0 0L26 34","#B98773",3)+P("M-30 34h60l-9 40h-42z","#FFF6F4")+anim("willow",[-24,-8,10,25].map((i,n)=>L(`M${i} 40q${i} ${34+n*8} ${i*.6} ${76+n*18}`,"#93BC8E",5)+E(i*1.3,82+n*9,9,6,"#A9CC9F")+E(i*.9,112+n*16,8,5,"#93BC8E")).join(""),d)+C(-10,32,15,"#A9CC9F")+C(12,30,17,"#93BC8E"),`translate(${x} ${y}) scale(${k})`);
const monstera=(x,y,k,d=0)=>G(shadow(0,2,56)+anim("reed",[[-52,-150,-35],[46,-166,30],[-6,-204,-4],[58,-108,55],[-62,-92,-58]].map(([i,j,r],n)=>L(`M0 -60Q${i*.3} ${j*.6} ${i} ${j}`,"#7FA77C",5)+E(i,j,30,46,n%2?"#9BC295":"#85AF81",`transform="rotate(${r} ${i} ${j})"`)).join(""),d)+P("M-42-70h84l-14 70h-56z","#E9A98C")+R(-48,-78,96,14,6,"#F2C3A8"),`translate(${x} ${y}) scale(${k})`);
const folder=(x,y,c,k=1)=>G(P("M0-62q0-8 8-8h30l10 10h44q8 0 8 8v52H0z",c)+R(0,-50,100,50,8,"#FFFFFF",'opacity=".35"'),`translate(${x} ${y}) scale(${k})`);
const card=(x,y,r,k=1)=>G(R(0,0,60,44,7,"#FFFDFB")+R(10,11,40,5,2,"#F8A6BE")+R(10,23,28,5,2,"#F8A6BE"),`translate(${x} ${y}) rotate(${r}) scale(${k})`);
const niche=(x,top,w,bot,fill,inner)=>P(arch(x,top,w,bot),fill)+inner;
const spine=(x,y,n,k=1)=>Array.from({length:n},(_,i)=>R(x+i*17*k,y-(40+(i*13)%22)*k,13*k,(40+(i*13)%22)*k,3,["#F8769C","#FFF8F1","#AFD19B","#F2C66A","#B9A0C9"][i%5])).join("");
const shelf=(x,y,w)=>R(x,y,w,12,5,"#D9A57F")+P(`M${x+16} ${y+12}h10v18zM${x+w-16} ${y+12}h-10v18z`,"#C99573");
const rug=(x,y,rx,c="#F8769C")=>E(x,y,rx,rx*.14,c,'opacity=".22"')+E(x,y,rx*.78,rx*.105,"none",'stroke="#FFFFFF" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round"');
const clock=(x,y,r)=>C(x,y,r+10,"#E8B994")+C(x,y,r,"#FFFDFB")+[0,90,180,270].map(a=>R(x-2,y-r+6,4,10,2,"#C99573",`transform="rotate(${a} ${x} ${y})"`)).join("")+`<g class="spin" style="transform-origin:${x}px ${y}px">`+L(`M${x} ${y}v${-r*.7}`,"#30262B",4)+`</g>`+L(`M${x} ${y}h${r*.45}`,"#30262B",5)+C(x,y,6,"#F8769C");
const side=(x,y)=>shadow(x,y,46)+L(`M${x} ${y-74}V${y-6}M${x-28} ${y-2}h56`,"#C99573",8)+E(x,y-78,46,10,"#F6D5B2")+R(x-18,y-106,30,26,6,"#FFF6F4")+L(`M${x+12} ${y-100}q16 2 0 14`,"#FFF6F4",5)+anim("steam",L(`M${x-8} ${y-116}q-10-14 0-26q10-12 0-24`,"#FFFFFF",4))+anim("steam",L(`M${x+6} ${y-114}q-10-14 0-26`,"#FFFFFF",4),1.6);

const envelope=(x,y)=>G(R(0,0,190,128,18,"#FFFDFB",'stroke="#F8A6BE" stroke-width="8"')+L("M10 10l85 66 85-66","#F8769C",12),`translate(${x} ${y}) rotate(12)`);
// HOME: loft study with a huge arched river window
const homeRoom=(live,{stand=true}={})=>{const Q=live?q:same;return room(W,H,FL,"#FFF2F5","#FFDDE5","#F6D3BC")+planks(W,H,FL)+
  view(1050,130,470,590,live)+beam(850,330,330,FL,-260)+
  Q("p2",niche(705,250,150,560,"#FFD0DB",shelf(645,350,120)+spine(660,350,5)+shelf(645,450,120)+folder(660,450,"#F8769C",.6)+folder(724,450,"#F2C66A",.45)+shelf(645,540,120)+spine(668,540,4))+hang(1350,230,1,1))+
  Q("p3",pendant(780,150,"#F8769C",.8)+hang(860,96,.8,3))+monstera(1345,FL+56,1.25,2)+side(775,FL+70)+rug(1050,724,300)+
  (stand?abii(1050,724,.39,{alt:["happy","gentleMouth",0],arms:"wave",eyes:"wink",mouth:"bigMouth",live}):"")};
// FEATURES: card workshop — cubby wall, pinboard, rolling ladder
const cubbies=(x,y)=>R(x,y,420,420,26,"#E8B994")+[0,1,2].flatMap(r=>[0,1,2].map(c=>{const X=x+18+c*130,Y=y+18+r*132,k=(r*3+c)%4;return R(X,Y,120,118,16,"#F9E3CC")+[folder(X+14,Y+112,"#F8769C",.9)+folder(X+30,Y+112,"#F2C66A",.6),spine(X+16,Y+114,5,1.25),card(X+16,Y+66,-6)+card(X+44,Y+70,7),P(`M${X+38} ${Y+118}l-6-34h56l-6 34z`,"#FFF6F4")+C(X+48,Y+76,18,"#9BC295")+C(X+72,Y+70,22,"#85AF81")][k]})).join("");
const pinboard=(x,y)=>R(x,y,250,190,24,"#FFFDFB")+R(x+10,y+10,230,170,18,"#FBE7D3")+[[28,30,-7],[108,24,5],[170,46,-3],[46,100,4],[128,96,-8]].map(([i,j,r],n)=>card(x+i,y+j,r,n%2?1:1.1)+C(x+i+30,y+j+2,6,["#F8769C","#AFD19B","#F2C66A"][n%3])).join("");
const ladder=(x,y)=>L(`M${x} ${y}L${x-70} ${FL+40}M${x+70} ${y}L${x} ${FL+40}`,"#C99573",12)+[1,2,3,4].map(i=>L(`M${x-i*14} ${y+i*(FL+40-y)/5}h70`,"#C99573",9)).join("")+shadow(x-35,FL+44,70);
const featuresRoom=()=>room(W,H,FL,"#FFF7EC","#FFE7D3","#EFCBA8")+planks(W,H,FL)+
  R(600,150,880,10,5,"#C99573")+q("p2",pinboard(620,240))+q("p1",cubbies(930,196))+ladder(1420,160)+q("p3",pendant(745,70,"#F2A65A",.85)+hang(895,170,.75,1))+
  rug(980,724,320,"#F2A65A")+abii(940,722,.38,{alt:["happy","bigMouth",2.5],arms:"hold",hold:holdFolder(),eyes:"sparkle",mouth:"bigMouth",live:true})+
  shadow(1225,712,150)+R(1100,586,250,20,10,"#F6D5B2")+L("M1122 606v100M1328 606v100","#C99573",12)+folder(1120,586,"#F8769C")+folder(1178,586,"#F2C66A",.8)+card(1262,544,-6)+card(1290,548,8)+monstera(640,FL+70,.8,3);
// BLOGS: round window nook, Abii really sitting on a big cushion
const nook=()=>room(W,H,FL,"#EFE6FA","#FBDDE7","#D9C4E0")+terrazzo(W,H,FL)+
  C(1050,380,304,"#FFFFFF",'opacity=".65"')+C(1050,380,276,"#B89AC6")+C(1050,380,252,"#E9DDF3")+
  `<clipPath id="nk"><circle cx="1050" cy="380" r="232"/></clipPath><g clip-path="url(#nk)">`+vg(818,148,464,464,"#D8C8EE","#FFD9C4")+q("p1",C(1150,300,46,"#FFC48F")+anim("drift",E(960,270,70,18,"#FFFFFF")+C(946,258,28,"#FFFFFF"))+P("M780 520q130-120 270-40t270-60v200H780z","#B9C3B4"))+R(818,500,464,120,0,"#BFC3E2")+[0,1,2,3].map(i=>anim("ripple",L(`M${880+i*100} ${528+(i%2)*26}h40`,"#FFFFFF",4),i*1.2)).join("")+`</g>`+
  L("M1050 148V612M818 380H1282","#B89AC6",8)+
  q("p2",shelf(590,300,130)+spine(604,300,6)+shelf(640,420,110)+spine(652,420,4)+shelf(1330,330,110)+spine(1340,330,5))+
  q("p3",pendant(690,110,"#B89AC6",.8)+hang(820,130,.9,2)+hang(1300,90,1,4))+
  rug(1045,730,340,"#B89AC6")+R(850,636,400,86,43,"#F8A6BE")+R(850,636,400,36,18,"#FFC2D4")+E(905,628,62,40,"#FFF0D9",'transform="rotate(-24 905 628)"')+E(1198,628,62,40,"#C9E0BC",'transform="rotate(24 1198 628)"')+shadow(1050,724,230,.1)+
  abii(1048,672,.38,{alt:["happy","gentleMouth",4],sit:true,prop:"book",idle:"breath",nod:"read",acc:"glasses",eyes:"lookdown",mouth:"smallMouth",live:true})+side(1340,FL+74)+books(720,716)+monstera(642,FL+40,.62,1);
// SUPPORT: tiny post office — pigeonholes, clock, service counter
const pigeon=(x,y)=>R(x,y,250,310,24,"#C99573")+[0,1,2,3].flatMap(r=>[0,1,2].map(c=>{const X=x+14+c*76,Y=y+14+r*72;return R(X,Y,68,62,10,"#F6D5B2")+((r+c)%2?G(R(0,0,48,32,4,"#FFFDFB")+L("M2 2l22 17 22-17","#F8769C",3),`translate(${X+10} ${Y+28}) rotate(${(r-c)*3})`):"")})).join("");
const bubble=(x,y,k)=>G(anim("bob",R(0,0,130,82,30,"#FFFDFB")+P("M26 78l-8 26 34-24z","#FFFDFB")+[34,65,96].map((X,i)=>anim("twinkle",C(X,41,9,"#F8769C"),i*.4)).join("")),`translate(${x} ${y}) scale(${k})`);
const scallop=(x,y,n,w)=>R(x,y-44,n*w,44,6,"#F8769C")+Array.from({length:n},(_,i)=>P(`M${x+i*w} ${y}h${w}a${w/2} ${w*.42} 0 0 1 ${-w} 0z`,i%2?"#FFF6F4":"#F8769C")).join("");
const supportRoom=()=>room(W,H,FL,"#E9F6F1","#FFEAE4","#E7CDB8")+terrazzo(W,H,FL)+
  q("p1",pigeon(1180,210))+q("p2",clock(725,300,56)+view(905,230,150,430,false))+`<g class="hero-awning">${scallop(600,150,14,62)}</g>`+q("p3",hang(1150,190,.75,2)+bubble(1090,240,.9))+
  abii(1010,670,.37,{alt:["happy","bigMouth",1.5],arms:"wave",acc:"headset",mouth:"bigMouth",live:true})+
  shadow(1020,724,300)+R(790,580,460,142,26,"#EDC29A")+[860,940,1100,1180].map(x=>R(x,610,7,92,4,"#C99573",'opacity=".45"')).join("")+R(772,560,496,34,14,"#F9DFC2")+R(962,626,118,46,14,"#FFF6F4")+`<text x="1021" y="657" font-family="Onest,sans-serif" font-size="22" font-weight="700" fill="#30262B" text-anchor="middle">Help</text>`+
  P("M830 560a30 28 0 0 1 60 0z","#F2C66A")+C(860,530,7,"#C99573")+card(1150,522,-6)+card(1180,526,8)+monstera(1355,FL+66,1,1)+monstera(680,FL+56,.7,3);
const mini=(w,h,c1,c2,floor,body)=>shell(w,h,room(w,h,h*.76,c1,c2,floor)+body);
// 404: a large flat "404" with Abii searching it through a magnifying glass. The page draws the background.
const lostArt=()=>{
  const four=(x)=>{const d=`M${x+40} 150L${x-60} 352H${x+82}M${x+40} 150V450`;return L(d,"#4B3A40",60,'opacity=".08" stroke-linejoin="round" transform="translate(12 14)"')+L(d,"#F8A6BE",60,'stroke-linejoin="round"')+L(`M${x+30} 160L${x-48} 318`,"#FFFFFF",12,'opacity=".55"')};
  const ring=C(1022,312,135,"none",'stroke="#4B3A40" stroke-width="56" opacity=".06"')+C(1010,300,135,"none",'stroke="#F8769C" stroke-width="56"');
  const lens=L("M1064 372L1036 466","#B07D62",30)+C(1082,300,82,"#FFFFFF",'opacity=".28"')+C(1082,300,82,"none",'stroke="#8A5A50" stroke-width="22"')+L("M1040 272q14-28 44-34","#FFFFFF",12);
  const mark=(x,y,size,fill)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="700" fill="${fill}">?</text>`;
  return shadow(1010,792,170)+four(720)+ring+four(1280)+
    abii(1010,790,.40,{alt:["sparkle","bigMouth",1],arms:"raise",eyes:"lookup",mouth:"o",head:-5,idle:"sway",nod:"tilt",tool:lens})+
    anim("bob",mark(846,452,66,"#F8769C"))+anim("bob",mark(806,506,40,"#B89AC6"),1.6);
};
const scenes={
  notfound:()=>({w:850,h:740,body:G(lostArt(),"translate(-590 -100)")}),
  home:()=>shell(W,H,homeRoom(true)),
  features:()=>shell(W,H,featuresRoom()),
  blogs:()=>shell(W,H,nook()),
  support:()=>shell(W,H,supportRoom()),
  organize:()=>mini(760,420,"#FFF7EC","#FFE7D3","#EFCBA8",planks(760,420,319)+pendant(150,30,"#F2A65A",.8)+hang(650,60,.8)+shelf(70,190,190)+spine(86,190,8)+view(560,70,190,270,false)+rug(360,384,200,"#F2A65A")+abii(360,386,.25,{alt:["sparkle","o",3],arms:"hold",hold:holdFolder(),eyes:"happy",nod:"tilt",mouth:"bigMouth"})+R(520,296,190,16,8,"#F6D5B2")+L("M540 312v68M690 312v68","#C99573",9)+folder(540,296,"#F2C66A",.7)+card(640,262,7),"Abii na nag-aayos ng folders"),
  read:()=>mini(500,420,"#FFF2F5","#FFDDE5","#F6D3BC",planks(500,420,319)+view(250,60,260,300,false)+hang(70,60,.8,1)+monstera(440,384,.75)+rug(250,386,150)+abii(250,388,.25,{alt:["open","o",5],prop:"book",acc:"glasses",eyes:"lookdown",mouth:"smallMouth",head:-5,idle:"breath",nod:"read"}),"Abii na nagbabasa"),
  recall:()=>mini(500,420,"#EFE6FA","#FBDDE7","#D9C4E0",terrazzo(500,420,319)+C(130,130,62,"#FFFFFF",'opacity=".7"')+clock(130,130,44)+pendant(390,30,"#B89AC6",.7)+rug(240,386,160,"#B89AC6")+abii(230,388,.25,{alt:["sparkle","bigMouth",1],arms:"chin",eyes:"lookup",idle:"breath",nod:"tilt",mouth:"o",head:8})+anim("bob",card(366,180,8,1.4))+`<text x="395" y="162" font-size="46" font-weight="700" fill="#F8769C" font-family="sans-serif">?</text>`+monstera(455,386,.6,2),"Abii na nag-iisip ng sagot"),
  celebrate:()=>mini(760,420,"#E9F6F1","#FFEAE4","#E7CDB8",terrazzo(760,420,319)+scallop(0,58,13,60)+hang(120,110,.7)+view(380,90,230,290,false)+shelf(560,200,150)+P("M606 200h56l-10-14h-36zM620 186h28v-20h-28z","#C99573")+P("M602 118h64v30a32 36 0 0 1-64 0z","#F2C66A")+monstera(90,386,.8)+rug(380,388,180)+abii(380,370,.26,{alt:["sparkle","o",6],arms:"cheer",eyes:"happy",idle:"hop",mouth:"bigMouth",acc:"party"}),"Abii na nagdiriwang"),
  night:()=>shell(640,600,room(640,600,450,"#3B2F3A","#54404F","#4A3A45")+view(320,70,330,400,false,{sky1:"#2E2A48",sky2:"#5B4A6E",sun:"#FFF0C9",hill:"#3F4B52",water:"#4B4A6E",night:true})+[[230,150],[270,205],[400,120],[420,230]].map(([x,y],i)=>anim("twinkle",C(x,y,3,"#FFF3D6"),i*.7)).join("")+pendant(90,70,"#F8769C",.8)+hang(565,80,.9)+rug(320,536,200)+abii(320,540,.3,{alt:["sleepy","o",0.5],prop:"book",acc:"nightcap",eyes:"sleepy",idle:"sleep",nod:"doze",mouth:"gentleMouth",head:6})+side(540,540)+books(80,540),SM,"Abii na nag-aaral sa gabi"),
  s1:()=>mini(420,340,"#FFF7EC","#FFE7D3","#EFCBA8",shelf(36,120,130)+spine(48,120,6)+hang(350,60,.6)+view(270,50,130,200,false)+rug(200,312,130,"#F2A65A")+abii(190,314,.2,{alt:["happy","bigMouth",2],arms:"hold",hold:holdFolder("#F2A65A"),idle:"sway",nod:"tilt",eyes:"wink",mouth:"bigMouth"})+folder(300,314,"#F2C66A",.7),"Abii na gumagawa ng folders"),
  s2:()=>mini(420,340,"#EFE6FA","#FBDDE7","#D9C4E0",clock(80,100,32)+pendant(330,30,"#B89AC6",.6)+rug(210,312,130,"#B89AC6")+abii(200,314,.2,{alt:["sparkle","o",4.5],arms:"raise",eyes:"wink",mouth:"bigMouth",head:-6,idle:"hop",tool:card(895,480,10,3.2)})+card(330,266,8)+monstera(52,312,.5),"Abii na nagre-review"),
  s3:()=>mini(420,340,"#E9F6F1","#FFEAE4","#E7CDB8",R(40,60,130,110,18,"#FFFDFB")+R(62,120,20,32,4,"#F8A6BE")+R(94,100,20,52,4,"#AFD19B")+R(126,82,20,70,4,"#F8769C")+scallop(180,40,6,40)+rug(230,312,130)+abii(230,314,.2,{alt:["happy","bigMouth",6.5],arms:"point",idle:"hop",eyes:"sparkle",mouth:"o",head:-5})+monstera(380,312,.55),"Abii na nagdiriwang ng progress"),
  cta:()=>shell(1280,440,room(1280,440,350,"#FFE8EF","#FFD6E0","#F6D3BC")+planks(1280,440,350)+view(980,50,330,330,false)+pendant(690,30,"#F8769C",.75)+hang(1215,60,.9)+shelf(640,230,140)+spine(652,230,7)+monstera(1215,412,.95)+rug(980,414,220)+abii(960,416,.26,{alt:["wink","bigMouth",3.5],arms:"open",eyes:"happy",idle:"hop",mouth:"bigMouth"})+side(720,414),FILL,""),
  contact:()=>shell(500,640,G(room(1700,640,488,"#E9F6F1","#FFEAE4","#E7CDB8"),"translate(-600 0)")+clock(84,350,34)+hang(462,40,.7)+monstera(52,540,.8)+rug(235,572,170)+abii(225,574,.29,{alt:["happy","gentleMouth",5.5],arms:"raise",eyes:"wink",mouth:"bigMouth",tool:envelope(880,500)})+shadow(424,572,40)+R(416,470,14,102,4,"#C99573")+P("M384 474v-52a40 40 0 0 1 80 0v52z","#F8769C")+R(402,434,44,30,4,"#FFF6F4")+L("M402 436l22 16 22-16","#F8769C",3),FILL,"Abii sa tabi ng mailbox"),

};

/** Markup is deterministic per name, so server and client render the same ids. */
export function buildScene(name){
  uid=0; id=0;
  const {w,h,body}=scenes[name]();
  const scoped=(`<defs>${a.defs}</defs>`+body).replace(/(id="|url\(#)/g,`$1${name}-`);
  return {viewBox:`0 0 ${w} ${h}`,markup:scoped};
}
