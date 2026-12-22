// Synthesises the original soundtrack + sound effects (120 bpm) to a WAV.
const fs=require('fs'),SR=44100,D=31,N=SR*D,A=new Float32Array(N),B=new Float32Array(N),mA=new Float32Array(N),mB=new Float32Array(N);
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
// intro
for(let i=0;i<20;i++)key(.25+i*.065,.16);
[0,.5,1,1.5].forEach((t,i)=>bell(t,hz([72,76,79,83][i]),.05,1,i%2?.4:-.4));
key(2.12,.6);bell(2.2,hz(84),.16);bell(2.29,hz(91),.16);whoosh(2.9,.8);
// question
kick(3,1);kick(4,1);kick(5,.8);pad(3,2.9,hz(33),.5,0);pad(3,2.9,hz(45),.2,.3);pad(4,1.9,hz(52),.16,-.3);noise(5,1,.75,true);
// main groove, 6s-26s
const ch=[[53,57,60,64],[55,59,62,66],[52,55,59,62],[57,60,64,67]],root=[29,31,28,33];
for(let b=0;b<40;b++){const t=6+b*.5,bar=(b>>2)%4,c=ch[bar],soft=t>=8&&t<9;
 if(!(t>=25.5))kick(t,soft?.6:.85);if(b%2&&t>8)clap(t);hat(t+.25,.12,.07);if(t>=12){hat(t+.125,.05);hat(t+.375,.05)}
 bass(t+.25,.2,hz(root[bar]+12),.34);bass(t+.02,.2,hz(root[bar]+12),.2);
 [0,3,6].forEach((q,k)=>{if((b%2==0)||k==1)pluck(t+q*.0625,hz(c[(b+k)%4]+12),.34,k%2?.4:-.4)});
 if(b%4==0)c.forEach((m,i)=>pad(t,2,hz(m),.1,i%2?.5:-.5))}
// hits + effects
const boom=t=>{let ph=0;add(t,1.4,x=>{ph+=T*(34+60*Math.exp(-x*12))/SR;return Math.sin(ph)*Math.exp(-x*2.8)},.7);noise(t-.02,.9,.3,false)};
boom(6);[6.2,6.31,6.42].forEach((t,i)=>bell(t,hz([76,79,84][i]),.12));
[8,12,17,20,23,26].forEach(t=>whoosh(t,.75));whoosh(14.7,.45);
for(let i=0;i<17;i++)key(8.9+i*.073,.13);bell(10.25,hz(88),.13);
for(let i=0;i<5;i++)bell(12.5+i*.375,hz([76,79,81,84,88][i]),.1,.6,i%2?.3:-.3);
for(let i=0;i<22;i++)key(14.9+i*.065,.09);
noise(17.4,1.1,.5,false);for(let i=0;i<14;i++)add(17.8+i*.05,.09,x=>Math.sin(T*(420-2400*x)*x)*Math.exp(-x*40),.13,rnd()*.5);
for(let i=0;i<8;i++)bell(20.3+i*.07,hz([72,74,76,79,81,84,86,88][i]),.07,.5,i%2?.5:-.5);
for(let i=0;i<6;i++){clap(23+i*.5,.35)}noise(25,1,.6,true);
// outro
boom(26);[41,53,57,60,64,67].forEach((m,i)=>pad(26,2.1,hz(m),.13,i%2?.5:-.5));[36,48,55,60,64,71].forEach((m,i)=>pad(28,2.9,hz(m),.13,i%2?.5:-.5));kick(28,.8);
[72,76,79,83].forEach((m,i)=>bell(26+i*.125,hz(m),.09,1.4,i%2?.4:-.4));[79,84,88,91].forEach((m,i)=>bell(28.5+i*.125,hz(m),.09,2,i%2?.4:-.4));
// sidechain + stereo echo on the music bus
const dl=SR*.375|0;for(let i=dl;i<N;i++){const a=mB[i-dl]*.28,b=mA[i-dl]*.28;mA[i]+=a;mB[i]+=b}
for(let i=0;i<N;i++){const t=i/SR,k=t>=6&&t<25.5?1-.65*Math.exp(-((t%.5))*9):1,f=Math.min(1,(D-t)/1.2);A[i]=Math.tanh((A[i]+mA[i]*k)*.95)*f;B[i]=Math.tanh((B[i]+mB[i]*k)*.95)*f}
const w=Buffer.alloc(44+N*4);w.write('RIFF',0);w.writeUInt32LE(36+N*4,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(2,22);w.writeUInt32LE(SR,24);w.writeUInt32LE(SR*4,28);w.writeUInt16LE(4,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(N*4,40);
for(let i=0;i<N;i++){w.writeInt16LE(A[i]*32000|0,44+i*4);w.writeInt16LE(B[i]*32000|0,46+i*4)}fs.writeFileSync(process.argv[2],w);
