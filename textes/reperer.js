/* Repère où sont les textes sur une couverture qui n'est pas dans titres.json. Tout se passe sur l'appareil. */
import * as ort from './ort.mjs';
ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths={wasm:new URL('./ort-wasm-simd-threaded.wasm',import.meta.url).href};
let net=null;const two=v=>Math.max(0,Math.min(1295,Math.round(v*1000))).toString(36).padStart(2,'0');
onmessage=async({data:{id,w,h,px}})=>{try{net??=ort.InferenceSession.create(new URL('./repere.onnx',import.meta.url).href);const s=await net.catch(e=>{net=null;throw e}),n=w*h,f=new Float32Array(3*n);
  for(let i=0;i<n;i++)for(let c=0;c<3;c++)f[c*n+i]=(px[i*4+2-c]/255-[.485,.456,.406][c])/[.229,.224,.225][c];
  const o=(await s.run({[s.inputNames[0]]:new ort.Tensor('float32',f,[1,3,h,w])}))[s.outputNames[0]].data,seen=new Uint8Array(n),R=[];
  for(let k=0;k<n;k++){if(seen[k]||o[k]<.3)continue;const st=[k];seen[k]=1;let x0=w,x1=0,y0=h,y1=0,a=0,sum=0;while(st.length){const p=st.pop(),x=p%w,y=p/w|0;a++;sum+=o[p];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(const q of[x?p-1:-1,x<w-1?p+1:-1,p-w,p+w])if(q>=0&&q<n&&!seen[q]&&o[q]>=.3){seen[q]=1;st.push(q)}}
    const W=x1-x0+1,H=y1-y0+1;if(a<12||sum/a<.5)continue;const g=W*H*1.6/(2*(W+H));R.push([(x0-g)/w,(y0-g)/h,(x1+g)/w,(y1+g)/h])}
  postMessage({id,t:'||'+R.slice(0,60).map(r=>r.map(two).join('')).join('')})}catch(e){postMessage({id,e:String(e)})}};
