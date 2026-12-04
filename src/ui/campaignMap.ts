/** Decorative route art. Unlocks and progress remain in shared game logic. */
export const CAMPAIGN_POINTS = [[120,600],[350,625],[565,580],[820,610],[940,430],[735,300],[500,375],[285,305],[420,120],[800,120]] as const;
export function drawCampaignMap(canvas: HTMLCanvasElement, stars: readonly number[]): void {
  canvas.width=1080;canvas.height=780;const c=canvas.getContext('2d')!;
  const g=c.createLinearGradient(0,0,0,780);g.addColorStop(0,'#a7c977');g.addColorStop(1,'#6fa447');c.fillStyle=g;c.fillRect(0,0,1080,780);
  for(let i=0;i<18;i++){c.fillStyle=i%2?'#92ba5e':'#9fc46d';c.beginPath();c.ellipse(i*367%1080,i*193%780,170,58,-.28,0,Math.PI*2);c.fill();}
  for(const [width,color] of [[39,'#a99f62'],[33,'#b9d5ae'],[26,'#4a9ec0'],[13,'#60b4d0']] as const){c.beginPath();c.moveTo(655,-30);c.bezierCurveTo(535,120,1110,230,1030,410);c.bezierCurveTo(1010,510,1040,560,1025,750);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();}
  c.fillStyle='#55aec9';c.beginPath();c.ellipse(1025,745,58,39,.2,0,Math.PI*2);c.fill();
  for(let i=0;i<285;i++){const x=(i*173+31)%1080,y=(i*113+13)%780;if(CAMPAIGN_POINTS.some(p=>Math.hypot(x-p[0],y-p[1])<85)||x>850&&y>380)continue;const k=7+i%6;c.fillStyle='#6d6743';c.fillRect(x-1,y,3,9);c.fillStyle=i%3?'#4d8245':'#65994b';c.strokeStyle='#365740';c.lineWidth=1.3;c.beginPath();if(i%3)c.arc(x,y-4,k,0,Math.PI*2);else{c.moveTo(x,y-k*1.7);c.lineTo(x+k,y+3);c.lineTo(x-k,y+3);c.closePath();}c.fill();c.stroke();}
  for(let i=0;i<9;i++){const a=CAMPAIGN_POINTS[i],b=CAMPAIGN_POINTS[i+1];c.beginPath();c.moveTo(a[0],a[1]);c.bezierCurveTo((a[0]+b[0])/2,a[1],(a[0]+b[0])/2,b[1],b[0],b[1]);c.strokeStyle='#526f47';c.lineWidth=9;c.setLineDash([]);c.stroke();c.strokeStyle=stars[i]>0?'#ffe786':'#e5e7cd';c.lineWidth=5;c.setLineDash([1,15]);c.stroke();c.setLineDash([]);}
}
