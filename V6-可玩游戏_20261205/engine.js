(function (root) {
'use strict';
const EPS=1e-7, VERSION='V6-play-1.0', clone=o=>JSON.parse(JSON.stringify(o)), clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const PLACES={desk:'我的工位',corridor:'电话走廊',bathroom:'卫生间',balcony:'阳台',garden:'花园',files:'资料室',printer:'打印间',shop:'休息区',colleague:'同事区',east:'东翼走廊',finance:'财务部',meeting_room:'大会议室',tech:'技术研发部',design:'设计市场部'};
const ZONE_NAMES={...PLACES,hub:'办公区过道',north:'北走廊',boss:'总监室'};
const placeLabel=node=>ZONE_NAMES[node]||'办公区过道';
const EXTRA_RATES={printer:1.8,finance:2.0,meeting_room:2.2,tech:2.3,design:2.1};
const WORLD_W=1800,WORLD_H=1400;
// Navigation: floor plan in canvas coordinates (1800x1400), traced from office-scene-ready.png (Main Wing + East Wing).
// All routes are computed at load/run time by a dynamic-programming distance field (Dijkstra relaxation) on a 10px grid.
const NODES={desk:[314,861],hub:[695,700],corridor:[695,700],north:[670,520],files:[765,378],printer:[735,440],bathroom:[930,686],balcony:[925,842],garden:[775,1245],shop:[458,1232],colleague:[450,698],boss:[215,318],east:[1100,740],finance:[1375,360],meeting_room:[1610,445],tech:[1275,735],design:[1400,1185]};
const STATIONS=[
 {id:'shelf_a',room:'files',pos:[762,374],marker:[768,268],label:'A区档案柜',icon:'📁',forKinds:['fetch']},
 {id:'shelf_b',room:'files',pos:[852,374],marker:[852,268],label:'B区档案柜',icon:'📂',forKinds:['fetch']},
 {id:'shelf_c',room:'files',pos:[934,374],marker:[932,268],label:'C区档案柜',icon:'🗂',forKinds:['fetch']},
 {id:'copier',room:'printer',pos:[738,442],marker:[868,425],label:'打印复印机',icon:'🖨',forKinds:['fetch','difference','puzzle']},
 {id:'finance_desk',room:'finance',pos:[1375,360],marker:[1278,325],label:'财务核账台',icon:'🧮',forKinds:['math']},
 {id:'meeting_board',room:'meeting_room',pos:[1610,445],marker:[1630,222],label:'会议室白板',icon:'📊',forKinds:['math','difference']},
 {id:'tech_server',room:'tech',pos:[1545,725],marker:[1685,625],label:'技术部服务器',icon:'💻',forKinds:['puzzle','math']},
 {id:'design_light',room:'design',pos:[1395,1185],marker:[1510,1225],label:'设计灯箱台',icon:'🎨',forKinds:['difference','puzzle']}
];
const NAV_FLOOR=[
 [385,140,690,545],   // upper hall
 [20,495,725,1000],   // open office + aisles
 [690,368,725,500],   // files room door
 [720,355,985,400],   // files room aisle (between shelves and printer bench)
 [720,400,750,495],   // printer corner
 [720,685,765,748],   // bathroom door
 [758,646,975,749],   // bathroom washbasin + squat stall
 [725,752,830,815],   // balcony door
 [795,770,985,868],   // balcony floor
 [495,962,615,1345],  // south corridor
 [470,1170,505,1300], // lounge entrance
 [30,1160,480,1320],  // lounge floor
 [605,1185,690,1265], // garden gate
 [640,1195,990,1325], // garden lawn
 [160,462,220,500],   // director office door
 [45,415,370,470],    // director office front (rug)
 [310,330,368,470],   // director office side lane
 [205,298,368,345],   // behind the director's desk to his chair
 // East Wing expansion (x = 972..1775)
 [972,348,1055,404],  // doorway 1: files room <-> east corridor
 [976,1220,1055,1290],// doorway 2: garden <-> east corridor
 [1040,125,1185,1365],// east wing main corridor
 [1170,476,1525,536], // upper east cross-hallway (finance / meeting / tech)
 [1342,430,1410,495], // doorway 3: finance dept entrance
 [1190,175,1470,446], // finance dept floor
 [1490,425,1560,505], // conference room doorway
 [1495,225,1775,490], // conference room floor
 [1165,650,1220,775], // tech R&D dept doorway
 [1200,565,1775,960], // tech R&D dept floor
 [1165,1110,1220,1225],// design studio doorway
 [1200,1020,1775,1348]// design studio floor
];
const NAV_BLOCK=[
 [375,298,442,378],[628,345,692,446],          // potted plants in upper hall
 [20,515,95,645],                              // left cabinet
 [198,545,370,684],[433,540,647,676],          // top desks
 [20,638,214,800],[20,815,177,968],            // left desks
 [203,834,427,968],                            // xiaomo's desk, binders, and plant
 [274,774,354,818],                            // xiaomo's blue chair backrest (enter seat from left side)
 [473,718,667,964],                            // right desk cluster
 [874,520,892,706],                            // bathroom internal partition wall
 [815,812,872,862],                            // balcony plant pot
 [20,1020,147,1200],[138,1080,307,1194],       // vending machine, coffee counter
 [298,1085,487,1163],[158,1186,437,1318],      // sofa, table and chairs
 [423,1058,492,1180],                          // lounge plant
 [848,1140,952,1206],[640,1268,722,1330],      // garden rock, flower bed
 // East Wing obstacles
 [1195,178,1345,435],[1345,178,1468,285],[1415,340,1468,442], // finance desks, cabinet, safe, plant
 [1545,285,1715,435],[1495,225,1550,295],[1720,225,1775,295],[1720,430,1775,500], // conference table & plants
 [1200,575,1265,675],[1545,575,1612,675],[1615,565,1775,705],[1200,885,1265,960], // tech plants & server racks
 [1315,655,1495,775],[1315,795,1495,940],[1612,765,1775,940], // tech coding desks
 [1200,1020,1265,1115],[1715,1020,1775,1115],  // design top plants
 [1445,1045,1575,1138],[1448,1172,1572,1318],  // design lightbox tables
 [1200,1155,1350,1348],[1635,1155,1775,1348]   // design side desks & bottom plants
];
const NAV_CARVE=[[242,818,340,876]];           // side slip-in pocket to xiaomo's chair seat (from left of chair)
const inRect=(x,y,r)=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3];
const onFloor=(x,y)=>NAV_CARVE.some(r=>inRect(x,y,r))||(NAV_FLOOR.some(r=>inRect(x,y,r))&&!NAV_BLOCK.some(r=>inRect(x,y,r)));
const CELL=10,COLS=180,ROWS=140,NAV_GRID=new Uint8Array(COLS*ROWS),AGENT_R=13;
const cellOf=p=>clamp(Math.floor(p[1]/CELL),0,ROWS-1)*COLS+clamp(Math.floor(p[0]/CELL),0,COLS-1);
const cellCenter=k=>[(k%COLS)*CELL+CELL/2,Math.floor(k/COLS)*CELL+CELL/2];
// Flood fill from the hub so isolated pockets (gaps between furniture) are never used as destinations.
function flood(open,seed){const seen=new Uint8Array(COLS*ROWS),q=[seed];if(!open[seed])return seen;seen[seed]=1;while(q.length){const k=q.pop(),x=k%COLS,y=Math.floor(k/COLS);for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=COLS||ny>=ROWS)continue;const n=ny*COLS+nx;if(open[n]&&!seen[n]){seen[n]=1;q.push(n);}}}return seen;}
const RING=Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)]);
const roomyFloor=(x,y,r)=>onFloor(x,y)&&RING.every(([c,s])=>onFloor(x+c*r,y+s*r));
for(let k=0;k<COLS*ROWS;k++)NAV_GRID[k]=roomyFloor((k%COLS)*CELL+CELL/2,Math.floor(k/COLS)*CELL+CELL/2,AGENT_R)?1:0;
{const main=flood(NAV_GRID,cellOf([NODES.hub[0],NODES.hub[1]]));for(let k=0;k<NAV_GRID.length;k++)NAV_GRID[k]=main[k];}
// Standable area = morphological opening of the floor (connected nav cells dilated by the body radius):
// slivers narrower than the character, and pockets cut off by furniture, are removed.
const SC=5,SCOLS=360,SROWS=280,STAND=new Uint8Array(SCOLS*SROWS),STAND_R=AGENT_R+6;
for(let k=0;k<NAV_GRID.length;k++)if(NAV_GRID[k]){const[cx,cy]=cellCenter(k);for(let y=Math.max(0,Math.floor((cy-STAND_R)/SC));y<=Math.min(SROWS-1,Math.floor((cy+STAND_R)/SC));y++)for(let x=Math.max(0,Math.floor((cx-STAND_R)/SC));x<=Math.min(SCOLS-1,Math.floor((cx+STAND_R)/SC));x++)if(Math.hypot(x*SC+SC/2-cx,y*SC+SC/2-cy)<=STAND_R)STAND[y*SCOLS+x]=1;}
const isWalkable=(x,y)=>x>=0&&y>=0&&x<WORLD_W&&y<WORLD_H&&STAND[Math.floor(y/SC)*SCOLS+Math.floor(x/SC)]===1&&onFloor(x,y);
const roomy=(x,y,r=AGENT_R)=>isWalkable(x,y)&&RING.every(([c,s])=>isWalkable(x+c*r,y+s*r));
// Extra step cost near walls/furniture so routes run down the middle of aisles instead of scraping edges.
const NAV_COST=new Float32Array(COLS*ROWS);for(let k=0;k<COLS*ROWS;k++){const x=(k%COLS)*CELL+CELL/2,y=Math.floor(k/COLS)*CELL+CELL/2;NAV_COST[k]=roomy(x,y,32)?1:roomy(x,y,22)?1.6:2.4;}
function nearestCell(p,needLine=false){let best=-1,bd=Infinity;const cx=clamp(Math.floor(p[0]/CELL),0,COLS-1),cy=clamp(Math.floor(p[1]/CELL),0,ROWS-1);
 for(let r=0;r<Math.max(COLS,ROWS);r++){if(best>=0&&(r-1)*CELL>Math.sqrt(bd))break;for(let y=cy-r;y<=cy+r;y++)for(let x=cx-r;x<=cx+r;x++){if(Math.max(Math.abs(x-cx),Math.abs(y-cy))!==r||x<0||y<0||x>=COLS||y>=ROWS)continue;const k=y*COLS+x;if(!NAV_GRID[k])continue;const c=cellCenter(k),d=(c[0]-p[0])**2+(c[1]-p[1])**2;if(d>=bd)continue;if(needLine&&!segmentOnFloor(p,c))continue;bd=d;best=k;}}
 return best<0&&needLine?nearestCell(p,false):best;}
function segmentOnFloor(a,b){const d=Math.hypot(b[0]-a[0],b[1]-a[1]),s=Math.max(1,Math.ceil(d/3));for(let i=0;i<=s;i++){const t=i/s;if(!isWalkable(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false;}return true;}
function clampToWalkable(x,y){if(isWalkable(x,y))return[x,y];const k=nearestCell([x,y]);return k<0?[...NODES.desk]:cellCenter(k);}
const DIRS=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,Math.SQRT2],[1,-1,Math.SQRT2],[-1,1,Math.SQRT2],[-1,-1,Math.SQRT2]];
const fieldCache=new Map();
// DP distance field: dist[v] = min over neighbours u of dist[u] + w(u,v), solved by Dijkstra relaxation from the goal.
function distanceField(goal){if(fieldCache.has(goal))return fieldCache.get(goal);const dist=new Float64Array(COLS*ROWS).fill(Infinity),heap=[[0,goal]];dist[goal]=0;
 const push=n=>{heap.push(n);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p;}},
  pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m;}}return top;};
 while(heap.length){const[d,u]=pop();if(d>dist[u])continue;const ux=u%COLS,uy=Math.floor(u/COLS);for(const[dx,dy,w]of DIRS){const vx=ux+dx,vy=uy+dy;if(vx<0||vy<0||vx>=COLS||vy>=ROWS)continue;const v=vy*COLS+vx;if(!NAV_GRID[v])continue;if(dx&&dy&&(!NAV_GRID[uy*COLS+vx]||!NAV_GRID[vy*COLS+ux]))continue;const nd=d+w*(NAV_COST[u]+NAV_COST[v])/2;if(nd<dist[v]){dist[v]=nd;push([nd,v]);}}}
 if(fieldCache.size>48)fieldCache.delete(fieldCache.keys().next().value);fieldCache.set(goal,dist);return dist;}
function pathLength(pts){let total=0;for(let i=1;i<pts.length;i++)total+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return total;}
function lineWalkable(a,b,r=AGENT_R-2){const dist=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.max(1,Math.ceil(dist/4));for(let i=0;i<=steps;i++){const t=i/steps;if(!roomy(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,r))return false;}return true;}
function findPath(from,to){const start=clampToWalkable(from[0],from[1]),goal=clampToWalkable(to[0],to[1]);if(lineWalkable(start,goal))return[start,goal];
 const gk=nearestCell(goal,true),sk=nearestCell(start,true);if(gk<0||sk<0)return[start,goal];const dist=distanceField(gk);if(!Number.isFinite(dist[sk]))return[start,goal];
 const raw=[start,cellCenter(sk)];let k=sk,guard=0;while(k!==gk&&guard++<COLS*ROWS){const kx=k%COLS,ky=Math.floor(k/COLS);let best=k,bd=dist[k];for(const[dx,dy,w]of DIRS){const nx=kx+dx,ny=ky+dy;if(nx<0||ny<0||nx>=COLS||ny>=ROWS)continue;const n=ny*COLS+nx;if(!NAV_GRID[n])continue;if(dx&&dy&&(!NAV_GRID[ky*COLS+nx]||!NAV_GRID[ny*COLS+kx]))continue;if(dist[n]+w*NAV_COST[n]*1e-6<bd){bd=dist[n];best=n;}}if(best===k)break;k=best;raw.push(cellCenter(k));}raw.push(goal);
 const out=[raw[0]];let i=0;while(i<raw.length-1){let j=raw.length-1;while(j>i+1&&!lineWalkable(raw[i],raw[j],20))j--;out.push(raw[j]);i=j;}return out;}
