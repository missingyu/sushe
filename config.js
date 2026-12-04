// 原始全景像素坐标；集中校准。底图1774×887，中心为10347。
window.SCENE={width:1774,height:887,panorama:'明亮的走廊交汇大厅.png',routes:[
{id:'main',name:'主逃生路线',direction:'右侧通道',stairCandidate:'61号附近（现场对应关系待核实）',continuation:{status:'ready',manifest:'team/main-route/integrated-scenes.json',entry:'main-route'},condition:'主通道畅通，且现场指示允许安全通行',status:'待现场核实',mapPoints:{full:[[1156,937],[1156,890],[888,886],[888,582],[835,582]],detail:[[1147,938],[1147,882],[826,877],[826,510],[760,510]]},color:0x22ef9d,panoramaPoints:[[489,745],[491,690],[493,635],[495,580],[497,535],[498,500],[498,473]]},
{id:'backup',name:'备用逃生路线',direction:'左侧通道',stairCandidate:'40号附近（现场对应关系待核实）',continuation:{status:'ready',entry:'scene03'},condition:'主通道受阻，且备用通道经判断安全可用',status:'待现场核实',mapPoints:{full:[[1156,937],[1156,890],[1430,896],[1430,852]],detail:[[1147,938],[1147,882],[1476,888],[1476,827]]},color:0xffbd42,panoramaPoints:[[1328,745],[1333,690],[1335,635],[1334,580],[1330,535],[1327,500],[1326,473]]}],hotspots:[
{id:'alarm',title:'声光报警器',icon:'◉',point:[362,328],image:'assets/alarm.jpg'},
{id:'hydrant',title:'消防栓',icon:'⊕',point:[433,438],image:'assets/hydrant.jpg'},
{id:'exit',title:'疏散指示标识',icon:'➜',point:[545,481],image:'assets/exit.jpg'}]};
window.RouteState={selected:null,scenario:null,step:-1,select(id){if(!SCENE.routes.some(r=>r.id===id))return;this.selected=id;this.scenario=id==='main'?'clear':'blocked';this.step=-1;window.dispatchEvent(new CustomEvent('route-change',{detail:{id}}));},setStep(step){this.step=step;window.dispatchEvent(new Event('map-position-change'));}};
window.SCENE.maps=[{id:'full',file:'3F_evacuation_plan_web.jpg',w:1686,h:1115,start:[1156,937]},{id:'detail',file:'3F_evacuation_plan_detail_zoom.jpg',w:1572,h:1014,start:[1147,938]}];

// 方位与出口按现有实拍楼层图读取；不表示相机朝向已与地理北向标定。
SCENE.floorNavigation = {
  floor: 3,
  north: { degrees: 0, source: '原3F疏散图的N方向标', panoramaCalibrated: false },
  exits: [
    {
      id: 'stairs-near-13', name: '13号房附近楼梯间出口', location: '上方横向走廊末端',
      points: { full: [1407, 286], detail: [1447, 157] },
      bounds: { full: [1384, 252, 44, 70], detail: [1420, 116, 54, 82] },
      labels: { full: [1407, 235, 'middle'], detail: [1447, 100, 'middle'] }
    },
    {
      id: 'stairs-near-61', name: '61号房附近楼梯间出口', location: '中间竖向走廊',
      points: { full: [832, 579], detail: [758, 509] },
      bounds: { full: [788, 558, 90, 44], detail: [705, 484, 105, 50] },
      labels: { full: [775, 582, 'end'], detail: [693, 512, 'end'] }
    },
    {
      id: 'stairs-near-40', name: '40号房附近楼梯间出口', location: '下方横向走廊末端',
      points: { full: [1430, 842], detail: [1475, 825] },
      bounds: { full: [1409, 805, 44, 75], detail: [1447, 781, 55, 89] },
      labels: { full: [1430, 787, 'middle'], detail: [1475, 765, 'middle'] }
    }
  ]
};

SCENE.outdoor={id:'scene05',name:'室外疏散模块',manifest:'team/campus/scenes.json',entry:'campus-1',mainEntry:'campus-2',backupEntry:'campus-1',status:'路线及集合位置待现场核实'};
SCENE.reportStation={id:'scene06-report-station',name:'人员报告台',entryNode:'team/report-station/index.html',endState:'member-module-final',assetPaths:['team/report-station/assets/'],status:'已接入，保留成员原始交互'};

SCENE.backupInterior={id:'scene04',manifest:'team/backup-route/scenes.json',entryStatus:'user-confirmed',exitStatus:'demo-link-unverified-physical-connection',map:'team/backup-route/Dorm_Safety_Route/assets/3f-plan.jpg',ambience:'team/backup-route/Dorm_Safety_Route/assets/ambience.wav'};

SCENE.thirdInterior={manifest:'team/third-route/scenes.json',junction:'中间通道继续至上方电梯厅后右转',outdoorEntry:'campus-2'};
SCENE.routes.push({id:'third',name:'最远备用路线',priority:3,color:0xc6a0ff,condition:'主路线和备用路线均受阻，且第三方向安全可通行',status:'场景导览',panoramaPoints:SCENE.routes[0].panoramaPoints,mapPoints:{full:[[1156,937],[1156,890],[888,886],[888,286],[1407,286]],detail:[[1147,938],[1147,882],[826,877],[826,157],[1447,157]]}});

// 新地图使用下方平面部分承载精确标记，上方立体部分完整保留。
SCENE.maps=[{id:'full',file:'3F_spatial_plan.png',w:1536,h:1024,start:[853,990]},{id:'detail',file:'3F_spatial_plan.png',w:1536,h:1024,start:[853,990]}];
const spatialPaths={main:[[853,990],[853,969],[551,969],[551,856],[484,856]],backup:[[853,990],[853,969],[1205,969],[1205,942]],third:[[853,990],[853,969],[551,969],[551,731],[1185,731],[1185,702]]};
SCENE.routes.forEach(r=>r.mapPoints={full:spatialPaths[r.id],detail:spatialPaths[r.id]});
SCENE.floorNavigation.exits.forEach((e,i)=>{const points=[[1185,702],[458,856],[1190,942]][i];const bounds=[[1163,678,47,43],[424,846,70,21],[1167,932,48,35]][i];e.points={full:points,detail:points};e.bounds={full:bounds,detail:bounds};e.labels={full:[points[0],points[1]-28,'middle'],detail:[points[0],points[1]-28,'middle']};});
