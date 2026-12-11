import * as T from 'three';

/** Authored material maps and printed props for the office, all local assets. */
export function surfaces(maxAnisotropy:number) {
 const textures:T.Texture[]=[];
 const canvas=(w=1024,h=1024)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const texture=(c:HTMLCanvasElement,color=true)=>{const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=maxAnisotropy;textures.push(t);return t;};
 let seed=1387;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 function grain(base:number,variation:number,kind:'wood'|'plaster'|'metal') {
  const c=canvas(),ctx=c.getContext('2d')!,im=ctx.createImageData(1024,1024);
  for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){const k=(y*1024+x)*4;let v=base+(rnd()-.5)*variation;
   if(kind==='wood')v+=Math.sin(y*.25+Math.sin(x*.012)*1.3)*5+Math.sin(y*.86+x*.001)*2;
   if(kind==='metal')v+=Math.sin(y*4.7)*2;
   im.data[k]=im.data[k+1]=im.data[k+2]=v;im.data[k+3]=255;
  }ctx.putImageData(im,0,0);return texture(c,false);
 }
 const plaster=grain(190,22,'plaster'),wood=grain(170,13,'wood'),metal=grain(180,15,'metal');
 for(const t of [plaster,wood,metal]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);}
 const albedo=canvas();const ac=albedo.getContext('2d')!;ac.fillStyle='#f3f0e9';ac.fillRect(0,0,1024,1024);
 for(let i=0;i<1400;i++){ac.strokeStyle=`rgba(77,59,38,${rnd()*.055})`;ac.lineWidth=.5+rnd()*1.6;const y=rnd()*1024;ac.beginPath();ac.moveTo(0,y);ac.bezierCurveTo(300,y+rnd()*12,650,y-rnd()*10,1024,y+4);ac.stroke();}
 const woodColor=texture(albedo);woodColor.wrapS=woodColor.wrapT=T.RepeatWrapping;woodColor.repeat.set(2,2);
 function material(color:string,kind:'wood'|'plaster'|'metal',roughness=.7,metalness=0){const map={wood,plaster,metal}[kind];return new T.MeshStandardMaterial({color,map:kind==='wood'?woodColor:null,roughness,metalness,bumpMap:map,bumpScale:kind==='plaster'?.025:.012,roughnessMap:map});}
 function image(path:string, crop?:[number,number,number,number]){const t=new T.TextureLoader().load(path);t.colorSpace=T.SRGBColorSpace;t.anisotropy=maxAnisotropy;if(crop){t.offset.set(crop[0],crop[1]);t.repeat.set(crop[2],crop[3]);}textures.push(t);return t;}
 function printed(draw:(ctx:CanvasRenderingContext2D)=>void,w=768,h=1024){const c=canvas(w,h);draw(c.getContext('2d')!);return texture(c);}
 const jobcard=printed(ctx=>{ctx.fillStyle='#e3dcc7';ctx.fillRect(0,0,768,1024);ctx.fillStyle='#263f4c';ctx.fillRect(0,0,768,110);ctx.fillStyle='#f3edda';ctx.font='bold 38px monospace';ctx.fillText('MAINTENANCE / SHIFT LOG',38,69);ctx.fillStyle='#4b5352';ctx.font='23px monospace';ctx.fillText('BAY 04     |     HANDOVER COPY',38,160);ctx.strokeStyle='#9d9e8d';ctx.lineWidth=2;for(let i=0;i<12;i++){ctx.strokeRect(38,205+i*55,692,55);ctx.fillText(String(i+1).padStart(2,'0'),52,240+i*55);}ctx.fillStyle='#60665c';ctx.font='21px monospace';['Safety checks','Open work orders','Parts & tooling','Next shift briefing'].forEach((s,i)=>ctx.fillText(s,120,240+i*55));ctx.save();ctx.translate(445,850);ctx.rotate(-.1);ctx.strokeStyle='#9c5144';ctx.strokeRect(0,0,230,65);ctx.fillStyle='#9c5144';ctx.font='30px monospace';ctx.fillText('REVIEWED',30,44);ctx.restore();});
 const calendar=printed(ctx=>{ctx.fillStyle='#eee8d7';ctx.fillRect(0,0,768,1024);ctx.fillStyle='#8a4d3e';ctx.fillRect(0,0,768,230);ctx.fillStyle='#f6edda';ctx.font='bold 70px Georgia';ctx.fillText('December',45,115);ctx.font='30px monospace';ctx.fillText('2026  /  HANGAR OFFICE',45,180);const days=['M','T','W','T','F','S','S'];ctx.fillStyle='#2b3f47';ctx.font='28px monospace';days.forEach((s,i)=>ctx.fillText(s,65+i*96,305));for(let d=1;d<=31;d++){const i=d,xx=60+(i%7)*96,yy=390+Math.floor(i/7)*100;ctx.fillStyle='#36464c';ctx.fillText(String(d).padStart(2,'0'),xx,yy);if(d===8){ctx.strokeStyle='#ad5e4b';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(xx+16,yy-10,31,30,-.2,0,Math.PI*2);ctx.stroke();}}ctx.font='italic 30px Georgia';ctx.fillStyle='#687464';ctx.fillText('Make time to build things.',60,970);});
 const sketch=printed(ctx=>{ctx.fillStyle='#dbd1b8';ctx.fillRect(0,0,768,1024);ctx.strokeStyle='#5c737b';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(390,160);ctx.bezierCurveTo(340,230,355,550,350,800);ctx.lineTo(260,880);ctx.lineTo(380,850);ctx.lineTo(510,880);ctx.lineTo(420,800);ctx.bezierCurveTo(425,550,435,230,390,160);ctx.moveTo(370,410);ctx.lineTo(80,650);ctx.lineTo(95,700);ctx.lineTo(370,550);ctx.moveTo(410,410);ctx.lineTo(690,650);ctx.lineTo(675,700);ctx.lineTo(410,550);ctx.stroke();ctx.font='28px monospace';ctx.fillStyle='#405768';ctx.fillText('AIRCRAFT / GENERAL ARRANGEMENT',30,80);ctx.font='18px monospace';ctx.fillText('REFERENCE ONLY     SCALE 1:200',30,970);});
 return {material,image,printed,jobcard,calendar,sketch,textures,dispose(){textures.forEach(t=>t.dispose());}};
}
