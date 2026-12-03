// Procedural Founder's Hall, drawn from the supplied Cedarville reference photographs.
// Pure Canvas geometry; no raster assets or external resources.
type V = [number, number, number];
interface FoundersOptions { scale?: number; showBase?: boolean; showProps?: boolean; level?: number; time?: number; }
export function drawFoundersHall(ctx: CanvasRenderingContext2D, cx: number, cy: number, options: FoundersOptions = {}): void {
  const {scale=1,showBase=true,showProps=true,level=1}=options;
  ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);
  const ink='#26303a',stone='#e8e2d1',shade='#c9c5b9';
  ctx.lineJoin='round';ctx.lineCap='round';
  // Preserve the approved building geometry; only recenter its original lot.
  const p=([x,y,z]:V):[number,number]=>[(x-y+14)*.8660254,(x+y-14)*.5-z];
  // The landscape slab independently follows the game's centered 3x3 grid.
  const lot=([x,y,z]:V):[number,number]=>{
    const u=x*3/152, v=(y-14)*3/88;
    return [(u-v)*32/.78,((u+v)*16)/.78-z];
  };
  function poly(v:V[],color:string,stroke=true,w=.8,project=p):void {
    ctx.beginPath();v.forEach((a,i)=>{const [x,y]=project(a);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.closePath();ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=ink;ctx.lineWidth=w;ctx.stroke();}
  }
  function line(a:V,b:V,color=ink,w=.65):void {const A=p(a),B=p(b);ctx.beginPath();ctx.moveTo(...A);ctx.lineTo(...B);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();}
  // Front planes run along x; the visible right-hand return runs along y.
  function wall(a:number,b:number,plane:number,z0:number,z1:number,side=false,color='#a35443'):void {
    poly(side?[[plane,a,z0],[plane,b,z0],[plane,b,z1],[plane,a,z1]]:[[a,plane,z0],[b,plane,z0],[b,plane,z1],[a,plane,z1]],color);
  }
  function brick(a:number,b:number,plane:number,z0:number,z1:number,side=false):void {
    wall(a,b,plane,z0,z1,side,side?'#844035':'#ad5c48');
    const q=(u:number,z:number):V=>side?[plane,u,z]:[u,plane,z];
    for(let z=z0+2.4,row=0;z<z1;z+=2.4,row++){
      line(q(a+.3,z),q(b-.3,z),side?'#975448':'#c27a62',.28);
      for(let u=a+((row%2)*3.1);u<b;u+=6.2)if(u>a+.6)line(q(u,z),q(u,z+2.1),side?'#67382f':'#8f493a',.25);
    }
  }
  function trim(a:number,b:number,plane:number,z:number,side=false,h=1.7):void{wall(a,b,plane,z,z+h,side,side?shade:stone);}
  function sash(u:number,plane:number,z:number,w=7.6,h=18,side=false):void {
    const q=(a:number,b:number):V=>side?[plane+.3,a,b]:[a,plane+.3,b];
    const panel=(a:number,b:number,c:number,d:number,color:string,stroke=false):void=>poly([q(a,c),q(b,c),q(b,d),q(a,d)],color,stroke,.4);
    panel(u-w/2-.6,u+w/2+.6,z-.8,z+h+.7,side?'#d5d6cd':'#f1efe4',true);
    panel(u-w/2+.6,u+w/2-.6,z+.4,z+h-.5,side?'#324b54':'#405e67');
    panel(u-w/2+.8,u-.3,z+h*.52,z+h-.8,side?'#506b72':'#719598');
    line(q(u,z+.6),q(u,z+h-.6),'#f4f0e5',.65);
    for(const r of [.25,.5,.75])line(q(u-w/2+.5,z+h*r),q(u+w/2-.5,z+h*r),'#f4f0e5',r===.5?.9:.45);
    line(q(u-w/2-.9,z-1.1),q(u+w/2+.9,z-1.1),stone,1.05);
  }
  function arch(u:number,plane:number,z:number):void {
    const v:V[]=[[u-5.2,plane,z],[u+5.2,plane,z],[u+5.2,plane,z+12]];
    for(let i=0;i<=16;i++){const a=i*Math.PI/16;v.push([u+5.2*Math.cos(a),plane,z+12+5.2*Math.sin(a)]);}
    poly(v,stone,true,.6);
    const glass:V[]=[[u-4,plane+.1,z+1],[u+4,plane+.1,z+1],[u+4,plane+.1,z+12]];
    for(let i=0;i<=16;i++){const a=i*Math.PI/16;glass.push([u+4*Math.cos(a),plane+.1,z+12+4*Math.sin(a)]);}
    poly(glass,'#344d55',false);line([u,plane+.2,z+1],[u,plane+.2,z+16],stone,.65);
    for(const zz of [z+6,z+12])line([u-4,plane+.2,zz],[u+4,plane+.2,zz],stone,.65);
    for(const a of [Math.PI/4,Math.PI*3/4])line([u,plane+.2,z+12],[u+4*Math.cos(a),plane+.2,z+12+4*Math.sin(a)],stone,.55);
  }
  function hip(x0:number,x1:number,y0:number,y1:number,z:number,rise:number):void {
    const mid=(y0+y1)/2,r0=x0+Math.min(12,(x1-x0)/3),r1=x1-Math.min(12,(x1-x0)/3);
    poly([[x0,y0,z],[x1,y0,z],[r1,mid,z+rise],[r0,mid,z+rise]],'#4e5559');
    poly([[x0,y0,z],[x0,y1,z],[r0,mid,z+rise]],'#647076');
    poly([[x0,y1,z],[x1,y1,z],[r1,mid,z+rise],[r0,mid,z+rise]],'#59646b');
    poly([[x1,y0,z],[x1,y1,z],[r1,mid,z+rise]],'#3e494f');
    for(const t of [.25,.5,.75]){
      line([x0+(r0-x0)*t,y1+(mid-y1)*t,z+rise*t],[x1+(r1-x1)*t,y1+(mid-y1)*t,z+rise*t],'#768188',.45);
    }
    line([r0,mid,z+rise],[r1,mid,z+rise],'#8e999c',.8);
  }
  function shrub(x:number,y:number,r=3.8):void {
    for(const [dx,dy,rr,color] of [[-2,0,r*.8,'#3e743c'],[2,0,r*.8,'#4f873e'],[0,-2,r,'#68934a'],[-1,-3,r*.55,'#89b35c']] as [number,number,number,string][]){
      const [sx,sy]=p([x,y,3]);ctx.beginPath();ctx.arc(sx+dx,sy+dy,rr,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#345535';ctx.lineWidth=.65;ctx.stroke();
    }
  }
  if(showBase){
    poly([[-76,-30,-3],[76,-30,-3],[76,58,-3],[-76,58,-3]],'#828e82',true,.8,lot);
    poly([[-76,-30,0],[76,-30,0],[76,58,0],[-76,58,0]],'#80ac52',true,.8,lot);
    // Curved pale walk across the front lawn, as in the campus photographs.
    const walk:V[]=[];for(let i=0;i<=24;i++){const x=-75+i*150/24;walk.push([x,39+12*Math.cos(x/85),.2]);}
    for(let i=24;i>=0;i--){const x=-75+i*150/24;walk.push([x,47+10*Math.cos(x/85),.2]);}poly(walk,'#d3c9b0',true,.55,lot);
    // Join the unchanged entrance to the walkway on the corrected landscape slab.
    const entryWalk=[p([-8,28,.4]),p([8,28,.4]),lot([11,51,.4]),lot([-11,51,.4])];
    ctx.beginPath();entryWalk.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();ctx.fillStyle='#dcd4c1';ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=.55;ctx.stroke();

  }
  // Broad brick wings, three complete rows of windows and shallow hipped roofs.
  brick(-66,-22,21,0,84);brick(22,66,21,0,84);brick(-23,21,66,0,84,true);
  for(const z of [3,31,58,84]){trim(-66.6,-22,21.5,z);trim(22,66.6,21.5,z);trim(-23.6,21.5,66.6,z,true);}
  for(const x of [-57,-44,-31,31,44,57])for(const z of [8,35,62])sash(x,21.6,z,7.8,17.5);
  for(const y of [-14,1,15])for(const z of [8,35,62])sash(y,66.7,z,7,17.5,true);
  // End-wall edge quoins and pale boxed eaves.
  wall(-66,-64.5,21.65,4,84,false,'#d8cbb5');wall(64.5,66,21.65,4,84,false,'#d8cbb5');
  // Upper return of the center block stands behind the lower wing roof.
  brick(-23,21,22,84,107,true);
  trim(-23,21,22.5,107,true,2.6);
  hip(-68,-20,-25,23,87,11);hip(20,68,-25,23,87,11);
  // Raised central pavilion projects forward, with the reference's two arched ground windows.
  brick(21,29,22,0,107,true);brick(-22,22,29,0,107);
  trim(-22.6,22.6,29.6,3);trim(-22.6,22.6,29.6,32, false,1.5);trim(-22.6,22.6,29.6,72,false,1.7);
  trim(21,29.6,22.6,3,true);trim(21,29.6,22.6,32,true);trim(21,29.6,22.6,72,true);
  arch(-10.2,29.8,8);arch(10.2,29.8,8);
  for(const x of [-14,0,14]){sash(x,29.8,40,8,24);sash(x,29.8,79,8,20);}
  // Restrained pale corner piers frame the central brick rather than obscuring it.
  wall(-22,-20.7,29.85,4,107,false,'#d9cbb3');wall(20.7,22,29.85,4,107,false,'#d9cbb3');
  trim(-23.5,23.5,30.2,107,false,2.6);trim(-24,24,30.6,109.6,false,1.4);
  trim(-24,30.6,23.5,107,true,2.6);
  hip(-25,25,-25,32,111,12);
  // White open cupola with broad cornice and brown/copper pyramidal roof.
  const bx=-8,ex=8,by=6,ey=22,z0=122,z1=141,peak=168;
  poly([[bx-1,by-1,z0],[ex+1,by-1,z0],[ex+1,ey+1,z0],[bx-1,ey+1,z0]],stone,true,.7);
  wall(bx,ex,ey,z0,z1,false,'#3e514b');wall(by,ey,ex,z0,z1,true,'#30433f');
  for(const x of [bx,bx+13.6])wall(x,x+2.4,ey+.2,z0,z1,false,'#f1ecdc');
  for(const y of [by,ey-2.4])wall(y,y+2.4,ex+.25,z0,z1,true,'#d7d7ca');
  // Open arches beneath the white lintel; a small bell remains visible in shadow.
  line([-3.6,ey+.4,135.5],[3.6,ey+.4,135.5],stone,1);
  const bp=p([0,18,131]);ctx.fillStyle='#a89460';ctx.beginPath();ctx.moveTo(bp[0]-1.5,bp[1]-3);ctx.lineTo(bp[0]+1.5,bp[1]-3);ctx.lineTo(bp[0]+2.5,bp[1]+2);ctx.lineTo(bp[0]-2.5,bp[1]+2);ctx.closePath();ctx.fill();
  trim(bx-1.6,ex+1.6,ey+.7,z1-2,false,3);trim(by-1.6,ey+.7,ex+1.6,z1-2,true,3);
  poly([[bx-2,ey+2,z1+1],[ex+2,ey+2,z1+1],[0,14,peak]],'#8d5e43',true,.85);
  poly([[ex+2,by-2,z1+1],[ex+2,ey+2,z1+1],[0,14,peak]],'#694a38',true,.85);
  line([bx-2,ey+2,z1+1],[0,14,peak],'#ad8769',.65);
  line([0,14,peak],[0,14,peak+10],'#79817c',2.5);
  line([0,14,peak],[0,14,peak+10],'#f3f0df',1.6);
  const cross=p([0,14,peak+7]);ctx.strokeStyle='#f3f0df';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(cross[0]-3,cross[1]);ctx.lineTo(cross[0]+3,cross[1]);ctx.stroke();
  if(showProps){
    for(const x of [-61,-50,-36,36,50,61])shrub(x,26,3.8);
    shrub(-16,34,4.4);shrub(16,34,4.4);
    // A modest campus identification sign, without the old Faculty/quiz-board clutter.
    line([-48,42,0],[-48,42,8],'#555d52',1);line([-27,42,0],[-27,42,8],'#555d52',1);
    wall(-51,-24,42,7,14,false,'#243b50');
    ctx.save();const label=p([-37.5,42.3,9.3]);ctx.translate(...label);ctx.transform(.8660254,.5,0,1,0,0);ctx.fillStyle='#f7f2e2';ctx.textAlign='center';ctx.font='bold 2.9px sans-serif';ctx.fillText("FOUNDER'S HALL",0,0);ctx.restore();
    if(level>=2){wall(-1.8,1.8,30.2,15,28,false,'#233e65');line([-1.6,30.4,16],[1.6,30.4,16],'#d0b877',1);}
  }
  ctx.restore();
}