function chainPath(points){const out=[];for(let i=1;i<points.length;i++){const seg=findPath(points[i-1],points[i]);out.push(...(out.length?seg.slice(1):seg));}return out;}
function zoneAt(x,y){if(x>=1000){if(x>=1480&&y<=500)return'meeting_room';if(x>=1185&&y<=465)return'finance';if(x>=1190&&y>=550&&y<=970)return'tech';if(x>=1190&&y>=995)return'design';return'east';}if((x>=270&&x<=350&&y>=824&&y<=875)||Math.hypot(x-NODES.desk[0],y-NODES.desk[1])<42)return'desk';if(x>=720&&y>=402&&y<=500&&x<=765)return'printer';if(x>=720&&y>=340&&y<=500)return'files';if(x>=725&&y>=640&&y<=750)return'bathroom';if(x>=760&&y>750&&y<=875)return'balcony';if(x>=610&&y>=1170)return'garden';if(x<=505&&y>=1010)return'shop';if(Math.hypot(x-NODES.colleague[0],y-NODES.colleague[1])<45)return'colleague';if(x>=655&&x<=735&&y>=555&&y<=990)return'corridor';if(y<=545)return'north';return'hub';}
// Logical graph keeps the rule durations (seconds); its geometry is the computed shortest floor path.
const EDGE_DEFS=[['desk','hub',7],['hub','corridor',0],['hub','north',2],['north','files',1],['north','printer',1],['hub','bathroom',5],['hub','balcony',9],['hub','garden',13],['desk','shop',8],['desk','colleague',5],['north','boss',4],['files','east',5],['garden','east',7],['east','finance',4],['east','meeting_room',6],['east','tech',4],['east','design',5],['finance','meeting_room',4]];
const EDGES=EDGE_DEFS.map(([a,b,d])=>[a,b,d,a===b||NODES[a].join()===NODES[b].join()?[[...NODES[a]],[...NODES[b]]]:findPath(NODES[a],NODES[b])]);
const BOSS_CHECK=[385,745];
const BOSS_ROUTES={direct:chainPath([NODES.boss,BOSS_CHECK]),corridor:chainPath([NODES.boss,[695,560],[695,820],BOSS_CHECK]),balcony:chainPath([NODES.boss,[695,560],[790,780],[695,760],BOSS_CHECK])};
const WALLS=[[[740,510],[1000,510]],[[740,510],[740,650]],[[740,770],[1000,770]],[[740,890],[740,1000]],[[700,135],[700,360]],[[700,480],[700,510]]];
const VISION_WALLS=[
 ...WALLS,
 [[372,135],[372,485]],[[20,485],[155,485]],[[225,485],[372,485]],     // director office walls (doorway 155..225 open)
 [[740,650],[740,685]],[[740,748],[740,770]],[[883,510],[883,725]],    // bathroom jambs + internal stall partition
 [[20,1010],[490,1010]],[[490,1010],[490,1170]],[[490,1300],[490,1360]], // break room walls
 [[612,1010],[990,1010]],[[612,1010],[612,1185]],[[612,1265],[612,1360]], // garden walls
 // East Wing partition walls (doorways open at files 348..404, garden 1220..1290, finance 1342..1410, meeting 1490..1560, tech 650..775, design 1110..1225)
 [[1000,135],[1000,348]],[[1000,404],[1000,1220]],[[1000,1290],[1000,1370]],
 [[1190,165],[1190,468]],[[1190,468],[1342,468]],[[1410,468],[1485,468]],[[1485,165],[1485,468]],
 [[1190,548],[1775,548]],[[1190,548],[1190,650]],[[1190,775],[1190,975]],
 [[1190,975],[1775,975]],[[1190,975],[1190,1110]],[[1190,1225],[1190,1355]]
];
// Solid office furniture and fixtures that cast stealth shadows and shield 小摸 from the Director's sight.
const COVER_RECTS=[
 [382,306,434,370],[636,352,684,438],            // tall potted plants
 [26,522,88,638],                                // filing cabinet
 [204,552,364,668],[440,548,640,668],            // upper desks
 [26,645,206,784],[26,822,170,962],              // left desks
 [210,842,422,956],[480,718,660,956],            // xiaomo desk, right desk cluster
 [756,415,965,495],                              // files room copier counter
 [820,816,868,858],                              // balcony planter
 [26,1025,140,1190],[145,1088,300,1184],[305,1092,478,1158], // vending, coffee bar, sofa
 [854,1145,946,1200],                            // garden boulder
 // East Wing cover obstacles
 [1202,250,1338,428],[1355,195,1460,280],        // finance desks & safe
 [1552,295,1708,425],                            // conference table
 [1622,572,1768,698],[1322,665,1488,765],[1322,805,1488,928],[1620,775,1768,928], // server racks & tech desks
 [1452,1052,1568,1132],[1455,1180,1565,1310]     // design lightbox tables
];
const VISION_SEGS=[
 ...VISION_WALLS.map(([p,q])=>({ax:p[0],ay:p[1],bx:q[0],by:q[1],rect:null})),
 ...COVER_RECTS.flatMap(r=>[
  {ax:r[0],ay:r[1],bx:r[2],by:r[1],rect:r},
  {ax:r[2],ay:r[1],bx:r[2],by:r[3],rect:r},
  {ax:r[2],ay:r[3],bx:r[0],by:r[3],rect:r},
  {ax:r[0],ay:r[3],bx:r[0],by:r[1],rect:r}
 ])
];
function segHit(ax,ay,bx,by,cx,cy,dx,dy){const rx=bx-ax,ry=by-ay,sx=dx-cx,sy=dy-cy,den=rx*sy-ry*sx;if(Math.abs(den)<1e-9)return null;const qx=cx-ax,qy=cy-ay,t=(qx*sy-qy*sx)/den,u=(qx*ry-qy*rx)/den;return t>1e-5&&t<1-1e-5&&u>=-1e-5&&u<=1+1e-5?t:null;}
function firstBlocker(a,b){const minX=Math.min(a[0],b[0]),maxX=Math.max(a[0],b[0]),minY=Math.min(a[1],b[1]),maxY=Math.max(a[1],b[1]);let bestT=Infinity,bestSeg=null;for(const s of VISION_SEGS){if(Math.max(s.ax,s.bx)<minX||Math.min(s.ax,s.bx)>maxX||Math.max(s.ay,s.by)<minY||Math.min(s.ay,s.by)>maxY)continue;const t=segHit(a[0],a[1],b[0],b[1],s.ax,s.ay,s.bx,s.by);if(t!==null&&t<bestT){bestT=t;bestSeg=s;}}return bestSeg?{t:bestT,hit:[a[0]+(b[0]-a[0])*bestT,a[1]+(b[1]-a[1])*bestT],rect:bestSeg.rect}:null;}
function occluded(a,b){return!!firstBlocker(a,b);}
function angDiff(a,b){let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;}
function visionPolygon(origin,angle,range=285,halfAngle=Math.PI/4.3,steps=44){const[ox,oy]=origin,angles=[];
 for(let i=0;i<=steps;i++)angles.push(angle-halfAngle+2*halfAngle*i/steps);
 for(const s of VISION_SEGS){if(Math.min(Math.hypot(s.ax-ox,s.ay-oy),Math.hypot(s.bx-ox,s.by-oy))>range+8)continue;for(const[px,py]of[[s.ax,s.ay],[s.bx,s.by]]){if(Math.hypot(px-ox,py-oy)>range+6)continue;const d=angDiff(Math.atan2(py-oy,px-ox),angle);if(Math.abs(d)<halfAngle){angles.push(angle+Math.max(-halfAngle,d-.0015),angle+d,angle+Math.min(halfAngle,d+.0015));}}}
 angles.sort((a,b)=>angDiff(a,angle)-angDiff(b,angle));
 const pts=[origin];for(const a of angles){const ex=ox+Math.cos(a)*range,ey=oy+Math.sin(a)*range,minX=Math.min(ox,ex),maxX=Math.max(ox,ex),minY=Math.min(oy,ey),maxY=Math.max(oy,ey);let bestT=1;for(const s of VISION_SEGS){if(Math.max(s.ax,s.bx)<minX||Math.min(s.ax,s.bx)>maxX||Math.max(s.ay,s.by)<minY||Math.min(s.ay,s.by)>maxY)continue;const t=segHit(ox,oy,ex,ey,s.ax,s.ay,s.bx,s.by);if(t!==null&&t<bestT)bestT=t;}pts.push([ox+(ex-ox)*bestT,oy+(ey-oy)*bestT]);}
 return pts;
}
const ITEMS={coffee:['咖啡','coffee','下一单限时 +15秒'],warning_card:['预警卡','warning_card','下一次未锁定巡视提前5秒提醒'],shoes:['加速跑鞋','speed_shoe','下次返岗行走耗时 ×0.75'],mask:['装忙面具','busy_mask','自动豁免一次工位摸鱼抓包'],headset:['望风耳机','lookout_headphones','自动豁免一次空座检查'],tea:['回血奶茶','milk_tea','使用恢复1心；每周最多获得2杯'],leverage:['总监把柄','director_leverage','发现秘密后可买，自动豁免一次任意抓包']};
const SKILLS=[
 ['shoes','跑鞋','common','skill_shoes','返岗行走耗时减少15%'],['shortcut','捷径地图','rare','skill_shortcut','花园与卫生间返程基础耗时减少2秒'],['dash','冲刺','epic','skill_dash','每天一次瞬间返工位，仍需0.5秒坐下'],['cat','猫友','common','skill_cat_friend','花园摸鱼收入增加20%'],['desk','摸鱼大师','common','skill_slack_master','工位活动基础心情提升至每秒2点'],['stealth','静音耳机','rare','skill_silent_headphones','离岗正式听训的怀疑增量减少10'],['combo','喂猫连击','rare','skill_feed_combo','花园互动质量上限提升至1.7'],['mask','装忙大师','rare','skill_busy_master','本周一次工位抓包豁免'],['lookout','望风同事','common','skill_lookout','每天一次，下一次巡视提前5秒提醒'],['trust','领导信任','common','skill_trust','准时交付怀疑减12'],['leverage','总监把柄','epic','skill_leverage','本周一次通用抓包豁免'],['overtime','加班达人','common','skill_overtime','补交首次打开自动完成剩余步骤20%，至少1步'],['math','计算熟练','common','skill_calculation','计算题限时增加10%，延长合计最多20秒'],['puzzle','拼图高手','rare','skill_puzzle','每份拼图额外一次位置提示'],['errand','公务通行证','common','skill_official_pass','取物任务限时增加10秒'],['income','摸鱼加成','common','skill_income','所有摸鱼收入增加10%'],['discount','员工折扣','common','skill_discount','心情商店八折，价格向上取整'],['tea','奶茶库存','rare','skill_tea_stock','后续每日赠一杯，受每周2杯与背包上限约束'],['capacity','心情上限','rare','skill_mood_capacity','心情容量提升至600']
];
const ENDINGS={eliminated:['试用期淘汰','ending_eliminated'],godfather:['摸鱼教父','ending_godfather'],excellent:['优秀员工被提拔','ending_promoted'],overtime_horse:['加班牛马','ending_overtime'],backbone:['转正摸鱼骨干','ending_slack_core'],confirmed:['普通转正','ending_confirmed']};
const TITLES={puzzle:'整理办公室拼图',math:'核对20道账目',difference:'检查资料差异',fetch:'取回指定资料'};
const EXCUSES={
 files:[{id:'files_find',text:'总监，我在找上季度的归档底单！',chance:.58,tag:'贴合场地',synergy:['fetch']},{id:'files_sort',text:'看架子有点乱，顺手帮部门理下目录',chance:.38,tag:'装勤快',synergy:[]}],
 printer:[{id:'print_jam',text:'打印机刚才卡纸了，我刚帮忙修好！',chance:.60,tag:'贴合场地',synergy:['fetch','difference']},{id:'print_doc',text:'来复印刚才要核对的高清纸质稿',chance:.45,tag:'顺理成章',synergy:['difference','puzzle']}],
 finance:[{id:'fin_check',text:'找财务林姐核对这批报销明细！',chance:.62,tag:'跨部门协同',synergy:['math']},{id:'fin_invoice',text:'顺路来财务部交一下差旅单据',chance:.40,tag:'合理公务',synergy:[]}],
 meeting_room:[{id:'meet_prep',text:'提前来调试大会议室的投影仪和白板！',chance:.56,tag:'贴合场地',synergy:['math','difference']},{id:'meet_note',text:'刚落了本会议纪要回来拿一下',chance:.38,tag:'碰运气',synergy:[]}],
 tech:[{id:'tech_bug',text:'电脑突然断网，找研发阿强排查一下！',chance:.62,tag:'贴合场地',synergy:['puzzle','math']},{id:'tech_req',text:'来技术部确认下数据导出格式',chance:.45,tag:'装专业',synergy:['math','puzzle']}],
 design:[{id:'des_proof',text:'跟设计苏苏灯箱校对一下宣传稿！',chance:.60,tag:'贴合场地',synergy:['difference','puzzle']},{id:'des_color',text:'来借一下色卡核对汇报PPT配色',chance:.40,tag:'装用心',synergy:[]}],
 bathroom:[{id:'bath_stomach',text:'总监，中午外卖吃坏肚子实在憋不住…',chance:.55,tag:'生理刚需',synergy:[]},{id:'bath_wash',text:'连盯屏幕太久，洗把冷水脸提神接着干！',chance:.42,tag:'拼搏人设',synergy:[]}],
 balcony:[{id:'bal_call',text:'室内没信号，出来接个客户紧急电话！',chance:.52,tag:'甩锅客户',synergy:[]},{id:'bal_air',text:'刚连做太多表有点缺氧，透10秒气',chance:.32,tag:'卖惨',synergy:[]}],
 garden:[{id:'gar_client',text:'客户说楼里太吵，我找安静地方对齐需求！',chance:.48,tag:'甩锅客户',synergy:[]},{id:'gar_cat',text:'看年糕在啃公司快递箱，我赶紧来拦！',chance:.36,tag:'甩锅猫咪',synergy:[]}],
 shop:[{id:'shop_coffee',text:'冲杯黑咖啡提神，准备冲刺今天进度！',chance:.52,tag:'卷王话术',synergy:[]},{id:'shop_tea',text:'顺手帮部门同事拎一下茶水',chance:.34,tag:'好人设',synergy:[]}],
 desk:[{id:'desk_ref',text:'总监我在查行业竞品案例，真不是摸鱼！',chance:.42,tag:'强行工作',synergy:[]},{id:'desk_lag',text:'电脑突然卡死，我拿手机查下报错码！',chance:.34,tag:'甩锅电脑',synergy:[]}],
 _default:[{id:'cor_sync',text:'刚找隔壁部门对完需求，正快步回工位！',chance:.54,tag:'贴合场地',synergy:['fetch','math','difference','puzzle']},{id:'cor_water',text:'刚去接了杯水活动下，马上坐回电脑前',chance:.38,tag:'常规借口',synergy:[]}]
};
function excusesFor(node,kind,taskKind){const base=EXCUSES[kind==='desk'?'desk':node]||EXCUSES._default;return base.map(e=>({...e,chance:Math.min(.82,+(e.chance+(taskKind&&e.synergy.includes(taskKind)?.16:0)).toFixed(2))}));}
function hash(seed,key){let h=seed>>>0;for(const c of key){h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;}return h||1;}
function next(seed){let x=seed>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0;}
function shortest(a,b){const ds={[a]:0},prev={},todo=new Set(Object.keys(NODES));while(todo.size){const u=[...todo].sort((x,y)=>(ds[x]??Infinity)-(ds[y]??Infinity))[0];todo.delete(u);if(u===b)break;for(const e of EDGES){const v=e[0]===u?e[1]:e[1]===u?e[0]:null;if(v&&todo.has(v)&&(ds[u]+e[2]<(ds[v]??Infinity))){ds[v]=ds[u]+e[2];prev[v]={from:u,edge:e};}}}const parts=[];let n=b;while(n!==a){if(!prev[n])throw Error('No route '+a+' '+b);const p=prev[n],e=p.edge;parts.unshift({a:p.from,b:n,d:e[2],p:0,points:e[0]===p.from?e[3]:[...e[3]].reverse()});n=p.from;}return{duration:ds[b],parts};}
function along(points,f){const lengths=[0];for(let i=1;i<points.length;i++)lengths[i]=lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);const d=clamp(f,0,1)*lengths.at(-1);let i=1;while(i<points.length-1&&lengths[i]<d)i++;const q=lengths[i]-lengths[i-1],k=q?(d-lengths[i-1])/q:0,dx=points[i][0]-points[i-1][0],dy=points[i][1]-points[i-1][1];return{position:[points[i-1][0]+dx*k,points[i-1][1]+dy*k],direction:Math.abs(dx)>Math.abs(dy)?dx>0?'e':'w':dy>0?'s':'n'};}
function alongHeading(points,f){const lengths=[0];for(let i=1;i<points.length;i++)lengths[i]=lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);const d=clamp(f,0,1)*lengths.at(-1);let i=1;while(i<points.length-1&&lengths[i]<d)i++;const q=lengths[i]-lengths[i-1],k=q?(d-lengths[i-1])/q:0,dx=points[i][0]-points[i-1][0],dy=points[i][1]-points[i-1][1];return{position:[points[i-1][0]+dx*k,points[i-1][1]+dy*k],direction:Math.abs(dx)>Math.abs(dy)?dx>0?'e':'w':dy>0?'s':'n',angle:Math.atan2(dy,dx)};}
function makeVisits(cfg,day,seed,weekend=false){const rand=()=>{seed=next(seed);return seed/4294967296;},d=weekend?null:cfg.days[day-1],tasks=weekend?cfg.weekend.shifts[day-6].tasks:d.tasks,gap=d?.visit_gap??45;let times=tasks.map((t,i)=>({id:'task-'+i,at:t.at,task:i,route:'direct'})),requested=0;
 if(weekend)times.push({id:'extra-0',at:cfg.weekend.shifts[day-6].check_at,task:null,route:'direct'});
 else{requested=d.extra_visits[0]+Math.floor(rand()*(d.extra_visits[1]-d.extra_visits[0]+1));const candidates=d.fixed_extra?[...d.fixed_extra]:Array.from({length:511},(_,i)=>35+i*.5);for(let i=candidates.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]];}for(const t of candidates){if(times.filter(v=>v.task===null).length>=requested)break;if(times.every(v=>Math.abs(t-v.at)>=gap-EPS)){const r=rand();times.push({id:'extra-'+times.length,at:t,task:null,route:r<.55?'direct':r<.8?'corridor':'balcony'});}}if(rand()<d.fake_probability){const choices=times.filter(v=>v.task===null);if(choices.length)choices[Math.floor(rand()*choices.length)].fake=true;}}
 for(const v of times){v.jitter=(d?(rand()*2-1)*d.warning_jitter:0)||0;v.locked=false;v.done=false;v.checked=false;v.visualAt=null;v.announced=false;}
 return{visits:times.sort((a,b)=>a.at-b.at),shortfall:Math.max(0,requested-times.filter(v=>v.task===null).length)};
}
class Engine{
 constructor(config,art,seed=Date.now()>>>0){this.c=config;this.art=art;this.s=this.initial(seed);}
 initial(seed){return{version:VERSION,configVersion:this.c.version,seed:seed>>>0,week:1,day:1,phase:'intro',paused:false,hearts:3,mood:0,moodCap:500,balance:0,inventory:[],skills:[],skillUses:{},rng:{env:hash(seed,'env'),tasks:hash(seed,'tasks'),skills:hash(seed,'skills'),rebut:hash(seed,'rebut'),weekend:hash(seed,'weekend')},teachingUsed:false,secret:false,comfortUsed:false,teaWeek:0,leverageWeek:0,coffee:false,warningExtra:0,shoeReady:false,stats:{onTime:0,fished:0,caught:0,timeouts:0,records:0,grossMood:0,overflow:0},history:[],archives:[],logs:[],notice:'周一，先在工位站稳脚跟。',shift:null,modal:null,taskOpen:false,taskId:null,weekendDay:6,friday:null,meta:0,selection:null};}
 random(stream='env'){const s=this.s;s.rng[stream]=next(s.rng[stream]);return s.rng[stream]/4294967296;}
 log(type,detail={}){const s=this.s;s.logs.push({type,week:s.week,day:s.day,t:s.shift?.t??0,hearts:s.hearts,mood:+s.mood.toFixed(3),suspicion:s.shift?.suspicion??0,node:s.shift?.node??'desk',...detail});if(s.logs.length>4000)s.logs.splice(0,500);}
 tell(text){this.s.notice=text;}
 has(id){return this.s.day<=5&&this.s.skills.includes(id);}
 playable(){return['work','overtime'].includes(this.s.phase)&&!this.s.modal&&!this.s.paused&&this.s.hearts>0;}
 shiftTasks(){return this.s.shift.tasks;}
 current(){return this.s.shift?.tasks.find(t=>t.id===this.s.taskId)||this.s.shift?.tasks.find(t=>t.status==='active')||null;}
 main(){return this.s.shift?.tasks.find(t=>t.status==='active'&&!t.side)||this.s.shift?.tasks.find(t=>t.status==='active')||null;}
 safe(){const w=this.s.shift;return!!w&&w.node==='desk'&&!w.freePos&&!w.travel.length&&w.sitting<=EPS&&w.recover<=EPS&&!w.activity;}
 atDesk(){const w=this.s.shift;return!!w&&w.node==='desk'&&!w.freePos&&!w.travel.length&&w.sitting<=EPS;}
 statsAdd(key,n=1){if(this.s.day<=5)this.s.stats[key]=(this.s.stats[key]??0)+n;}
 suspicion(n){const w=this.s.shift;w.suspicion=clamp(w.suspicion+n,0,100);w.peak=Math.max(w.peak,w.suspicion);}
 addMood(amount,source){const s=this.s,actual=Math.max(0,Math.min(amount,s.moodCap-s.mood));s.mood+=actual;if(s.day<=5){s.stats.grossMood+=amount;s.stats.overflow+=amount-actual;if(source==='fishing')s.stats.fished+=actual;}if(source!=='fishing')this.log('reward',{source,amount,actual});return actual;}
 start(){if(this.s.phase==='intro')this.startDay(1);}
 startDay(day){const s=this.s;for(const item of s.inventory)item.readyAt=Math.max(0,item.readyAt-(s.shift?.t??0));s.day=day;s.phase='work';s.paused=false;s.modal=null;s.taskOpen=false;s.taskId=null;s.coffee=false;s.warningExtra=0;s.shoeReady=false;const weekend=day>5,def=weekend?this.c.weekend.shifts[day-6]:this.c.days[day-1],visits=makeVisits(this.c,day,hash(s.seed,'visits'+s.week+'/'+day),weekend),previous=s.history.filter(r=>r.week===s.week&&r.type==='workday').at(-1);
 s.shift={t:0,duration:weekend?180:300,weekend,node:'desk',target:'desk',freePos:null,facing:'n',travel:[],sitting:0,recover:0,transition:null,activity:null,activityAge:0,quality:1,prompt:null,suspicion:0,peak:0,today:0,deducted:0,settled:false,prior:s.balance,tasks:def.tasks.map((t,i)=>this.makeTask(t,i,day)),visits:visits.visits,shortfall:visits.shortfall,onTime:0,caught:0,timeouts:0,records:0,insurance:0,stock:{},teaToday:0,usedSprint:false,lookoutUsed:false,event:null,eventKinds:[],eventCount:0,pressureCount:0,lastEvent:-100,nextEvent:40,eventAttempt:40,cut:0,cutUntil:0,cutUsed:false,catChecked:0,catUsed:false,nextSupervision:null,lastSupervision:-999,supervisionId:0,pool:0,fatigue:!weekend&&day>=4&&(previous?.records??0)>=2,clockedOut:false,chat:{messages:[],unread:0,awaiting:false,askedAt:null,nags:0,lastNagAt:null,lastCheckAt:0,taskId:null}};
 for(const v of s.shift.visits)if(v.at===0){v.done=true;v.checked=true;v.locked=true;v.depart=0;v.notice=0;v.warning=0;v.extra=0;}if(this.has('lookout'))s.warningExtra=5;if(this.has('tea')&&s.teaWeek<2&&s.inventory.length<6&&this.count('tea')<2){this.gainItem('tea');this.tell('奶茶库存：今天的赠品已放进背包。');}this.log('day_start',{shortfall:visits.shortfall});this.dispatch();}
 makeTask(def,i,day){const t={...def,id:'w'+this.s.week+'d'+day+'t'+i,status:'waiting',started:null,deadline:null,late:false,permit:def.kind==='fetch',hint:0,helped:false,side:false,printed:false,deptHelped:false};
 if(t.kind==='puzzle'){t.n=day===3?4:3;const count=t.n*t.n;t.tiles=Array.from({length:count},(_,k)=>k);for(let j=count-1;j>0;j--){const k=Math.floor(this.random('tasks')*(j+1));[t.tiles[j],t.tiles[k]]=[t.tiles[k],t.tiles[j]];}if(t.tiles.every((v,k)=>v===k))[t.tiles[0],t.tiles[1]]=[t.tiles[1],t.tiles[0]];t.locked=t.tiles.map((v,k)=>v===k);t.picture=({1:'puzzle_desk',3:'puzzle_archive',4:'puzzle_lounge',5:'puzzle_garden',6:'puzzle_desk'})[day]||'puzzle_desk';}
 if(t.kind==='math'){t.answers=0;t.input='';t.equations=Array.from({length:20},()=>{let op=this.random('tasks')<.5?'+':'-';if(day>=4&&day<=5&&this.random('tasks')<.3)op='×';let a=Math.floor(this.random('tasks')*(op==='×'?9:40))+1,b=Math.floor(this.random('tasks')*(op==='×'?9:35))+1;if(op==='-'&&a<b)[a,b]=[b,a];return{a,b,op,answer:op==='+'?a+b:op==='-'?a-b:a*b};});}
 if(t.kind==='difference'){const ix=day===2?0:day===3?1:day===4?2:day===5?3:4;t.level=clone(this.art.differences[ix]);t.found=[];t.lastMiss=-10;}
 if(t.kind==='fetch'){t.target=day===3?'binder_blue_one':day===4?'usb_blue':day===5?'paper_clipped':'folder_blue';t.room='files';t.picked=null;t.pickedAt=null;t.seenSecret=false;t.delivered=false;t.electronic=0;t.shelf=['shelf_a','shelf_b','shelf_c'][hash(this.s.seed,t.id)%3];t.searched=[];}
 return t;}
 dispatch(){const s=this.s,w=s.shift;if(!w||s.modal||s.hearts<=0||s.phase!=='work')return;const t=w.tasks.find(t=>!t.side&&t.status==='waiting'&&t.at<=w.t+EPS);if(!t)return;s.taskId=t.id;s.taskOpen=false;s.modal={type:'assignment',task:t.id};this.log('task_release',{id:t.id,kind:t.kind});}
 confirmTask(){const s=this.s,w=s.shift;if(s.modal?.type!=='assignment')return;const t=w.tasks.find(t=>t.id===s.modal.task),idx=w.tasks.indexOf(t),nextTask=w.tasks.slice(idx+1).find(q=>!q.side);let bonus=(s.coffee?15:0);const high=s.mood>=80;if(t.kind==='math')bonus+=t.limit*((high?.1:0)+(this.has('math')?.1:0));if(t.kind==='fetch'&&this.has('errand'))bonus+=10;const base=t.limit*(w.fatigue?.95:1);t.deadline=Math.min(t.at+base+Math.min(20,bonus),nextTask?.at??w.duration,w.duration);t.status='active';t.high=high;if(high&&t.kind==='difference')t.moodHint=t.level.changedSlots[0];t.hints=(high&&t.kind==='puzzle'?1:0)+(this.has('puzzle')&&t.kind==='puzzle'?1:0);s.coffee=false;s.modal=null;s.taskId=t.id;this.stopActivity();s.taskOpen=t.kind!=='fetch'&&this.safe();this.log('task_accept',{id:t.id,deadline:t.deadline,high,fatigue:w.fatigue});this.forwardTaskChat(t);this.tell(t.kind==='fetch'?'公务已登记：去资料室取件，再回工位。':'任务已接下，收起窗口也会继续计时。');}
 ensureChat(){const w=this.s.shift;if(w&&!w.chat)w.chat={messages:[],unread:0,awaiting:false,askedAt:null,nags:0,lastNagAt:null,lastCheckAt:0,taskId:null};return w?.chat||null;}
 pushChat(from,text,meta={}){const c=this.ensureChat(),w=this.s.shift;if(!c||!text)return;c.messages.push({id:'m'+c.messages.length+'_'+Math.round((w.t||0)*10),from,text,t:w.t,...meta});if(c.messages.length>40)c.messages.splice(0,c.messages.length-40);if(from==='boss'&&!meta.silent)c.unread++;}
 forwardTaskChat(t){const c=this.ensureChat(),w=this.s.shift;if(!c||!t)return;const extra=t.kind==='fetch'?'（去资料室翻柜找件，可顺路打印装订）':'（可结合各部门协助加速）';this.pushChat('boss',`【任务转发】@小摸 请处理「${TITLES[t.kind]}」，限时${Math.round(t.deadline-w.t)}秒${extra}，收到请回复！`,{taskId:t.id,taskKind:t.kind});c.awaiting=true;c.askedAt=w.t;c.lastNagAt=w.t;c.nags=0;c.taskId=t.id;}
 markChatRead(){const c=this.ensureChat();if(c)c.unread=0;}
 tickChat(){const s=this.s,w=s.shift,c=this.ensureChat();if(!c||!['work','overtime'].includes(s.phase)||w.weekend)return;
  if(c.awaiting){const gap=c.nags===0?20:18;if(w.t-(c.lastNagAt??c.askedAt??w.t)>=gap&&c.nags<5){c.nags++;c.lastNagAt=w.t;
   const lines=['@小摸 收到没？看到消息回一下！','@小摸 ？？人呢？怎么一直不回消息，是不是在摸鱼？','已读不回是吧？立刻汇报你现在的具体进度！','再不回消息我现在亲自去工位查你！','@小摸 最后问一遍，手头工作到底做到哪步了？！'];
   const line=lines[Math.min(lines.length-1,c.nags-1)];this.pushChat('boss',line,{urgent:true});
   if(c.nags>=2)this.suspicion(4);
   this.log('chat_nag',{nags:c.nags});}}
  else if(s.phase==='work'&&w.t>=55&&w.t-(c.lastCheckAt??0)>=85&&w.t<w.duration-30){c.lastCheckAt=w.t;
   const t=this.main(),prompt=t?`@小摸 「${TITLES[t.kind]}」目前做到哪一步了？同步一下。`:'@小摸 现在在工位忙什么呢？汇报一下手头安排。';
   this.pushChat('boss',prompt,{urgent:false});c.awaiting=true;c.askedAt=w.t;c.lastNagAt=w.t;c.nags=0;c.taskId=t?.id||null;}
 }
 replyChat(playerText,verdict=null){const w=this.s.shift,c=this.ensureChat();if(!c||!playerText||!String(playerText).trim())return false;const clean=String(playerText).trim();this.pushChat('hero',clean);c.unread=0;
  const v=verdict||{quality:'good',reply:'嗯，收到就行，抓紧推进。',needFollowUp:false,susDelta:-3,moodDelta:3};
  if(v.quality==='good'&&!v.needFollowUp){c.awaiting=false;c.nags=0;c.lastCheckAt=w.t;this.pushChat('boss',v.reply||'嗯，表现不错，按时交付。',{silent:true});if(v.susDelta)this.suspicion(v.susDelta);if(v.moodDelta>0)this.addMood(v.moodDelta,'chat_reply');}
  else if(v.quality==='ok'||v.needFollowUp){c.awaiting=true;c.lastNagAt=w.t;this.pushChat('boss',v.reply||'说具体点！到底进展到哪一步了？',{urgent:true});if(v.susDelta)this.suspicion(v.susDelta);}
  else{c.awaiting=true;c.nags=Math.min(5,c.nags+1);c.lastNagAt=w.t;this.pushChat('boss',v.reply||`你回个「${clean.slice(0,10)}」敷衍谁呢？！立刻把详细进度交代清楚！`,{urgent:true});this.suspicion(v.susDelta??6);}
  this.log('chat_reply',{quality:v.quality,text:clean});return true;}
 route(target){const w=this.s.shift;if(!w.travel.length)return shortest(w.node,target);if(w.target===target)return{duration:w.travel.reduce((n,p)=>n+(p.end==='a'?p.p:p.d-p.p),0),parts:clone(w.travel)};const live=w.travel[0],e={...clone(live),d:live.baseD??live.d,p:(live.baseD??live.d)*(live.d?live.p/live.d:0)},r1=shortest(e.a,target),r2=shortest(e.b,target),left=e.d-e.p;const back=e.p+r1.duration<=left+r2.duration;const first={...e,end:back?'a':'b'};return{duration:(back?e.p:left)+(back?r1.duration:r2.duration),parts:[first,...(back?r1.parts:r2.parts)]};}
 partialPoints(e,back){const f=e.d?e.p/e.d:1,points=e.points,l=[0];for(let i=1;i<points.length;i++)l[i]=l[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);const d=l.at(-1)*f;let i=1;while(i<points.length-1&&l[i]<d)i++;const pos=along(points,f).position;const p=back?[pos,...points.slice(0,i).reverse()]:[pos,...points.slice(i)];if(p.length<2)p.push(pos);return p;}
 returnFactor(base,node){let secs=base;if(this.has('shortcut')&&['garden','bathroom'].includes(node))secs=Math.max(0,secs-2);if(this.has('shoes'))secs*=.85;if(this.s.shoeReady)secs*=.75;const t=this.main();if(t?.kind==='fetch'&&t.high&&t.permit)secs/=1.1;if(this.has('overtime')&&t?.late&&t.kind==='fetch')secs*=.8;return Math.max(base*.65,secs);}
 returnBudget(){const w=this.s.shift;if(!w)return 0;if(w.node==='desk'&&!w.freePos&&!w.travel.length&&w.sitting>0)return w.sitting;if(this.atDesk())return w.recover||(w.activity?this.closeSeconds():0);if(w.freePos){const d=pathLength(findPath(w.freePos,NODES.desk))/115;return this.returnFactor(d,w.node)+.5;}const route=this.route('desk');return (w.travel.length&&w.target==='desk'?route.duration:this.returnFactor(route.duration,w.origin??w.node))+.5;}
 move(target,internal=false){const s=this.s,w=s.shift;if(!w||!PLACES[target]||(!internal&&!this.playable())||w.event?.kind==='meeting'&&w.event.phase==='seated')return false;if(target==='desk'&&w.node==='desk'&&!w.freePos&&!w.travel.length){this.returnDesk();return true;}if(s.phase==='overtime'&&target!=='desk')return this.fail('补交期间请留在工位。');if(w.travel.length&&w.target===target)return true;
 const t=this.main();if(t?.kind==='fetch'&&t.permit&&!['desk',t.room,'printer'].includes(target)){t.permit=false;this.log('permit_lost',{id:t.id,reason:target});this.tell('已离开公务路线；回到工位前按普通离岗处理。');}
 let route;const start=w.freePos?w.node:w.travel.length?w.origin??w.node:w.node;if(w.freePos){const pts=findPath(w.freePos,NODES[target]),dur=Math.max(.2,pathLength(pts)/115);route={duration:dur,parts:[{a:w.node,b:target,d:dur,p:0,points:pts}]};w.freePos=null;}else route=this.route(target);this.stopActivity();s.taskOpen=false;w.recover=0;w.sitting=0;w.origin=start;
 if(target==='desk'){const scaled=this.returnFactor(route.duration,start);const factor=route.duration?scaled/route.duration:1;route.parts=route.parts.map(p=>({...p,baseD:p.d,d:p.d*factor,p:p.p*factor}));if(s.shoeReady&&route.duration>0)s.shoeReady=false;}else if(t?.kind==='fetch'&&t.high&&t.permit){route.parts=route.parts.map(p=>({...p,baseD:p.d,d:p.d/1.1,p:p.p/1.1}));}
 w.travel=route.parts.filter(p=>p.d>EPS);w.target=target;if(!w.travel.length){w.node=target;if(target==='desk'&&!this.safe())w.sitting=.5;}this.log('move',{target,seconds:route.duration});if(target==='desk')this.tell('返岗中，坐好才算安全。');return true;}
 nudge(vx,vy,dt){const s=this.s,w=s.shift;if(!w||!this.playable()||(w.event?.kind==='meeting'&&w.event.phase==='seated'))return false;if(s.phase==='overtime')return false;const mag=Math.hypot(vx,vy);if(mag<.05)return false;if(mag>1){vx/=mag;vy/=mag;}let pos=w.freePos?[...w.freePos]:w.travel.length?[...this.position().position]:[...NODES[w.node]];w.travel=[];if(w.activity)this.stopActivity();w.sitting=0;w.recover=0;s.taskOpen=false;const t=this.main();let speed=115;if(this.has('shoes'))speed*=1.15;if(t?.kind==='fetch'&&t.high&&t.permit)speed*=1.1;const dx=vx*speed*dt,dy=vy*speed*dt;let nx=pos[0],ny=pos[1];if(isWalkable(nx+dx,ny+dy)){nx+=dx;ny+=dy;}else if(isWalkable(nx+dx,ny)){nx+=dx;}else if(isWalkable(nx,ny+dy)){ny+=dy;}else{[nx,ny]=clampToWalkable(nx,ny);}w.freePos=[nx,ny];w.facing=Math.abs(vx)>Math.abs(vy)?(vx>0?'e':'w'):(vy>0?'s':'n');w.node=zoneAt(nx,ny);w.target=w.node;if(t?.kind==='fetch'&&t.permit){if(s.day===4&&['north','files'].includes(w.node))t.seenSecret=true;if(['bathroom','balcony','garden','shop'].includes(w.node)){t.permit=false;this.log('permit_lost',{id:t.id,reason:w.node});this.tell('已离开公务路线；回到工位前按普通离岗处理。');}}return true;}
 settleDesk(){const w=this.s.shift;if(!w||!w.freePos)return false;if(zoneAt(w.freePos[0],w.freePos[1])==='desk'){w.freePos=null;w.node='desk';w.target='desk';w.facing='n';w.sitting=.5;return true;}return false;}
 walkToPoint(tx,ty,stationId=null){const s=this.s,w=s.shift;if(!w||!this.playable()||(w.event?.kind==='meeting'&&w.event.phase==='seated'))return false;const dest=clampToWalkable(tx,ty),destZone=zoneAt(dest[0],dest[1]);if(s.phase==='overtime'&&destZone!=='desk')return this.fail('补交期间请留在工位。');w.pendingStation=stationId;if(destZone==='desk'&&!stationId)return this.move('desk');const start=this.position().position,pts=findPath(start,dest),dist=pathLength(pts);if(dist<14){w.travel=[];if(['files','printer','bathroom','balcony','garden','shop','colleague','corridor','east','finance','meeting_room','tech','design'].includes(destZone)&&!stationId){w.freePos=null;w.node=destZone;w.target=destZone;}else{w.freePos=dest;w.node=destZone;w.target=destZone;}if(stationId){w.pendingStation=null;this.interactStation(stationId);}return true;}const t=this.main();if(t?.kind==='fetch'&&t.permit&&!['desk',t.room,'printer','north','hub','corridor'].includes(destZone)){t.permit=false;this.log('permit_lost',{id:t.id,reason:destZone});this.tell('已离开公务路线；回到工位前按普通离岗处理。');}this.stopActivity();s.taskOpen=false;w.freePos=null;w.recover=0;w.sitting=0;w.origin=w.node;w.target=destZone;let speed=115;if(t?.kind==='fetch'&&t.high&&t.permit)speed*=1.1;const dur=Math.max(.15,dist/speed);w.travel=[{a:w.node,b:destZone,d:dur,baseD:dur,p:0,points:pts,end:'b',freeEnd:dest}];this.log('move',{target:destZone,seconds:dur});return true;}
 goStation(id){const st=STATIONS.find(x=>x.id===id);if(!st)return false;return this.walkToPoint(st.pos[0],st.pos[1],id);}
 nearbyStation(){const w=this.s.shift;if(!w||w.travel.length)return null;const p=this.position().position;let best=null,bd=96;for(const st of STATIONS){const d=Math.hypot(p[0]-st.pos[0],p[1]-st.pos[1]);if(d<bd){bd=d;best=st;}}return best;}
 interactStation(id){const s=this.s,w=s.shift;if(!this.playable())return false;const st=STATIONS.find(x=>x.id===id);if(!st)return false;const p=this.position().position;if(Math.hypot(p[0]-st.pos[0],p[1]-st.pos[1])>115)return this.goStation(id);
 const t=this.main()||w.tasks.find(q=>q.status==='late');
 const setFx=(kind,dur=1.2)=>{w.stationFx={id:st.id,kind,at:w.t,dur,pos:st.marker};};
 // 1. Files Room shelves (in-scene archive searching for fetch tasks)
 if(st.id.startsWith('shelf_')){
  if(t?.kind==='fetch'&&!t.late){
   if(t.picked===t.target){this.tell('目标资料已经在手里了！去打印机装订或回工位交付。');return true;}
   t.searched=t.searched||[];
   setFx('search',.9);w.recover=.6;w.transition={clip:'pickup',at:w.t};
   if(st.id===t.shelf||t.searched.length>=2){
    const savedNode=w.node;w.node='files';this.pickItem(t.target);w.node=savedNode;
    const itemName=this.art.atlas.images.flatMap(x=>x.frames).find(f=>f.name===t.target)?.label||'目标资料';
    this.tell('在'+st.label+'翻出「'+itemName+'」！可顺路打印装订或回工位交付。');
   }else{
    if(!t.searched.includes(st.id))t.searched.push(st.id);
    this.tell('翻找了'+st.label+'，里面都是旧凭证，试试旁边档案柜！');
   }
   this.log('station_interact',{station:st.id,task:t.id});return true;
  }
  setFx('search',.8);this.tell(st.label+'码得整整齐齐，目前不用取资料。');return true;
 }
 // 2. Copier / Printer station (printing & binding materials!)
 if(st.id==='copier'){
  setFx('print',1.35);w.recover=.7;w.transition={clip:'pickup',at:w.t};
  if(t?.kind==='fetch'&&!t.late){
   if(t.picked!==t.target){this.tell('先去上方档案柜找到目标资料，再来打印装订！');return true;}
   if(t.printed){this.tell('这份材料已经复印装订好了，快带回工位交付！');return true;}
   t.printed=true;this.addMood(10,'print_bonus');this.suspicion(-5);
   this.tell('咔嚓咔嚓——材料打印装订完毕！心情 +10，怀疑 -5，回工位交付！');
   this.log('station_interact',{station:st.id,task:t.id,printed:true});return true;
  }
  if(t?.kind==='difference'&&!t.printed){
   t.printed=true;const left=t.level.changedSlots.filter(n=>!t.found.includes(n));
   if(left.length>1){t.found.push(left[0]);this.addMood(6,'print_assist');this.tell('打印出高清校对稿，当场标出1处差异！心情 +6。');}
   else if(left.length===1){t.moodHint=left[0];this.addMood(6,'print_assist');this.tell('高清校对稿已高亮最后一处差异！心情 +6。');}
   this.log('station_interact',{station:st.id,task:t.id,printed:true});return true;
  }
  if(t?.kind==='puzzle'&&!t.printed){
   t.printed=true;t.hints=(t.hints??0)+1;this.addMood(6,'print_assist');
   this.tell('打印出高清原图参考！拼图提示 +1，心情 +6。');
   this.log('station_interact',{station:st.id,task:t.id,printed:true});return true;
  }
  this.startActivity('print_slack');return true;
 }
 // 3. Finance Dept accounting terminal
 if(st.id==='finance_desk'){
  setFx('finance',1.15);
  if(t?.kind==='math'&&!t.deptHelped){
   t.deptHelped=true;const gain=Math.min(6,Math.max(0,19-t.answers));t.answers+=gain;this.addMood(8,'dept_help');
   this.tell('财务林姐：底表对好了，帮你直接核销 '+gain+' 道账目！心情 +8。');
   this.log('station_interact',{station:st.id,task:t.id,gain});return true;
  }
  this.tell('财务林姐：今天流水挺稳，有账目任务随时来找我核对！');return true;
 }
 // 4. Conference Room whiteboard
 if(st.id==='meeting_board'){
  setFx('meeting',1.1);
  if(t?.kind==='math'&&!t.deptHelped){
   t.deptHelped=true;const gain=Math.min(4,Math.max(0,19-t.answers));t.answers+=gain;this.addMood(6,'dept_help');
   this.tell('对照会议室图表核对，轻松搞定 '+gain+' 道账目！心情 +6。');
   this.log('station_interact',{station:st.id,task:t.id,gain});return true;
  }
  if(t?.kind==='difference'&&!t.deptHelped){
   t.deptHelped=true;const left=t.level.changedSlots.filter(n=>!t.found.includes(n));
   if(left.length){t.moodHint=left[0];if(left.length>1)t.found.push(left[0]);}
   this.addMood(6,'dept_help');this.tell('投影到大屏一对比，差异立现！心情 +6。');
   this.log('station_interact',{station:st.id,task:t.id});return true;
  }
  this.tell('大会议室空着，可以假装在这儿复盘休息。');return true;
 }
 // 5. Tech R&D server rack / coding station
 if(st.id==='tech_server'){
  setFx('tech',1.15);
  if(t?.kind==='puzzle'&&!t.deptHelped){
   t.deptHelped=true;let fixed=0;
   for(let k=0;k<2;k++){const remain=t.locked.filter(v=>!v).length;if(remain<=2)break;const cell=t.locked.findIndex(v=>!v);if(cell<0)break;this.swapPuzzle(t.tiles.indexOf(cell),cell,true,t);fixed++;}
   t.hints=(t.hints??0)+1;this.addMood(8,'dept_help');
   this.tell('技术阿强：跑了个对齐脚本，帮你锁定 '+fixed+' 块拼图还加1次提示！');
   this.log('station_interact',{station:st.id,task:t.id,fixed});return true;
  }
  if(t?.kind==='math'&&!t.deptHelped){
   t.deptHelped=true;const gain=Math.min(5,Math.max(0,19-t.answers));t.answers+=gain;this.addMood(6,'dept_help');
   this.tell('技术阿强：写两行脚本秒算 '+gain+' 道账！心情 +6。');
   this.log('station_interact',{station:st.id,task:t.id,gain});return true;
  }
  this.tell('技术阿强：服务器跑得稳稳的，来蹭会儿脚本摸鱼吗？');return true;
 }
 // 6. Design & Marketing Studio lightbox table
 if(st.id==='design_light'){
  setFx('design',1.15);
  if(t?.kind==='difference'&&!t.deptHelped){
   t.deptHelped=true;const left=t.level.changedSlots.filter(n=>!t.found.includes(n));
   if(left.length>1){t.found.push(left[0]);t.moodHint=left[1];}else if(left.length===1){t.moodHint=left[0];}
   this.addMood(8,'dept_help');
   this.tell('设计苏苏：放灯箱上一透光全看清了！已标出差异，心情 +8。');
   this.log('station_interact',{station:st.id,task:t.id});return true;
  }
  if(t?.kind==='puzzle'&&!t.deptHelped){
   t.deptHelped=true;let fixed=0;
   for(let k=0;k<2;k++){const remain=t.locked.filter(v=>!v).length;if(remain<=2)break;const cell=t.locked.findIndex(v=>!v);if(cell<0)break;this.swapPuzzle(t.tiles.indexOf(cell),cell,true,t);fixed++;}
   this.addMood(8,'dept_help');
   this.tell('设计苏苏：照着样稿板帮你归位了 '+fixed+' 块拼图！心情 +8。');
   this.log('station_interact',{station:st.id,task:t.id,fixed});return true;
  }
  this.tell('设计苏苏：刚出炉一批海报样稿，累了可以在这儿翻翻画册。');return true;
 }
 return false;}
 fail(text){this.tell(text);return false;}
 closeSeconds(){const a=this.s.shift?.activity;const times={phone:.4,movie:.5,fast_movie:1,sleep:.6,call:.4,smoke:.8,game:.4,feed:.6};return Math.max(.3,(times[a]??.4)-(this.s.mood>=200?.1:0));}
 stopActivity(){const w=this.s.shift;if(!w)return;if(w.activity==='phone')w.phoneCooldown=w.t+2;w.activity=null;w.quality=1;w.prompt=null;w.activityAge=0;w.catAge=0;}
 returnDesk(){if(!this.playable())return;const w=this.s.shift;if(w.node==='desk'&&!w.travel.length&&(w.sitting>EPS||w.recover>EPS)){this.s.taskOpen=false;return;}if(this.atDesk()){if(w.activity){const a=w.activity;w.recover=this.closeSeconds();w.transition={clip:({phone:'cover',movie:'movie_close',fast_movie:'movie_close',sleep:'wake'})[a]||'cover',at:w.t};this.stopActivity();}this.s.taskOpen=false;return;}this.move('desk');}
 sprint(){const w=this.s.shift;if(!this.playable()||!this.has('dash')||w.usedSprint||w.event?.kind==='meeting'&&w.event.phase==='seated')return false;w.usedSprint=true;w.travel=[];w.freePos=null;w.facing='n';w.node='desk';w.target='desk';w.sitting=.5;w.recover=0;this.stopActivity();this.s.taskOpen=false;this.tell('冲刺返岗！坐下还需0.5秒。');this.log('sprint');return true;}
 startActivity(kind){if(!this.playable())return false;const s=this.s,w=s.shift;if(w.travel.length||w.sitting>EPS||w.recover>EPS)return this.fail('先抵达并站稳，再开始活动。');const allowed={desk:['phone','movie','fast_movie','sleep'],corridor:['call'],bathroom:['game'],balcony:['smoke'],garden:['feed'],printer:['print_slack'],finance:['finance_chat'],meeting_room:['pretend_meet'],tech:['tech_script'],design:['design_browse']};if(!allowed[w.node]?.includes(kind))return false;if(w.node==='desk'&&w.freePos)this.settleDesk();if(w.activity===kind)return false;if(w.activity==='movie'&&kind==='fast_movie'){w.activity=kind;return true;}if(w.activity){this.returnDesk();return this.fail('先完成收手动作，再开始另一项活动。');}if(w.event&&['meeting','video_check'].includes(w.event.kind))return this.fail('先处理眼前的事情。');if(kind==='phone'&&w.t<(w.phoneCooldown??0))return this.fail('切屏冷却还没结束。');const t=this.main();if(t?.kind==='fetch')t.permit=false;w.activity=kind;w.activityAge=0;w.quality=1;w.prompt=null;w.catUsed=false;w.catChecked=0;s.taskOpen=false;this.log('activity_start',{kind});this.tell('放松一下，记得看总监的位置。');return true;}
 interact(){if(!this.playable())return;const w=this.s.shift;if(w.event?.kind==='cat_meow'){this.finishEvent(true);return;}if(!w.prompt)return;w.quality=Math.min(this.has('combo')&&w.node==='garden'?1.7:1.5,+(w.quality+.1).toFixed(1));w.prompt=null;this.tell('刚好赶上！摸鱼质量 ×'+w.quality.toFixed(1));this.log('activity_interact');}
 rate(){const w=this.s.shift;if(!w?.activity)return 0;let rate=this.c.locations[w.node]?.rate??EXTRA_RATES[w.node]??0;if(w.node==='desk'&&this.has('desk'))rate=2;return rate*w.quality*(this.has('income')?1.1:1)*(w.node==='garden'&&this.has('cat')?1.2:1)*(w.activity==='fast_movie'?1.2:1);}
 openTask(id){if(!this.playable())return false;const s=this.s,w=s.shift;let t=id?w.tasks.find(q=>q.id===id):this.main()||w.tasks.find(q=>q.status==='late');if(!t||!['active','late'].includes(t.status))return this.fail('目前没有待办任务。');if(t.status==='late'&&this.main())return this.fail('先处理手头的主任务。');if(t.kind==='fetch'&&!t.late){s.taskId=t.id;s.taskOpen=true;return true;}if(!this.atDesk()||w.recover>EPS)return this.fail('回工位坐好后，再处理任务。');if(w.activity){this.returnDesk();return this.fail('收手后再打开任务。');}s.taskId=t.id;s.taskOpen=true;if(t.late&&t.startedBacklog==null)t.startedBacklog=w.t;if(t.late&&!t.helped&&this.has('overtime')){t.helped=true;this.applyHelp(t);}this.log('task_open',{id:t.id});return true;}
 applyHelp(t){if(t.kind==='math')t.answers=Math.min(20,t.answers+Math.max(1,Math.floor((20-t.answers)*.2)));if(t.kind==='puzzle'){const remain=t.locked.filter(v=>!v).length;for(let i=0;i<Math.max(1,Math.floor(remain*.2));i++){const cell=t.locked.findIndex(v=>!v);if(cell<0)break;const src=t.tiles.indexOf(cell);this.swapPuzzle(src,cell,true,t);}}if(t.kind==='difference'){const left=t.level.changedSlots.filter(n=>!t.found.includes(n));t.found.push(...left.slice(0,Math.max(1,Math.floor(left.length*.2))));}if(t.kind==='fetch')t.electronic=Math.max(t.electronic,1);if(this.taskComplete(t))this.complete(t);}
 operable(t){return this.playable()&&!!t&&this.s.taskOpen&&['active','late'].includes(t.status)&&this.safe()&&(t.status==='late'||this.s.shift.t<=t.deadline+EPS);}
 digit(k){const t=this.current();if(!this.operable(t)||t.kind!=='math')return;if(k==='clear')t.input='';else if(k==='back')t.input=t.input.slice(0,-1);else if(/^\d$/.test(k)&&t.input.length<3)t.input+=k;}
 submitMath(){const t=this.current();if(!this.operable(t)||t.kind!=='math')return false;if(t.input===''||Number(t.input)!==t.equations[t.answers].answer){t.input='';return this.fail('再核对一下，答案不对。');}t.answers++;t.input='';if(t.answers===20)this.complete(t);else this.tell('答对了，下一题。');return true;}
 swapPuzzle(a,b,help=false,task=null){const t=task||this.current();if(!help&&!this.operable(t)||!t||t.kind!=='puzzle'||!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=t.tiles.length||b>=t.tiles.length||t.locked[a]||t.locked[b])return false;[t.tiles[a],t.tiles[b]]=[t.tiles[b],t.tiles[a]];t.locked[a]=t.tiles[a]===a;t.locked[b]=t.tiles[b]===b;if(!help&&this.taskComplete(t))this.complete(t);return true;}
 hint(){const t=this.current();if(!this.operable(t)||t.kind!=='puzzle'||!t.hints)return false;const cell=t.locked.findIndex(v=>!v);if(cell<0)return false;t.hint={from:t.tiles.indexOf(cell),to:cell};t.hints--;this.tell('把高亮的拼块移到虚线位置。');return true;}
 difference(slot){const t=this.current();if(!this.operable(t)||t.kind!=='difference')return false;if(t.found.includes(slot))return this.fail('这里已经标记过了。');if(!t.level.changedSlots.includes(slot)){if(this.s.shift.t-t.lastMiss>=.35){t.lastMiss=this.s.shift.t;this.tell('这里相同，再看仔细一点。');}return false;}t.found.push(slot);if(this.taskComplete(t))this.complete(t);else this.tell('发现一处差异！');return true;}
 pickItem(id){const s=this.s,w=s.shift,t=this.current();if(!this.playable()||!t||t.kind!=='fetch'||!['active','late'].includes(t.status))return false;if(t.late){if(!this.safe()||!s.taskOpen)return false;t.electronic++;if(t.electronic>=2)this.complete(t);return true;}if(w.node!==t.room||w.travel.length)return this.fail('先到资料室，再拿取物品。');const choices=this.art.atlas.images.flatMap(x=>x.frames).filter(f=>f.slice.includes('/task/')).map(f=>f.name);if(!choices.includes(id))return false;t.picked=id;t.pickedAt=w.t;w.recover=.8;w.transition={clip:'pickup',at:w.t};this.tell(id===t.target?'找到了，点击回工位交付。':'这个物品与目标不符，可以原地换取。');this.log('pickup',{id:t.id,item:id});return true;}
 taskComplete(t){return t.kind==='math'?t.answers===20:t.kind==='puzzle'?t.tiles.every((v,k)=>v===k):t.kind==='difference'?t.found.length===t.level.changedSlots.length:t.late?t.electronic>=2:t.delivered;}
 complete(t){if(!['active','late'].includes(t.status))return;const s=this.s,w=s.shift,late=t.status==='late';t.status=late?'made_up':'done';t.completedAt=w.t;if(!t.side){if(late){if(w.weekend)w.pool+=8;else this.addMood(8,'make_up');}else{this.statsAdd('onTime');w.onTime++;this.addMood(15,'on_time');this.suspicion(this.has('trust')?-12:-8);if(t.kind==='fetch'&&t.permit){this.suspicion(-10);if(s.day===4&&t.seenSecret){s.secret=true;this.tell('秘密确认：总监也藏着游戏机！商城已解锁把柄。');}}}}
 this.log(late?'task_made_up':'task_complete',{id:t.id,kind:t.kind});if(w.chat&&w.chat.taskId===t.id){w.chat.awaiting=false;w.chat.nags=0;this.pushChat('boss',`收到「${TITLES[t.kind]}」交付，干得不错。`,{silent:true});}s.taskOpen=false;if(s.taskId===t.id)s.taskId=null;if(!s.secret||s.day!==4)this.tell(late?'补交完成，进度已记账。':'准时交付！心情 +15。');if(s.phase==='overtime'&&!w.tasks.some(q=>q.status==='late'))this.finishDay();}
 loseHeart(reason){const s=this.s;if(s.hearts<=0)return;s.hearts--;this.log('heart_lost',{reason});this.tell(reason+'，生命 −1。');if(s.hearts===0)this.die(reason);}
 expire(t){const s=this.s,w=s.shift;t.status='late';t.late=true;if(t.kind==='fetch'&&t.picked===t.target)t.electronic=1;t.permit=false;w.timeouts++;w.records++;this.statsAdd('timeouts');this.statsAdd('records');this.suspicion(10);s.taskOpen=false;if(s.taskId===t.id)s.taskId=null;this.log('task_timeout',{id:t.id,kind:t.kind});if(s.week===1&&s.day===1&&!s.teachingUsed){s.teachingUsed=true;s.modal={type:'teaching',text:'这次逾期先提醒，不扣心、不扣工资。任务进入补交清单，完美日奖励已失效。'};}else this.loseHeart('任务逾期：'+TITLES[t.kind]);}
 count(id){return this.s.inventory.filter(i=>i.id===id).length;}
 price(id){return Math.ceil(this.c.economy[id].price*(this.has('discount')?.8:1));}
 buyReason(id){const s=this.s,w=s.shift,item=this.c.economy[id];if(!w||s.day>5||!['work','overtime'].includes(s.phase))return'今天不营业';if(!item)return'未知道具';if(s.day<item.unlock_day)return'周'+['','一','二','三','四','五'][item.unlock_day]+'解锁';if(item.requires_secret&&!s.secret)return'尚未发现总监秘密';if(s.inventory.length>=6)return'背包已满（6件）';if(this.count(id)>=2)return'同种最多2件';if((w.stock[id]??0)>=item.daily_stock)return'今日已售罄';if(id==='tea'&&(s.teaWeek>=2||w.teaToday>=1))return'奶茶获得额度已用完';if(id==='leverage'&&s.leverageWeek>=1)return'本周已购买';if(s.mood+EPS<this.price(id))return'心情不足';return'';}
 gainItem(id){const s=this.s,w=s.shift;s.inventory.push({id,readyAt:w.t+2});if(id==='tea'){s.teaWeek++;w.teaToday++;}if(id==='leverage')s.leverageWeek++;}
 buy(id){const s=this.s;if(s.paused||s.modal&&s.modal.type!=='assignment')return false;const reason=this.buyReason(id);if(reason)return this.fail(reason);s.mood-=this.price(id);s.shift.stock[id]=(s.shift.stock[id]??0)+1;this.gainItem(id);this.log('purchase',{item:id,price:this.price(id)});this.tell(ITEMS[id][0]+'已入包。保险道具2秒后自动生效。');return true;}
 use(id){const s=this.s,w=s.shift;if(!w||s.day>5||s.paused||s.modal&&s.modal.type!=='assignment')return false;const ix=s.inventory.findIndex(i=>i.id===id);if(ix<0)return false;if(id==='tea'){if(s.hearts>=5)return this.fail('生命已满。');s.hearts++;}else if(id==='coffee'){if(s.coffee)return this.fail('下一单已经有咖啡加时。');if(!w.tasks.some(t=>t.status==='waiting'))return this.fail('今天没有下一单了。');s.coffee=true;}else if(id==='warning_card'){if(s.warningExtra>=5)return this.fail('下一次预警已经提前。');if(!w.visits.some(v=>!v.locked&&v.at>w.t))return this.fail('今天没有尚未锁定的巡视。');s.warningExtra=5;}else if(id==='shoes'){if(s.shoeReady)return this.fail('跑鞋已经准备好了。');s.shoeReady=true;}else return this.fail('保险道具生效后会自动触发。');s.inventory.splice(ix,1);this.log('item_use',{item:id});this.tell(ITEMS[id][0]+'已使用。');return true;}
 insurance(kind){const s=this.s,w=s.shift;if(w.weekend||w.insurance>=1)return false;let found=null;const dedicated=kind==='desk'?'mask':kind==='empty'?'headset':null;for(const id of [dedicated]){const ix=s.inventory.findIndex(i=>i.id===id&&i.readyAt<=w.t+EPS);if(ix>=0){found=s.inventory.splice(ix,1)[0].id;break;}}
 if(!found&&kind==='desk'&&this.has('mask')&&!s.skillUses.mask){s.skillUses.mask=true;found='装忙大师';}if(!found){const ix=s.inventory.findIndex(i=>i.id==='leverage'&&i.readyAt<=w.t+EPS);if(ix>=0){s.inventory.splice(ix,1);found='leverage';this.suspicion(-30);}else if(this.has('leverage')&&!s.skillUses.leverage){s.skillUses.leverage=true;found='总监把柄技能';this.suspicion(-30);}}
 if(!found)return false;w.insurance++;this.log('insurance',{item:found,kind});this.tell('保险化解了这次检查，保住工资与生命。');this.bringDesk();return true;}
 bringDesk(){const w=this.s.shift;this.stopActivity();w.node='desk';w.target='desk';w.freePos=null;w.facing='n';w.travel=[];w.sitting=0;w.recover=0;this.s.taskOpen=false;}
 official(){const t=this.main(),w=this.s.shift;if(!t||t.late||w.activity)return false;if(t.kind==='fetch')return t.permit&&['desk','hub','corridor','north','files','printer'].includes(w.node)&&(!w.travel.length||['files','printer','desk'].includes(w.target));const deptRooms={math:['finance','meeting_room','tech'],difference:['printer','design','meeting_room'],puzzle:['printer','tech','design']}[t.kind];if(!deptRooms)return false;const transit=['desk','hub','corridor','north','files','printer','east',...deptRooms];return transit.includes(w.node)&&(!w.travel.length||transit.includes(w.target))&&(deptRooms.includes(w.node)||deptRooms.includes(w.target)||w.node==='east'||w.node==='printer'||w.node==='files');}
 catch(v,kind,reason){if(v.checked)return;v.checked=true;const s=this.s,w=s.shift;if(this.insurance(kind))return;w.caught++;w.records++;this.statsAdd('caught');this.statsAdd('records');this.log('catch',{id:v.id,kind,reason});this.stopActivity();const caughtNode=w.node;if(s.week===1&&s.day===1&&!s.teachingUsed){s.teachingUsed=true;this.suspicion(25);this.bringDesk();s.modal={type:'teaching',kind,reason,node:caughtNode,place:placeLabel(caughtNode),text:reason+'。第一次失误先提醒，免扣心和工资，仍登记抓包与考勤。'};return;}
 s.taskOpen=false;s.modal={type:'caught',id:v.id,kind,reason,node:caughtNode,place:placeLabel(caughtNode),taskKind:this.main()?.kind||null,roll:this.random('rebut'),at:w.t};this.tell(reason);}
 resolveCatch(choice){const s=this.s,w=s.shift,m=s.modal;if(m?.type!=='caught'||!['silent','rebut'].includes(choice))return false;const success=choice==='rebut'&&m.roll<.15,fee=success?0:Math.min(30,w.today-w.deducted),before=s.hearts;w.deducted+=fee;if(success)s.hearts=Math.min(5,s.hearts+1);else{s.hearts--;this.suspicion((s.phase==='overtime'?30:(this.has('stealth')&&m.kind!=='desk'?15:25))+(choice==='rebut'?10:0));if(s.phase==='overtime')w.pool=0;}
 const receipt={type:'reprimand',week:s.week,day:s.day,id:m.id,t:m.at,reason:m.reason,choice,success,fee,before,after:s.hearts};s.history.push(receipt);this.log('reprimand',receipt);s.modal=null;this.bringDesk();this.tell(success?'反驳成功！保住工资，生命 +'+(s.hearts-before)+'。':'训话结束，工资 −¥'+fee+'，生命 −1。');if(s.hearts===0)this.die(m.reason);else this.dispatch();return true;}
 resolveExcuse(excuseText,opts={}){const s=this.s,w=s.shift,m=s.modal;if(m?.type!=='caught')return false;
  let verdict=opts.verdict;
  if(!verdict){const chance=clamp(opts.chance??.45,0.05,0.88);verdict=m.roll<chance?'pass':m.roll<Math.min(.94,chance+.18)?'warn':'fail';}
  const pass=verdict==='pass',warn=verdict==='warn',fee=(pass||warn)?0:Math.min(30,w.today-w.deducted),before=s.hearts;
  w.deducted+=fee;
  if(pass){this.suspicion(-6);this.addMood(6,'excuse_pass');}
  else if(warn){this.suspicion(12);}
  else{s.hearts--;this.suspicion((s.phase==='overtime'?30:(this.has('stealth')&&m.kind!=='desk'?15:25))+8);if(s.phase==='overtime')w.pool=0;}
  const bossReply=opts.reply||(pass?`总监：行吧，在${m.place||'这边'}这理由勉强说得通，赶紧回工位！`:warn?`总监：听着有点牵强…这次先记着，下不为例！`:`总监：少在${m.place||'这儿'}编借口！扣¥${fee}，生命 −1！`);
  const receipt={type:'reprimand',week:s.week,day:s.day,id:m.id,t:m.at,reason:m.reason,choice:'excuse',excuse:excuseText,verdict,success:pass||warn,fee,before,after:s.hearts};
  s.history.push(receipt);this.log('reprimand',receipt);s.modal=null;this.bringDesk();
  this.tell(bossReply);
  if(s.hearts===0)this.die(m.reason);else this.dispatch();
  return{verdict,fee,bossReply};
 }
 dismiss(){if(this.s.modal?.type==='teaching'){this.s.modal=null;this.dispatch();}}
 lockVisits(){const s=this.s,w=s.shift,d=this.c.days[Math.min(s.day,5)-1];for(const v of w.visits){if(!v.locked&&v.at-w.t<=36+EPS){v.locked=true;let warning=w.weekend?25:Math.max(d.warning_floor,d.warning_base-.07*w.suspicion+v.jitter);if(w.cutUntil>=w.t)warning=Math.max(d.warning_floor,warning-w.cut);v.warning=warning;v.depart=v.at-warning;v.extra=s.warningExtra;v.notice=v.depart-v.extra;s.warningExtra=0;this.log('visit_locked',{id:v.id,at:v.at,depart:v.depart,extra:v.extra,route:v.route,fake:!!v.fake});}if(v.locked&&!v.announced&&w.t>=v.notice-EPS&&v.at>0){v.announced=true;this.log('visit_notice',{id:v.id});this.tell(v.extra&&w.t<v.depart?'小李：总监准备出门了，提前留意！':'总监出门了，留好返岗时间。');}}}
 reprimandSpot(heroPos,kind){if(kind==='visual'){for(const[dx,dy]of[[78,-4],[-78,-4],[64,18],[-64,18],[44,-78],[-44,-78],[0,-96],[0,96],[54,0],[-54,0]]){const x=heroPos[0]+dx,y=heroPos[1]+dy;if(isWalkable(x,y)&&segmentOnFloor(heroPos,[x,y]))return[x,y];}return clampToWalkable(heroPos[0]-64,heroPos[1]);}if(kind==='empty')return[398,756];return[396,782];}
 boss(){const w=this.s.shift;if(!w)return{position:NODES.boss,direction:'s',angle:Math.PI/2,state:'office'};const m=this.s.modal;if(m?.type==='caught'||m?.type==='teaching'){const hp=m.kind==='empty'?[308,756]:m.kind==='visual'?this.position().position:NODES.desk,bp=this.reprimandSpot(hp,m.kind||'desk');return{position:bp,direction:bp[0]<hp[0]?'e':'w',angle:Math.atan2(hp[1]-bp[1],hp[0]-bp[0]),state:'reprimand'};}if(this.s.phase==='overtime'){const outbound=BOSS_ROUTES.direct,walkOut=7.5,hold=1.5,walkBack=6.5,last=w.lastSupervision??-999,nextAt=w.nextSupervision??Infinity;if(last>=0&&w.t<last+hold)return{position:[...BOSS_CHECK],direction:'w',angle:Math.PI,state:'checking'};if(last>=0&&w.t<last+hold+walkBack)return{...alongHeading([...outbound].reverse(),clamp((w.t-last-hold)/walkBack,0,1)),state:'returning'};if(w.t>=nextAt-walkOut)return{...alongHeading(outbound,clamp((w.t-(nextAt-walkOut))/walkOut,0,1)),state:'outbound'};return{position:NODES.boss,direction:'s',angle:Math.PI/2,state:'office'};}
 const v=w.visits.find(v=>v.locked&&v.at>0&&w.t>=v.depart-EPS&&w.t<=v.at+9.5);if(!v)return{position:NODES.boss,direction:'s',angle:Math.PI/2,state:'office'};
 const outbound=BOSS_ROUTES[v.route]||BOSS_ROUTES.direct;
 if(w.t<v.at){let f=clamp((w.t-v.depart)/(v.at-v.depart),0,1);const turningBack=v.fake&&f>=.5;if(v.fake)f=f<.5?f*1.1:(1-f)*1.1;const a=alongHeading(outbound,f);if(turningBack){a.direction=({n:'s',s:'n',e:'w',w:'e'})[a.direction]||a.direction;a.angle=angDiff(a.angle+Math.PI,0);}return{...a,state:v.fake?'walking':'outbound',visit:v};}
 if(v.fake)return{position:NODES.boss,direction:'s',angle:Math.PI/2,state:'office',visit:v};if(w.t<v.at+1.5)return{position:[...BOSS_CHECK],direction:'w',angle:Math.PI,state:'checking',visit:v};return{...alongHeading([...outbound].reverse(),(w.t-v.at-1.5)/8),state:'returning',visit:v};}
 bossVision(){const w=this.s.shift,boss=this.boss(),active=!!w&&boss.state!=='office',range=285,halfAngle=Math.PI/4.3;
 if(!active)return{active:false,origin:boss.position,angle:boss.angle,state:boss.state,range,halfAngle,inCone:false,blocked:false,exposed:false,detect:0,tension:0,coverRect:null};
 const p=this.position().position,b=boss.position,dx=p[0]-b[0],dy=p[1]-b[1],dist=Math.hypot(dx,dy),diff=Math.abs(angDiff(Math.atan2(dy,dx),boss.angle));
 const inCone=dist>0&&dist<range&&diff<=halfAngle,blocker=inCone?firstBlocker(b,p):null,blocked=inCone&&!!blocker;
 const vulnerable=!this.safe()&&!this.official()&&w.node!=='desk'&&(!!w.activity||!w.travel.length||!!w.freePos||!!w.travel[0]?.freeEnd);
 const exposed=inCone&&!blocked&&vulnerable;
 const spotV=w.visits.find(v=>v.visualAt!==null&&!v.checked);
 const detect=spotV?clamp((w.t-spotV.visualAt)/2,0,1):0;
 const prox=clamp(1-(dist-70)/380,0,1);
 const tension=clamp(Math.max(prox*(this.safe()?.28:.72)+(exposed?.35:0),detect>0?.72+.28*detect:0),0,1);
 return{active,origin:b,angle:boss.angle,state:boss.state,range,halfAngle,inCone,blocked,exposed,detect,tension,coverRect:blocker?.rect||null};}
 position(){const w=this.s.shift;if(!w)return{position:NODES.desk,direction:'n'};if(w.travel.length){const e=w.travel[0],res=along(e.points,e.d?e.p/e.d:1);if(e.end==='a')res.direction=({n:'s',s:'n',e:'w',w:'e'})[res.direction]||res.direction;return res;}if(w.freePos)return{position:[...w.freePos],direction:w.facing||'s'};return{position:NODES[w.node],direction:w.facing||(w.node==='desk'?'n':'s')};}
 warning(){const w=this.s.shift;if(!w)return null;if(this.s.phase==='overtime'){const left=(w.nextSupervision??Infinity)-w.t;return left<=7.5?{left:Math.max(0,left),extra:left>3,label:'加班监督'}:null;}const v=w.visits.find(v=>v.locked&&!v.done&&v.at>0&&w.t>=v.notice-EPS);return v?{left:Math.max(0,v.at-w.t),extra:w.t<v.depart,label:'总监巡视',fake:v.fake}:null;}
 tickMovement(dt){const w=this.s.shift;let left=dt;if(w.recover>0)w.recover=Math.max(0,w.recover-dt);while(left>EPS&&w.travel.length){const e=w.travel[0],back=e.end==='a',remaining=back?e.p:e.d-e.p,used=Math.min(remaining,left);e.p+=back?-used:used;left-=used;if(remaining-used<=EPS){const doneSeg=w.travel.shift();w.node=back?e.a:e.b;const task=this.main();if(task?.kind==='fetch'&&task.permit&&this.s.day===4&&['north','files'].includes(w.node))task.seenSecret=true;if(!w.travel.length){if(doneSeg.freeEnd&&(!['files','printer','bathroom','balcony','garden','shop','colleague','corridor','east','finance','meeting_room','tech','design'].includes(w.target)||w.pendingStation)){w.freePos=doneSeg.freeEnd;w.node=zoneAt(doneSeg.freeEnd[0],doneSeg.freeEnd[1]);}else{w.freePos=null;w.node=w.target;if(w.node==='desk')w.sitting=.5;}if(w.pendingStation){const sid=w.pendingStation;w.pendingStation=null;this.interactStation(sid);}}}else break;}
 if(w.sitting>0&&!w.travel.length){w.sitting=Math.max(0,w.sitting-left);if(w.sitting<EPS)w.sitting=0;}
 const t=this.main();if(t?.kind==='fetch'&&t.picked===t.target&&this.safe()){t.delivered=true;this.complete(t);}}
 checkVisits(){const w=this.s.shift;if(this.s.phase==='overtime'){if(w.t>=w.nextSupervision-EPS){const v={id:'supervision-'+w.supervisionId,checked:false};w.lastSupervision=w.t;if(!this.safe())this.catch(v,this.atDesk()?'desk':'empty','加班监督时仍未恢复工作');else this.log('visit_pass',{id:v.id,overtime:true});w.supervisionId++;w.nextSupervision=w.t+18+Math.floor(this.random()*9);}return;}
 const boss=this.boss(),p=this.position().position,b=boss.position,dx=p[0]-b[0],dy=p[1]-b[1],dist=Math.hypot(dx,dy),inCone=dist>0&&dist<285&&Math.abs(angDiff(Math.atan2(dy,dx),boss.angle))<=Math.PI/4.3;
 const vulnerable=!this.safe()&&!this.official()&&w.node!=='desk'&&(!!w.activity||!w.travel.length||!!w.freePos||!!w.travel[0]?.freeEnd);
 for(const v of w.visits){if(!v.done&&v.locked&&!v.fake&&!v.checked&&w.t>=v.depart&&w.t<v.at){
  if(vulnerable&&inCone&&!occluded(b,p)){if(v.visualAt===null){v.visualAt=w.t;this.tell('总监朝这边看了！快躲到障碍物后或收手！');}if(w.t-v.visualAt>=2-EPS)this.catch(v,'visual',w.activity?'总监当面看见你在'+placeLabel(w.node)+'摸鱼':'总监在'+placeLabel(w.node)+'撞见你离岗闲逛');}
  else if(v.visualAt!==null){if(inCone&&occluded(b,p))this.tell('躲进障碍物视野盲区，避开了总监！');v.visualAt=null;}}
 if(!v.done&&w.t>=v.at-EPS){v.done=true;if(v.fake){this.log('visit_fake',{id:v.id});continue;}if(!v.checked){if(this.safe()||this.official()){v.checked=true;this.suspicion(-5);this.log('visit_pass',{id:v.id,official:this.official()});}else this.catch(v,this.atDesk()?'desk':'empty',this.atDesk()?'总监看见工位摸鱼，收手动作尚未完成':w.sitting>0?'已经回到工位，但还没坐好':w.node==='desk'?'工位空座：检查时你站在工位旁还没坐好':'工位空座：检查时你仍在'+placeLabel(w.node));}if(this.s.modal)return;}}
 }
 eventAllowed(kind){const w=this.s.shift,s=this.s,nextTask=w.tasks.find(t=>t.status==='waiting'),free=(nextTask?.at??w.duration)-w.t;if(w.eventKinds.includes(kind))return false;const pressure=['meeting','video_check','owner_inspection','coworker_task'].includes(kind);if(pressure&&(w.pressureCount>=this.c.content_rules.events.pressure_per_day[s.day-1]||w.visits.some(v=>!v.done&&Math.abs(v.at-w.t)<5)))return false;
 if(kind==='meeting'||kind==='coworker_task')return !this.main()&&free>=40&&!w.visits.some(v=>!v.done&&v.at>w.t&&v.at<w.t+45);
 if(kind==='video_check')return s.day>=3&&this.safe()&&!this.main();if(kind==='owner_inspection')return s.day>=4;if(kind==='comfort')return s.day>=3&&s.hearts<=2&&!s.comfortUsed;if(kind==='lookout')return w.visits.some(v=>!v.locked&&v.at>w.t);return true;}
 maybeEvent(){const s=this.s,w=s.shift;if(w.weekend||s.modal||w.event||s.phase!=='work'||w.eventCount>=this.c.content_rules.events.per_day[s.day-1]||w.t<w.nextEvent-EPS||w.t-w.lastEvent<45)return;const choices=[['afternoon_tea',30],['lookout',25],...(s.day>=2?[['meeting',15]]:[]),...(s.day>=3?[['video_check',10],['comfort',5]]:[]),...(s.day>=4?[['owner_inspection',8],['coworker_task',7]]:[])].filter(([kind])=>this.eventAllowed(kind));
 if(!choices.length){if(w.t-w.eventAttempt>=30){w.eventCount++;w.nextEvent=w.t+45;w.eventAttempt=w.nextEvent;this.log('event_skipped');}return;}let roll=this.random()*choices.reduce((n,c)=>n+c[1],0),kind=choices.at(-1)[0];for(const c of choices){roll-=c[1];if(roll<0){kind=c[0];break;}}w.eventCount++;w.eventKinds.push(kind);w.lastEvent=w.t;w.nextEvent=w.t+65;w.eventAttempt=w.nextEvent;if(['meeting','video_check','owner_inspection','coworker_task'].includes(kind))w.pressureCount++;s.modal={type:'event',kind};s.taskOpen=false;this.log('event_offer',{kind});}
 chooseEvent(accept){const s=this.s,w=s.shift,m=s.modal;if(m?.type!=='event')return;const kind=m.kind;s.modal=null;if(kind==='afternoon_tea'){if(accept){w.event={kind,end:w.t+30};this.move('shop');}else{this.addMood(5,'tea_decline');this.suspicion(-3);}}if(kind==='lookout'&&accept){s.warningExtra=Math.max(5,s.warningExtra);this.tell('小李会为下一条未锁定巡视提前5秒提醒。');}if(kind==='comfort'&&accept){s.hearts=Math.min(5,s.hearts+1);s.comfortUsed=true;this.tell('张姐：慢慢来。生命 +1。');}
 if(kind==='owner_inspection'){this.cutWarning(3,30);this.tell('老板巡楼30秒，下一次尚未锁定的预警可能缩短。');}if(kind==='meeting'){w.event={kind,start:w.t+25,end:w.t+40,phase:'notice'};this.move('colleague');this.tell('25秒后开会，在同事区坐满15秒。');}if(kind==='video_check'){w.event={kind,step:0,end:w.t+2};this.stopActivity();this.tell('客户视频查岗：2秒内切到工作画面！');}if(kind==='coworker_task'&&accept){this.addMood(25,'favor');const next=w.tasks.find(t=>t.status==='waiting'),t=this.makeTask({kind:'math',at:w.t,limit:Math.min(40,(next?.at??w.duration)-w.t)},99,s.day);t.id+='-favor';t.side=true;t.equations=t.equations.slice(0,20);t.answers=15;t.deadline=w.t+t.limit;t.status='active';w.tasks.push(t);s.taskId=t.id;s.taskOpen=this.safe();this.tell('接下5道额外核对，截止前完成。');}this.log('event_choice',{kind,accept});}
 cutWarning(seconds,duration=300){const w=this.s.shift;if(w.cutUsed)return;w.cutUsed=true;w.cut=Math.max(w.cut,seconds);w.cutUntil=w.t+duration;}
 eventAction(){if(!this.playable())return;const w=this.s.shift,e=w.event;if(!e)return;if(e.kind==='afternoon_tea'){if(w.node==='shop'&&!w.travel.length&&w.t<=e.end+EPS){this.addMood(15,'tea_collect');w.event=null;this.tell('领到了下午茶，心情 +15。');}else this.tell('到休息区后再领取。');}if(e.kind==='video_check'){if(!this.safe())return this.fail('先恢复工作姿态。');e.step++;if(e.step===3)this.finishEvent(true);else{e.end=w.t+2;this.tell('切屏 '+e.step+'/3，下一个画面！');}}if(e.kind==='cat_meow')this.finishEvent(true);}
 finishEvent(success){const w=this.s.shift,e=w.event;if(!e)return;w.event=null;if(e.kind==='video_check'){if(success){this.addMood(20,'video');this.suspicion(-10);}else this.loseHeart('客户视频查岗未及时切屏');}if(e.kind==='cat_meow'){if(success)this.addMood(10,'cat');else this.cutWarning(2);}this.log('event_complete',{kind:e.kind,success});}
 tickEvent(){const w=this.s.shift,e=w.event;if(!e)return;if(e.kind==='meeting'){if(w.t>=e.start&&e.phase==='notice'){if(w.node!=='colleague'||w.travel.length){w.event=null;this.loseHeart('临时会议未到场');return;}e.phase='seated';this.stopActivity();this.s.taskOpen=false;}if(w.t>=e.end){w.event=null;this.suspicion(-5);this.tell('会终于开完了。怀疑 −5。');}}else if(w.t>e.end+EPS){if(e.kind==='afternoon_tea'){w.event=null;this.tell('下午茶领取窗口已结束。');}else this.finishEvent(false);}}
 advance(seconds){if(!Number.isFinite(seconds)||seconds<0)throw Error('Invalid elapsed');let left=seconds;while(left>EPS&&this.playable()){const dt=Math.min(.05,left);left-=dt;this.step(dt);}}
 step(dt){const s=this.s,w=s.shift;w.t=+(w.t+dt).toFixed(8);if(s.phase==='work')w.today=Math.floor((Math.min(w.t,w.duration)+EPS)/5)*2;this.tickMovement(dt);if(!this.playable())return;
 if(w.activity){this.addMood(dt*this.rate(),'fishing');w.activityAge+=dt;const period=w.node==='garden'?8:10;if(w.prompt&&w.t>w.prompt.end+EPS){w.quality=Math.max(1,+(w.quality-.1).toFixed(1));w.prompt=null;}if(w.activityAge>=period){w.activityAge-=period;w.prompt={end:w.t+2};}
 if(w.node==='garden'){w.catAge=(w.catAge??0)+dt;if(w.catAge>=15){w.catAge=0;if(!w.catUsed&&s.day>=2&&s.day<=5&&!w.event&&w.pressureCount<1&&w.t-w.lastEvent>=45&&!w.visits.some(v=>!v.done&&Math.abs(v.at-w.t)<5)&&this.random()<.08){w.catUsed=true;w.pressureCount++;w.lastEvent=w.t;w.event={kind:'cat_meow',end:w.t+2};this.tell('年糕叫了！2秒内喂一口。');}}}}
 for(const t of w.tasks){if(t.status==='active'&&w.t>=t.deadline-EPS){if(this.taskComplete(t))this.complete(t);else this.expire(t);if(!this.playable())return;}}
 this.tickEvent();if(!this.playable())return;this.tickChat();this.lockVisits();this.checkVisits();if(!this.playable())return;this.dispatch();if(!this.playable())return;
 if(s.phase==='work'&&w.t>=w.duration-EPS){this.stopActivity();w.event=null;s.taskOpen=false;if(w.tasks.some(t=>t.status==='late')){s.phase='overtime';w.lastSupervision=-999;w.nextSupervision=w.t+18+Math.floor(this.random()*9);this.bringDesk();this.tell('到下班时间了。清空补交清单后就能打卡，补交期间不再计薪。');this.log('overtime_start');}else this.finishDay();return;}this.maybeEvent();}
 settleWage(){const s=this.s,w=s.shift;if(w.settled)return;w.settled=true;s.balance+=Math.max(0,w.today-w.deducted);}
 finishDay(){const s=this.s,w=s.shift;if(!w||w.clockedOut||s.hearts<=0)return;w.clockedOut=true;this.settleWage();let recovered=0,perfect=false;if(w.weekend){if(w.pool)this.addMood(w.pool,'weekend_backlog');}else{perfect=w.records===0;if(perfect)this.addMood(30,'perfect');const gain=Math.min(2,1+Math.floor(w.onTime/3)+(perfect?1:0));recovered=Math.min(gain,5-s.hearts);s.hearts+=recovered;}
 const receipt={type:w.weekend?'weekend_work':'workday',week:s.week,day:s.day,onTime:w.onTime,total:w.tasks.filter(t=>!t.side).length,caught:w.caught,timeouts:w.timeouts,records:w.records,gross:w.today,fees:w.deducted,net:w.today-w.deducted,balance:s.balance,hearts:s.hearts,recovered,perfect,seconds:w.t};s.history.push(receipt);s.phase='day_end';s.taskOpen=false;s.taskId=null;s.modal=null;s.paused=false;this.log('day_end',receipt);if(s.day===5){s.friday=this.weeklyReport();s.meta+=s.friday.points;this.log('friday_snapshot',{ending:s.friday.ending,score:s.friday.score});}}
 drawSkills(){const s=this.s;let pool=SKILLS.filter(c=>!s.skills.includes(c[0])&&(c[0]!=='tea'||s.teaWeek<2));const selected=[];for(let i=0;i<3&&pool.length;i++){let rarity='common';if(i>0){const available=['common','rare','epic'].filter(r=>pool.some(c=>c[2]===r)&&!(r==='epic'&&selected.some(c=>c[2]==='epic'))),weight={common:70,rare:25,epic:5};if(!available.length)break;let x=this.random('skills')*available.reduce((n,r)=>n+weight[r],0);rarity=available.at(-1);for(const r of available){x-=weight[r];if(x<0){rarity=r;break;}}}const cards=pool.filter(c=>c[2]===rarity);if(!cards.length)continue;const card=cards[Math.floor(this.random('skills')*cards.length)];selected.push(card);pool=pool.filter(c=>c[0]!==card[0]);}s.selection=selected.map(c=>c[0]);s.phase='skills';}
 nextDay(){const s=this.s;if(s.phase!=='day_end')return;if(s.day<=4){this.drawSkills();if(!s.selection.length)this.startDay(s.day+1);}else if(s.day===5){s.phase='report';}else{s.weekendDay=s.day+1;s.phase=s.weekendDay>7?'weekend_done':'weekend';}}
 pickSkill(id){const s=this.s;if(s.phase!=='skills'||!s.selection.includes(id)||s.skills.includes(id))return false;s.skills.push(id);if(id==='capacity')s.moodCap=600;s.selection=null;this.log('skill_select',{id});this.startDay(s.day+1);return true;}
 weeklyReport(failed=false){const s=this.s,c=s.stats;let ending='confirmed';if(failed)ending='eliminated';else if(c.onTime>=13&&c.fished>=700&&c.caught<=3&&s.secret&&this.count('leverage')>0)ending='godfather';else if(c.onTime>=16&&c.records<=1&&c.caught<=1)ending='excellent';else if(c.records>=5&&s.hearts<=2)ending='overtime_horse';else if(c.onTime>=12&&c.fished>=450&&c.caught<=3&&s.hearts>=3)ending='backbone';const score=Math.round(c.onTime/17*50+Math.min(1,c.fished/700)*30+Math.max(0,20-c.caught*3)),rank=failed?'—':score>=90?'S':score>=80?'A':score>=65?'B':'C';return{week:s.week,seed:s.seed,ending,score,rank,stats:clone(c),hearts:s.hearts,balance:s.balance,mood:s.mood,secret:s.secret,leverage:this.count('leverage'),skills:[...s.skills],points:Math.floor(c.fished/20)+(failed?0:({S:50,A:30,B:20,C:10})[rank])};}
 enterWeekend(){if(this.s.phase!=='report')return;this.s.phase='weekend';this.s.weekendDay=6;this.s.taskOpen=false;}
 chooseWeekend(id,key){const s=this.s,expected='w'+s.week+'d'+s.weekendDay;if(s.phase!=='weekend'||(key&&key!==expected))return false;const day=s.weekendDay,choices=this.c.weekend.outings;if(id==='work'){this.startDay(day);return true;}let cost=0,gain=1,outcome=null;if(id==='home'){let x=this.random('weekend')*100;for(const item of this.c.weekend.home.outcomes){x-=item.weight;if(x<0){outcome=item.id;cost=item.spend==='all'?s.balance:Math.min(s.balance,item.yuan);break;}}}else{const item=choices.find(c=>c.id===id);if(!item)return false;if(s.balance<item.yuan)return this.fail('工资余额不足，今天还可以重新选择。');cost=item.yuan;gain=item.heart_gain;}
 const before=s.hearts;gain=Math.min(gain,5-s.hearts);s.hearts+=gain;s.balance-=cost;s.day=day;const receipt={type:'weekend',week:s.week,day,id,cost,gain,before,after:s.hearts,balance:s.balance,outcome,key:expected};s.history.push(receipt);s.phase='weekend_receipt';s.modal=null;this.log('weekend_choice',receipt);return true;}
 nextWeekend(){if(this.s.phase!=='weekend_receipt')return;this.s.weekendDay++;this.s.phase=this.s.weekendDay>7?'weekend_done':'weekend';}
 continueWeek(){const s=this.s;if(s.phase!=='weekend_done'||s.hearts<=0)return false;s.archives.push({friday:clone(s.friday),weekend:s.history.filter(r=>r.week===s.week&&r.day>=6)});s.week++;s.skills=[];s.skillUses={};s.inventory=[];s.moodCap=500;s.teaWeek=0;s.leverageWeek=0;s.secret=false;s.comfortUsed=false;s.friday=null;s.stats={onTime:0,fished:0,caught:0,timeouts:0,records:0,grossMood:0,overflow:0};this.startDay(1);return true;}
 die(reason){const s=this.s;this.settleWage();s.phase='dead';s.modal=null;s.taskOpen=false;this.stopActivity();if(s.day<=5){s.friday=this.weeklyReport(true);s.meta+=s.friday.points;}s.deathReason=reason;this.log('run_end',{reason,weekend:s.day>5});}
 pause(){if(['work','overtime'].includes(this.s.phase))this.s.paused=true;}
 resume(){this.s.paused=false;}
 serialize(){return JSON.stringify({schema:VERSION,config:this.c.version,state:this.s});}
 restore(text){const v=JSON.parse(text);if(v.schema!==VERSION||v.config!==this.c.version||v.state?.version!==VERSION)throw Error('存档版本不同，请导出旧档后重新开始。');const s=v.state,bad=()=>{throw Error('存档内容损坏。');};if(!Number.isInteger(s.hearts)||s.hearts<0||s.hearts>5||!Number.isFinite(s.mood)||s.mood<0||!Number.isSafeInteger(s.balance)||s.balance<0||!Number.isInteger(s.day)||s.day<1||s.day>7||!Number.isInteger(s.week)||s.week<1||!Array.isArray(s.inventory)||s.inventory.length>6||!s.rng||!Array.isArray(s.history)||!Array.isArray(s.logs)||!Array.isArray(s.skills)||!s.stats||!['intro','work','overtime','day_end','skills','report','weekend','weekend_receipt','weekend_done','dead'].includes(s.phase))bad();for(const key of ['env','tasks','skills','rebut','weekend'])if(!Number.isInteger(s.rng[key])||s.rng[key]<0||s.rng[key]>4294967295)bad();for(const i of s.inventory)if(!ITEMS[i.id]||!Number.isFinite(i.readyAt))bad();if(['work','overtime','day_end'].includes(s.phase)&&!s.shift)bad();if(s.shift){const w=s.shift;if(!Number.isFinite(w.t)||w.t<0||!Array.isArray(w.tasks)||!Array.isArray(w.visits)||!Array.isArray(w.travel)||!NODES[w.node]||!Number.isFinite(w.today)||!Number.isFinite(w.deducted))bad();for(const t of w.tasks)if(!TITLES[t.kind]||!['waiting','active','late','done','made_up'].includes(t.status))bad();}this.s=clone(s);return this.s;}
}
const api={Engine,VERSION,WORLD_W,WORLD_H,PLACES,ZONE_NAMES,placeLabel,NODES,STATIONS,EXCUSES,excusesFor,EDGES,WALLS,VISION_WALLS,COVER_RECTS,VISION_SEGS,NAV_FLOOR,NAV_BLOCK,NAV_CARVE,NAV_GRID,BOSS_ROUTES,isWalkable,findPath,chainPath,zoneAt,pathLength,occluded,firstBlocker,visionPolygon,ITEMS,SKILLS,ENDINGS,TITLES,makeVisits,shortest,along,hash};if(typeof module==='object'&&module.exports)module.exports=api;else root.OfficeGame=api;
})(globalThis);
