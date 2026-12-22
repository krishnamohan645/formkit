const fs=require('fs'),SR=44100,M=JSON.parse(process.argv[3]),D=M.d,N=SR*D,A=new Float32Array(N),B=new Float32Array(N),mA=new Float32Array(N),mB=new Float32Array(N);
let s=3;const rnd=()=>((s=(s*16807)%2147483647)/2147483647)*2-1,T=Math.PI*2;
function add(t0,d,f,g=1,pan=0,m=false){const a=m?mA:A,b=m?mB:B,i0=Math.round(t0*SR),n=d*SR|0;for(let i=0;i<n&&i0+i<N;i++){if(i0+i<0)continue;const v=f(i/SR,i/n)*g;a[i0+i]+=v*Math.min(1,1-pan);b[i0+i]+=v*Math.min(1,1+pan)}}
const kick=(t,g=.85)=>{let ph=0;add(t,.38,x=>{ph+=T*(46+130*Math.exp(-x*38))/SR;return Math.sin(ph)*Math.exp(-x*8.5)+(x<.004?rnd()*.3:0)},g)};
const hat=(t,g=.09,d=.05)=>{let l=0;add(t,d*3,x=>{const n=rnd(),h=n-l;l=n;return h*Math.exp(-x/d*2.2)},g,.25)};
const clap=(t,g=.28)=>{let lo=0,hi=0;add(t,.25,x=>{const n=rnd();lo+=.35*(n-lo);hi+=.08*(lo-hi);const e=x<.03?1-((x*100)%1)*.7:Math.exp(-(x-.03)*20);return(lo-hi)*e*1.6},g,-.05)};
const noise=(t,d,g,up)=>{let l=0,h=0;add(t,d,(x,p)=>{const c=up?.01+.4*p*p:.02+.35*Math.sin(p*Math.PI)**2;l+=c*(rnd()-l);h+=.012*(l-h);return(l-h)*(up?p*p:Math.sin(p*Math.PI)**2)},g)};
const whoosh=(t,g=.5)=>noise(t-.3,.6,g,false);
const key=(t,g=.1)=>{let l=0;add(t,.035,x=>{l+=.5*(rnd()-l);return l*Math.exp(-x*160)+Math.sin(T*(1700+rnd()*20)*x)*Math.exp(-x*260)*.4},g*(1+rnd()*.3),rnd()*.2)};
const bell=(t,f,g=.14,d=.9,pan=0)=>add(t,d,x=>(Math.sin(T*f*x)+.35*Math.sin(T*f*2.01*x)*Math.exp(-x*7))*Math.exp(-x*5)*Math.min(1,x*400),g,pan);
const pluck=(t,f,g,pan)=>{let l=0;add(t,.45,x=>{const p=(f*x)%1,saw=2*p-1,c=.03+.3*Math.exp(-x*16);l+=c*(saw-l);return l*Math.exp(-x*7)},g,pan,true)};
const pad=(t,d,f,g,pan)=>{let l=0;add(t,d,x=>{const v=((f*x)%1)+((f*1.004*x)%1)+((f*.996*x)%1)-1.5;l+=.045*(v-l);return l*Math.min(1,x*4)*Math.min(1,(d-x)*4)},g,pan,true)};
const bass=(t,d,f,g)=>add(t,d,x=>Math.tanh(1.6*Math.sin(T*f*x)+.3*Math.sin(T*2*f*x))*Math.min(1,x*150)*Math.min(1,(d-x)*30),g,0,true);
const hz=m=>440*2**((m-69)/12);
const boom=t=>{let ph=0;add(t,1.3,x=>{ph+=T*(34+60*Math.exp(-x*12))/SR;return Math.sin(ph)*Math.exp(-x*3)},.65)};
const bad=t=>add(t,.28,x=>Math.sign(Math.sin(T*(x<.13?165:130)*x))*(1-x/.28)*.5+rnd()*.03,.22);
const end=D-2.3,k0=M.key,prog=[[53,57,60,64],[57,60,64,67],[55,59,62,66],[52,55,59,62]],root=[29,33,31,28];
for(let b=0;b*.5<end-.01;b++){const t=b*.5,bar=(b>>2)%4,c=prog[bar],on=t>=M.drop;
 if(on||b%2==0)kick(t,on?.8:.45);if(on&&b%2)clap(t,.22);hat(t+.25,on?.11:.06,.06);if(on){hat(t+.125,.045);hat(t+.375,.045)}
 if(on||b%4==0)bass(t+(on?.25:.02),.22,hz(root[bar]+12+k0),.34);
 [0,3,6].forEach((q,k)=>{if(k==1||b%2==0)pluck(t+q*.0625,hz(c[(b+k)%4]+12+k0),on?.3:.17,k%2?.4:-.4)});
 if(b%4==0)c.forEach((m,i)=>pad(t,Math.min(2,end-t+.2),hz(m+k0),.09,i%2?.5:-.5))}
const fx={pop:t=>add(t,.12,x=>Math.sin(T*(380+1500*x)*x)*Math.exp(-x*32),.32),key:(t,n)=>{for(let i=0;i<n;i++)key(t+i*.07,.13)},click:t=>{key(t,.55);key(t+.06,.25)},bell:t=>{bell(t,hz(79+k0),.13);bell(t+.09,hz(84+k0),.13)},whoosh:t=>whoosh(t,.7),bad,boom,clap:t=>clap(t,.35),strike:t=>{whoosh(t+.1,.35);key(t+.2,.4)}};
for(const [n,t,a] of M.sfx)fx[n](t,a);
whoosh(end+.15,.7);boom(end+.25);[41,53,57,60,64].forEach((m,i)=>pad(end+.2,2.05,hz(m+k0),.13,i%2?.5:-.5));[72,76,79,84].forEach((m,i)=>bell(end+.45+i*.1,hz(m+k0),.09,1.4,i%2?.4:-.4));
// sidechain + stereo echo on the music bus
const dl=SR*.375|0;for(let i=dl;i<N;i++){const a=mB[i-dl]*.28,b=mA[i-dl]*.28;mA[i]+=a;mB[i]+=b}
for(let i=0;i<N;i++){const t=i/SR,k=t>=M.drop&&t<end?1-.65*Math.exp(-((t%.5))*9):1,f=Math.min(1,(D-t)/.8);A[i]=Math.tanh((A[i]+mA[i]*k)*.95)*f;B[i]=Math.tanh((B[i]+mB[i]*k)*.95)*f}
const w=Buffer.alloc(44+N*4);w.write('RIFF',0);w.writeUInt32LE(36+N*4,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(2,22);w.writeUInt32LE(SR,24);w.writeUInt32LE(SR*4,28);w.writeUInt16LE(4,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(N*4,40);
for(let i=0;i<N;i++){w.writeInt16LE(A[i]*32000|0,44+i*4);w.writeInt16LE(B[i]*32000|0,46+i*4)}fs.writeFileSync(process.argv[2],w);
