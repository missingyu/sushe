// 原始全景像素坐标；集中校准。底图1774×887，中心为10347。
window.SCENE={width:1774,height:887,panorama:'明亮的走廊交汇大厅.png',routes:[
{id:'main',name:'主逃生路线',direction:'右侧通道',stairCandidate:'61号附近（现场对应关系待核实）',continuation:{status:'ready',manifest:'team/main-route/integrated-scenes.json',entry:'main-route'},condition:'主通道畅通，且现场指示允许安全通行',status:'待现场核实',mapPoints:{full:[[1156,937],[1156,890],[888,886],[888,582],[835,582]],detail:[[1147,938],[1147,882],[826,877],[826,510],[760,510]]},color:0x22ef9d,panoramaPoints:[[489,745],[491,690],[493,635],[495,580],[497,535],[498,500],[498,473]]},
{id:'backup',name:'备用逃生路线',direction:'左侧通道',stairCandidate:'40号附近（现场对应关系待核实）',continuation:{status:'ready',entry:'scene03'},condition:'主通道受阻，且备用通道经判断安全可用',status:'待现场核实',mapPoints:{full:[[1156,937],[1156,890],[1430,896],[1430,852]],detail:[[1147,938],[1147,882],[1476,888],[1476,827]]},color:0xffbd42,panoramaPoints:[[1328,745],[1333,690],[1335,635],[1334,580],[1330,535],[1327,500],[1326,473]]}],hotspots:[
{id:'alarm',title:'声光报警器',icon:'◉',point:[362,328],image:'assets/alarm.jpg'},
{id:'hydrant',title:'消防栓',icon:'⊕',point:[433,438],image:'assets/hydrant.jpg'},
{id:'exit',title:'疏散指示标识',icon:'➜',point:[545,481],image:'assets/exit.jpg'}]};
window.RouteState={selected:null,scenario:null,step:-1,select(id){if(!SCENE.routes.some(r=>r.id===id))return;this.selected=id;this.scenario=id==='main'?'clear':'blocked';this.step=-1;window.dispatchEvent(new CustomEvent('route-change',{detail:{id}}));},setStep(step){this.step=step;window.dispatchEvent(new Event('map-position-change'));}};
window.SCENE.maps=[{id:'full',file:'3F_evacuation_plan_web.jpg',w:1686,h:1115,start:[1156,937]},{id:'detail',file:'3F_evacuation_plan_detail_zoom.jpg',w:1572,h:1014,start:[1147,938]}];

SCENE.outdoor={id:'scene05',name:'室外疏散模块',manifest:'team/campus/scenes.json',entry:'campus-1',mainEntry:'campus-2',backupEntry:'campus-1',status:'路线及集合位置待现场核实'};
SCENE.reportStation={id:'scene06-report-station',name:'人员报告台',entryNode:'team/report-station/index.html',endState:'member-module-final',assetPaths:['team/report-station/assets/'],status:'已接入，保留成员原始交互'};

SCENE.backupInterior={id:'scene04',manifest:'team/backup-route/scenes.json',entryStatus:'user-confirmed',exitStatus:'demo-link-unverified-physical-connection',map:'team/backup-route/Dorm_Safety_Route/assets/3f-plan.jpg',ambience:'team/backup-route/Dorm_Safety_Route/assets/ambience.wav'};
