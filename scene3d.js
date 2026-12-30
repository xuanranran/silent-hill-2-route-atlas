'use strict';
// Floor-only packets. The paper view does not request these or own a GL context.
window.SceneAtlas=(()=>{
 const pending=new Map(),cache=new Map();
 const version='624';
// A room visit uses the street index for navigation, but needs no outdoor
// textures. Load the shared ground field only when rendering that district.
const datasets=new Map(),jobs=new Map();
function terrainFile(region){
 return new Promise((resolve,reject)=>{
  const node=document.createElement('script');
  let done=false;
  function finish(ok){
   if(done)return;
   done=true;clearTimeout(timer);node.remove();node.onerror=node.onload=null;
   const data=window.Valleys?.[region]?.packed;
   if(ok&&typeof data==='string'&&data.length<=9000000)resolve(data);
   else reject(fail())
  }
  const timer=setTimeout(()=>finish(false),36000);
  node.async=true;node.onload=()=>finish(true);node.onerror=()=>finish(false);
  node.src='assets/world/'+region+'-terrain.js?v='+version;
  document.head.append(node)
 })
}
function needGround(world,id){
 if(!world)return;
 const entry=Object.entries(window.Valleys||{}).find(([,info])=>info.patches.some(([name])=>name===id));
 if(!entry||!entry[1].layer)throw fail();
 const [region,field]=entry;
 if(datasets.has(region))return;
 if(jobs.has(region))return jobs.get(region);
 const current=(async()=>{
  const {header,count}=field.layer,[x,y,unit,w,h]=header;
  if(!['day','night'].includes(region)||w>4096||h>4096||w*h>8400000||w<=0||h<=0||unit<=0||!Number.isInteger(count)||count<0||count>100000)throw fail();
  const packed=await terrainFile(region);
  delete field.packed;
  const bytes=await inflate([w*h,count],packed,2);
  const start=w*h*4,raw=new Uint8Array(bytes,0,start);
  const plants=new Int32Array(bytes,start,count*10);
  field.plants=Array.from({length:count},(_,i)=>Array.from(plants.subarray(i*10,i*10+10)));
  datasets.set(region,{raw,w,h,map:[x-unit*.5,y-unit*.5,1/(w*unit),1/(h*unit)]})
 })().finally(()=>jobs.delete(region));
 jobs.set(region,current);return current
}

 const vertex=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 point;
 layout(location=1) in vec2 kind;
 layout(location=2) in vec4 rootPoint;
 layout(location=3) in vec4 aspect;
 layout(location=4) in vec2 lean;
 uniform bool planting;\n uniform float mapScale; uniform vec2 displayBand; uniform bool fineAxis;
 uniform highp vec2 vessel;
 uniform vec4 orbit;
 uniform vec4 lens;
 uniform vec4 ground;
 uniform vec2 baseXY;
 uniform float heightFactor;
 uniform float wallStage;
 uniform float depthShift;
 uniform vec4 sunBox;
 uniform highp int treeMode;
 out float canopyRise;
 uniform highp sampler2D pathField;
 flat out float plantFade;
 uniform bool world;
 uniform int openGate;
 uniform int upper;
 uniform int alley;
 out float viewHeight;
 out vec3 p;
 out vec2 uv;
 flat out int m;
 out highp vec3 measured;
 out highp float trimPlane;
 flat out float seed;
 void main(){
   vec3 q=point;
   m=int(kind.x+.5);seed=kind.y/255.;
   bool hiddenPart=(m==74&&alley==1)||(m==75&&alley!=1);
   canopyRise=-1.;plantFade=(!world&&((m==68&&kind.y>0.)||(m==28&&kind.y>=1.&&kind.y<=15.)))?-1.:0.;

   measured=vec3(0.);

   trimPlane=-1.;
   if(m>=300){
    if(!world&&heightFactor<.99){
     if(m==302)trimPlane=q.z-heightFactor*320.+.8;
     else q.z=min(q.z,heightFactor*320.-.75);
    }

    int pix=int(kind.y+.5);
    measured=vec3(float((pix>>11)&31)/31.,float((pix>>5)&63)/63.,float(pix&31)/31.);
    if(m==301)measured=mix(measured,vec3(.325,.46,.47),.64);

    m=(m==301?201:m==302?202:200);seed=0.;
   }else if(m>=128){
    int code=m-128;
    if(!world)q*=fineAxis?.125:.5;
   if(vessel.x!=0.||vessel.y!=0.)q.xy+=vessel;
    if(!world&&code>=64&&code<96&&heightFactor<.99)trimPlane=q.z-heightFactor*320.+.85;
    if(code>=96)hiddenPart=hiddenPart||(code<112?openGate==2:openGate!=2);

    int mixword=int(kind.y+.5);
    int rc=code<64?((code>>1)&31):code<96?((code>>1)&15):(code&15);
    int gc=code<96?(((code&1)<<4)+(mixword>>4)):(mixword>>4);
    measured=vec3(float(rc)/(code<64?31.:15.),float(gc)/(code<96?31.:15.),float(mixword&15)/15.);

    seed=0.;m=(code>=64&&code<96)?203:200;
   }
   if(planting){
    float radius=aspect.x;
    vec2 along=aspect.yz,across=vec2(-along.y,along.x);
    vec2 offset=(point.x*along+point.y*across)*radius+lean*point.z;
    float rise=point.z*rootPoint.w;
    canopyRise=max(0.,rise);
    seed=clamp((aspect.w*.64+kind.y*.52-24.)/255.,.02,.996);
    #ifndef LIGHT_PASS
    if(treeMode==0&&rootPoint.w>105.){
     // Test the crown as a whole: the path should not look like a trench
     // cut through a tree. Ground and leaf locations are constant in full mode.
     vec3 mid=rootPoint.xyz+vec3(lean*.66,rootPoint.w*.66);
     vec2 sh0=vec2(dot(mid.xy,orbit.xy),dot(mid.xy,vec2(-orbit.y,orbit.x))*orbit.z-mid.z*orbit.w);
     vec2 place=(lens.xy+lens.zw*sh0)*vec2(.5,-.5)+.5;
     vec2 stem=place+vec2(0.,-lens.w*rootPoint.w*.174*orbit.w);
     float a=textureLod(pathField,place,0.).a;
     float b=textureLod(pathField,stem,0.).a;
     plantFade=smoothstep(.023,.597,max(a,b*.88));
     // Test the entire screen-space trunk-to-crown segment. The centre
     // sample alone misses a wide tree that leans across the foreground.
     float close=smoothstep(.045,.20,mapScale);
     if(close>0.){
      vec2 low=vec2(dot(rootPoint.xy,orbit.xy),dot(rootPoint.xy,vec2(-orbit.y,orbit.x))*orbit.z-rootPoint.z*orbit.w);
      vec2 clip=lens.xy+lens.zw*low;
      vec2 top=clip+vec2(0.,-lens.w*rootPoint.w*orbit.w);
      vec2 delta=top-clip;
      float u=clamp(-dot(clip,delta)/max(1.e-5,dot(delta,delta)),0.,1.);
      float gap=length(clip+u*delta)-min(.8,radius*lens.z*.94);
      float clearCentre=(1.-smoothstep(.39,.90,gap))*close;
      plantFade=max(plantFade,clearCentre);
      if(clearCentre>.97)hiddenPart=true;
     }
     offset*=1.-.675*plantFade;
     rise*=1.-.51*plantFade;
    }
    #endif
    if(treeMode==2&&rise>0.)rise*=.30;
    if(treeMode==3){
     if(m!=95)hiddenPart=true;
     else rise=min(80.,rise);
    }
    q=rootPoint.xyz+vec3(offset,rise);
   }
   if(!world&&m==28&&kind.y>=1.&&kind.y<=15.){
    if(openGate==2)hiddenPart=true;
    int part=int(kind.y+.5);
    m=part>=7?49:part==5?16:11;
    if(part>=7)seed=float(45+((part*59)%112))/255.;
    else seed=float(part==1?48:part==2?68:part==3?52:part==4?74:part==5?153:72)/255.;
   }
   if(!world&&m==68&&kind.y>=10.){
    int detail=int(kind.y+.5);
    if(detail>=30){
     if(detail!=38&&heightFactor<.99&&q.z>8.)q.z=min(q.z,320.*heightFactor);
     if((detail==38||detail==42||detail==43)&&heightFactor<.99)hiddenPart=true;
     m=detail==32?11:detail==41?49:detail==39||detail==43?73:detail==35?16:detail==37?41:16;
     seed=float(detail==30?194:detail==31?203:detail==32?70:detail==33?195:detail==34?199:detail==35?154:detail==36?197:detail==37?25:detail==38?196:detail==41?83:detail==42?200:156)/255.;
    }
    if(detail<30){
     if(heightFactor<.99)q.z*=.47+.49*heightFactor;
     m=detail==10||detail==11?11:detail==14||detail==15?41:detail==20?49:16;
     seed=float(detail==10?72:detail==11?69:detail==12?155:detail==13?74:detail==14?28:detail==15?25:detail==16?200:detail==17?198:detail==18?195:detail==20?100:detail==22?37:detail==23?35:70)/255.;
    }
   }
   if(!world&&m==68&&kind.y>0.5&&kind.y<10.){
    float layer=kind.y;
    float above=layer<1.5?0.:layer<2.5?2.:layer<3.5?1.:layer<4.5?3.:layer<5.5?5.:6.;
    if(heightFactor<.99&&q.z>2.5)q.z=min(q.z,heightFactor*320.+above);
   }
   if(!world&&m==29&&(heightFactor<.99||orbit.z>.955))hiddenPart=true;
   if(m>=80&&m<92){
    int level=(m-80)/6+1,part=(m-80)%6;
    hiddenPart=hiddenPart||upper!=level;
    m=part==0?13:part==1?62:part==2?30:part==3?32:part==4?9:17;
   }else if(world){
    // Joined shop walls use street-relative height. Keep the vertex's
    // support height through both colour and shadow passes. The 5 trim
    // categories are multiplexed only on measured rooms inside city tiles.
    if(m==72){m=29;hiddenPart=heightFactor<.99||orbit.z>.955;}
    if(kind.y>=1.&&kind.y<=206.&&((m>=25&&m<=32)||(m>=37&&m<=39)||m==50||m==51||m==57)){
     float surface=(kind.y-128.)*5.;
     if(heightFactor<.99)q.z=min(q.z,surface+heightFactor*320.);
     if(m>=25&&m<=29){seed=float(m-25+208)/255.;m=32;}
     else if(m==32||(m>=37&&m<=39))seed=0.;
    }
   }else if(m>=25&&m<=27){
    if(heightFactor<.99)q.z=min(q.z,heightFactor*320.);
   }else if(((m>=29&&m<40)||m==50||m==51)&&q.z>0.){
    if(heightFactor<.99)q.z=min(q.z,heightFactor*320.);
   }
   // Measured furniture, appliances and supplies keep their own height
   // regardless of dye, wall cut or camera pitch. Only vegetation is
   // lowered at the dedicated cut, never a fixture sharing its colour.
   else if((m==52||m==53)&&q.z>0.&&seed>0.&&heightFactor<.30)q.z*=min(1.,.16+heightFactor*2.8);
   // Both sides of a shared stair use the same storey boundary.
   // Clip before compositing so the floor behind it is never painted twice.
   if(!world&&displayBand.y>displayBand.x){
    float lo=m==13?min(displayBand.x,-55.):displayBand.x;
    trimPlane=max(trimPlane,max(lo-q.z,q.z-displayBand.y));
   }
   viewHeight=world&&m==93?seed:q.z;
   p=vec3(q.xy+baseXY,q.z);uv=(q.xy-ground.xy)/ground.zw;
   float x=dot(q.xy,orbit.xy),y=dot(q.xy,vec2(-orbit.y,orbit.x));
   float front=y*orbit.w+q.z*orbit.z;
   gl_Position=vec4(lens.xy+vec2(x,y*orbit.z-q.z*orbit.w)*lens.zw,-(front+depthShift+(m==203?.46:0.))/(world?122880.:34000.),1.);
   #ifdef LIGHT_PASS
   vec2 sunPoint=(p.xy+vec2(.54,.41)*q.z-sunBox.xy)/sunBox.z;
   gl_Position=vec4(sunPoint,-q.z/17000.,1.);
   if(m==54||m==38||m==20||m==45||m==46||m==17||m==19||m==26||m==13)hiddenPart=true;
   #endif
   if(hiddenPart||(m==42&&openGate==1)||(m==43&&openGate==2)||(wallStage>=2.&&m>=33&&m<=34)||(wallStage>=3.&&m>=35&&m<=36))gl_Position=vec4(-2.5,-2.5,-2.,1.);
 }`;
 const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec3 p;
in vec2 uv;
flat in int m;
 in highp vec3 measured;
 in highp float trimPlane;
flat in float seed;
uniform vec4 orbit;
uniform sampler2D shadow;
uniform highp sampler2D pathField;
uniform sampler2D grain;
uniform sampler2D pigments;
uniform sampler2D survey;
uniform sampler2D exterior;
uniform bool hasWorld;
uniform vec4 groundMap;
uniform highp sampler2DShadow sunDepth;
uniform vec4 sunBox;
uniform vec4 ground;
uniform vec2 baseXY;
uniform bool receives;
uniform bool automatic;
uniform bool world;
uniform bool hasSurvey;
uniform vec2 viewport;
uniform vec4 inspectArea;
uniform highp int treeMode;
in float canopyRise;
flat in float plantFade;
in float viewHeight;
uniform float opacity;
uniform float light;
uniform int setting;
uniform int street;
out vec4 color;
const vec2 drift=vec2(.54,.41);
const vec3 sunny=vec3(-.447,-.340,.827);
const vec3 wood=vec3(.62,.405,.25);
const vec3 metal=vec3(.344,.394,.401);
const vec3 brass=vec3(.778,.557,.296);
const vec3 pine=vec3(.209,.357,.301);
const vec3 jade=vec3(.301,.460,.443);
float scale;
vec4 variation;
vec4 brush;
vec4 geography;
vec3 n;
vec2 tile;
float up;
float ao;
float sunlit;
bool outdoors;
bool other;
float detail(float stepWidth){return 1.-smoothstep(.106,.62,scale/stepWidth);}
float sunAmount(){
 if(!receives)return 1.;
 vec3 pt=p+n*max(.65,sunBox.w*.82);
 vec2 xy=(pt.xy+drift*pt.z-sunBox.xy)*(.5/sunBox.z)+.5;
 float depth=.5-(pt.z+max(.67,sunBox.w*.36))/34000.;
 float bound=max(abs(xy.x-.5),abs(xy.y-.5));
 if(bound>.499)return 1.;
 vec2 step0=vec2(.5*sunBox.w/sunBox.z);
 // Four bilinear depth comparisons with physical penumbra, no time-varying jitter.
 float r=mix(1.32,1.41,float(outdoors));
 vec2 q=r*step0;
 float z=texture(sunDepth,vec3(xy+vec2(-.74,.29)*q,depth))+
         texture(sunDepth,vec3(xy+vec2(.29,.74)*q,depth))+
         texture(sunDepth,vec3(xy+vec2(.74,-.29)*q,depth))+
         texture(sunDepth,vec3(xy+vec2(-.29,-.74)*q,depth));
 return mix(.25*z,1.,smoothstep(.452,.497,bound));
}
vec3 groundColor(vec4 field){
 // Single continuous terrain in world units, including unmapped outskirts.
 vec4 broad=texture(grain,(p.xy+vec2(variation.r*91.,variation.g*85.))/44520.);
 vec4 moss=texture(grain,mat2(.737,-.676,.676,.737)*p.xy/4870.);
 vec3 grass=mix(vec3(.224,.32,.278),vec3(.457,.488,.349),smoothstep(.22,.88,broad.r*.69+moss.r*.31));
 float soil=smoothstep(.46,.85,broad.g*.41+moss.g*.28+variation.r*.31);
 grass=mix(grass,vec3(.539,.472,.35),soil*.53);
 grass*=.941+variation.g*.10+.07*(moss.b-.5)+.061*variation.a;
 float rock=smoothstep(.09,.70,1.-up)*detail(310.);
 grass=mix(grass,vec3(.456,.438,.369)*(.812+.324*moss.g),rock);
 return grass;
}
vec3 asphalt(vec2 at){
 vec4 rough=texture(grain,at*.00124);
 vec3 tar=mix(vec3(.27,.304,.309),vec3(.374,.393,.39),rough.r);
 tar*=.952+.109*variation.b+.052*(variation.a-.5);
 float tarWear=smoothstep(.52,.77,rough.g+variation.r*.14);
 tar=mix(tar,vec3(.241,.281,.285),.18*tarWear);
 float mark=abs(rough.g+.23*rough.r+.03*variation.b-.5);
 tar*=1.-.073*(1.-smoothstep(.003,.022,mark))*detail(49.);
 return tar;
}
uniform highp sampler2D chart;
uniform highp sampler2DArray patterns;
vec3 assembly(vec4 field){
 int code=m;
 bool floorFace=(m==60||m==62||m==40||m==28||m==18||m==0||m==61||m==116);
 bool hospital=setting==2||setting==3;
 bool inset=m==116;
 bool tree=m==96||m==113||m==97;
 bool pane=m==38||m==107||m==20||m==112;
 int byte0=int(seed*255.+.5);
 bool outside=world&&(m==114||m==115||m==92||m==102||m==103||m==126||m==99);
 float height=world&&byte0>0?p.z-(float(byte0)-128.)*5.:p.z;
 bool wall=m==30||m==31||m==50||m==51||m==57;
 bool floorClear=street>0&&m==61&&byte0>=221;
 int surface=inset?(byte0%32):int(field.b*255.+.5);
 if(floorFace){
  if(surface<1||surface>19)surface=setting==0||setting==1||setting==9||setting==10?1:(setting==6||setting==4||setting==8)?6:4;
  if(floorClear)surface=byte0==221?6:16;
  code=128+surface;
  if(hospital&&surface==4)code=146;
  if(hospital&&surface==6)code=148;
  if(hospital&&surface==5)code=162;
  if(setting==4&&surface==5)code=147;
  if(surface==18)code=164;
  if(surface==19)code=150;
 }
 if(wall){
  code=height>77.?151:152;
  if(hospital)code=height>77.?154:153;
  if(setting==4)code=149;
 }
 if(m==32){
  code=hospital||setting==4?156:155;
  if(byte0==208||byte0==209||byte0==212)code=157;
  if(byte0==210)code=hospital||setting==4?29:158;
  if(byte0==211)code=159;
 }
 if(outside)code=150;
 if(!world&&m==68&&byte0>=1)code=68;

 vec4 base=texelFetch(chart,ivec2(code,0),0);
 vec4 end=texelFetch(chart,ivec2(code,1),0);
 vec4 meta=texelFetch(chart,ivec2(code,2),0);
 vec3 realTint=texelFetch(pigments,ivec2(byte0,0),0).rgb;
 float t=tree?clamp(seed*.235+up*.219+variation.g*.23+variation.r*.449,.0,1.):seed;
 vec3 diffuse=mix(mix(base.rgb,end.rgb,t),realTint,base.a);
 vec2 coords=tile;
 if(code==130||code==152)coords=tile.yx;
 if(code==131)coords=vec2(tile.x-tile.y,tile.x+tile.y)*.70710678;
 if(code==67||code==70||code==66)coords=abs(n.x)>abs(n.y)?p.yx:p.xy;
 // Use the world-space derivative. Neither changing the finish nor crossing
 // geometry packets can cause mip gradients to bleed across a wall seam.
 float footprint=scale*1.25;
 vec4 motif=textureGrad(patterns,vec3(coords*meta.xy,meta.z),vec2(meta.x*footprint,0.),vec2(0.,meta.y*footprint));
 float relief=dot(motif.ba-vec2(.5),vec2(.59,.47))*(.35+.65*sunlit);
 diffuse*=motif.r*(255./180.)*(1.+relief*.61);
 diffuse*=1.+end.a*(variation.g-.5)+.063*(variation.a-.5)+.076*(brush.r-.51);
 float mask=motif.g;
 if(meta.z==8.)diffuse+=vec3(.107,.104,.093)*mask;
 if(code==66)diffuse=mix(diffuse,vec3(.782,.739,.619),mask*.81);
 if(floorFace){
  int castID=inset?byte0/32:int(field.g*255.+.5);
  if(castID>0&&castID<8){
   vec3 sampled=texelFetch(chart,ivec2(170+castID,0),0).rgb;
   diffuse*=1.+.47*(sampled-vec3(.502));
  }
  float check=surface==5?.439:surface==4?.24:.0;
  if(hospital||setting==4)check=.139;
  if(meta.z==4.)diffuse*=1.-vec3(.419,.29,.255)*mask*check;
  if(!inset&&(surface==4||surface==5||surface==7||surface==8||surface==12)){
   float d=field.a;
   diffuse*=1.-.193*(1.-smoothstep(.019,.052,abs(d-.23)))+.092*(1.-smoothstep(.012,.032,abs(d-.298)));
   if(surface==7||surface==8){
    float border=(1.-smoothstep(.032,.081,abs(d-.14)))*detail(136.);
    diffuse=mix(diffuse,diffuse*vec3(1.35,1.42,1.39),border*.7);
   }
  }
 }
 if(code==69||code==105||code==2){
  float dust=smoothstep(.38,.83,brush.r*.49+variation.r*.44+.203*variation.g);
  diffuse*=1.028-.157*dust+.087*(variation.b-.5);
 }
 if(wall){
  float belt=1.-smoothstep(1.1,3.5,abs(height-77.));
  diffuse=mix(diffuse,vec3(.49,.36,.239),.77*belt);
  diffuse*=.918+.088*smoothstep(.0,21.,height);
 }
 if(pane){
  vec3 skyTint=vec3(.298,.416,.455)+.038*sin((tile.y-tile.x*.37)*.038)+.16*(brush.g-.5)+.05*up;
  diffuse=mix(diffuse,skyTint,.496);
 }
 if(m==65||m==16){
  float rusty=smoothstep(.58,.81,variation.r+.08*brush.g+.066*variation.b);
  diffuse=mix(diffuse,diffuse*vec3(1.18,.888,.79),rusty*.41);
 }
 if(outside||m==54||m==93||m==98||m==122||m==125||code==142||code==164||m==45||m==46){
  vec3 grass=groundColor(geography);
  vec3 tar=asphalt(p.xy);
  if(world&&setting==3){
   // An ash-covered verge on the second visit. The calibrated asphalt, window,
   // brick and kerb colours do not switch just because a district changed.
   grass=mix(vec3(.222,.262,.248),vec3(.407,.389,.349),.34*brush.r+.53*texture(grain,p.xy/24980.).r+variation.r*.18);
   grass*=.92+.159*variation.g;
   tar*=vec3(.829,.846,.886);
  }
  float grit=variation.b-.52;
  float paving=smoothstep(.20,.86,geography.r+grit*.18);
  float roadway=smoothstep(.33,.79,geography.g+grit*.12);
  if(outside)diffuse=mix(mix(grass,diffuse,m==99?1.:paving),tar,roadway);
  if(m==98||m==122||code==142)diffuse=grass;
  if(code==164)diffuse=tar;
  if(m==125)diffuse=mix(grass,vec3(.305,.356,.337),.56)*(.95+.048*cos((tile.x+tile.y)*.068)*detail(85.));
  if(m==45||m==46){
   float wear=clamp(.82*(variation.g-.5)+.94*(variation.b-.52)+.66*(brush.g-.45)+.66,.0,.94);
   diffuse=mix(tar,diffuse,wear);
  }
  if(m==93){
   vec3 soil=mix(vec3(.47,.419,.315),vec3(.725,.642,.516),variation.r)*(.91+.151*variation.g+.114*(variation.a-.5));
   float wear=smoothstep(.0,.72,viewHeight+.226*(variation.r-.51)+.15*(variation.g-.5));
   diffuse=mix(grass,soil,(.73+.184*brush.g)*wear);
  }
  if(m==54||outside&&m!=99){
   float wet=m==54?1.:geography.a+.26*(brush.g-.5)+.092*(variation.r-.5);
   vec2 ripple=p.xy*vec2(.000236,.00184);
   float waves=texture(grain,ripple+brush.r*.061).g;
   vec3 water=mix(vec3(.134,.261,.296),vec3(.305,.527,.522),brush.g*.60+.16*waves);
   water*=1.+(.11*variation.g-.055)*detail(260.);
   float rim=1.-smoothstep(.0,.31,abs(wet-.55));
   diffuse=mix(diffuse,water,smoothstep(.435,.602,wet))+vec3(.143,.137,.104)*rim*rim;
  }
 }
 if(world&&m==68&&byte0>=240){
  diffuse=byte0==240?vec3(.192,.238,.226):byte0==241?vec3(.456,.421,.336):vec3(.189,.216,.209);
  diffuse*=.922+.159*variation.r+.062*brush.g;
 }
 return diffuse;
}

void main(){
 if(trimPlane>0.)discard;
 vec3 normal=cross(dFdx(p),dFdy(p));
 float lengthSq=dot(normal,normal);
 n=lengthSq<1.e-12?vec3(0,0,1):normal*inversesqrt(lengthSq);
 vec3 eye=vec3(-orbit.y*orbit.w,orbit.x*orbit.w,orbit.z);
 if(dot(n,eye)<0.)n=-n;
 up=max(n.z,0.);
 other=setting==3||setting==5||setting==10;
 outdoors=world||street>0;
 vec2 coord=gl_FragCoord.xy/viewport;
 vec2 side=vec2(abs(n.y)>abs(n.x)?p.x:p.y,p.z);
 tile=up>.64?p.xy:side;
 scale=clamp(length(fwidth(p))*.5,.1,250.);
 brush=texture(grain,tile/2880.);
 variation=texture(grain,tile/391.);
 vec2 info=texture(shadow,uv).rg;
 geography=hasWorld?texture(exterior,(p.xy-groundMap.xy)*groundMap.zw):vec4(.0);
 if(m==40&&info.y<.53)discard;
 if(world&&m==54&&seed>.989&&geography.a<.51)discard;
 if(world&&hasWorld&&(m==45||m==46&&seed<.977)&&geography.g<.65)discard;
 vec4 field=hasSurvey?texture(survey,uv):vec4(0.,.5,0.,1.);
 if(hasSurvey){
  ivec2 res=textureSize(survey,0);
  field.gb=texelFetch(survey,clamp(ivec2(uv*vec2(res)),ivec2(0),res-1),0).gb;
 }
 ao=info.r;
 sunlit=sunAmount();
 vec3 albedo=assembly(field);
 if(m>=200){
  float paper=.955+.042*variation.g+.043*brush.r;
  albedo=measured*paper;
 }
 if(!world&&m==68&&seed>0.001){
  int capID=int(seed*255.+.5);
  vec3 slate=mix(vec3(.257,.290,.281),vec3(.335,.378,.356),variation.r);
  if(capID==1){
   vec2 grid=abs(fract((tile+vec2(4.,11.))/vec2(155.,156.))-.5);
   float seam=1.-smoothstep(.002,.002+max(.006,scale*.005),min(grid.x,grid.y));
   albedo=slate*(1.-seam*.24);
  }
  if(capID==2)albedo=vec3(.353,.390,.364);
  if(capID==3)albedo=vec3(.175,.204,.197);
  if(capID==4||capID==6)albedo=vec3(.295,.151,.111);
  if(capID==5)albedo=vec3(.959,.780,.499);
 }

 vec3 ink=albedo;
 bool tree=m==96||m==113||m==97;
 bool water=m==54||(world&&geography.a>.88);
 bool surface=m==60||m==62||m==0||m==40||m==77||m==116;
 bool broad=m==92||m==98||m==102||m==115||m==122||m==126||m==103||m==114;
 bool flatPaint=world&&(m==45||m==46||m==47||m==48);
 bool cap=m==32||m==106;
 bool glaze=m==201||m==38||m==107||m==112||m==20;
 float faceLight=max(0.,dot(sunny,n));
 float wallLight=dot(n.xy,vec2(-.28,.58))*.077;
 vec3 sky=vec3(.523,.584,.654)+up*vec3(.172,.154,.128)+wallLight;
 vec3 key=vec3(.482,.435,.36)*faceLight*sunlit;
 vec3 fill=vec3(.087,.069,.053)*(1.-abs(n.z));
 if(surface||cap||broad){
  sky+=vec3(.026,.023,.008);
  float contrast=surface?.50:.34;
  sky-=vec3(.044,.052,.061)*(1.-sunlit)*contrast;
 }
 if(tree)sky+=vec3(.033,.053,.026);
 if(m==93)sky+=vec3(.053,.044,.022);
 ink=albedo*(sky+key+fill);
 if(world&&(broad||m==99||m==44||flatPaint||m==93)){
  float ambient=max(0.,geography.b*2.067-1.067);
  ink*=1.-.29*ambient;
 }
 if(surface&&hasSurvey){
  float edge=(1.-smoothstep(.0,.74,field.a));
  ink*=1.-.12*edge;
  ink*=1.-.32*field.r;
 }
 float contact=ao*(surface?.58:broad||m==103?.38:.16);
 ink*=1.-clamp(contact,0.,.59);
 if(glaze){
  float reflection=pow(max(.0,dot(n,normalize(eye+sunny))),12.);
  ink+=vec3(.044,.084,.083)+vec3(.206,.254,.241)*reflection;
 }
 if(m==202||m==16||m==65||m==70||m==79){
  float f=pow(max(.0,dot(n,normalize(eye+sunny))),m==65?7.5:14.);
  ink+=vec3(.122,.152,.165)*(f*.84+.16*variation.g)*(.30+.70*sunlit);
 }
 if(m==73)ink=albedo*.95+vec3(.062,.045,.028);
 if(m==26||m==17||m==58||m==19)ink=mix(ink,albedo,.52);
 if(water)ink=albedo*(.95+.05*sunlit);
 if(world&&(broad||m==125)&&!water){
  float falloff=clamp(1.-geography.b*1.937,.0,1.);
  vec3 horizon=other?vec3(.191,.251,.263):vec3(.198,.297,.271);
  ink=mix(ink,horizon,falloff*.61);
 }
 if(other)ink=mix(ink*vec3(.941,.873,.859),vec3(.373,.245,.214),.089);
 float luma=dot(ink,vec3(.22,.686,.094));
 ink=mix(vec3(luma),ink,1.064);
 ink=ink*vec3(1.024,1.008,.988)+vec3(.015,.025,.026);
 if(opacity<.99){
  float v=dot(ink,vec3(.25,.62,.13));
  ink=mix(vec3(.091,.174,.159),mix(vec3(v*.95,v,v*.98),ink,.67),opacity);
 }
 ink*=light;
 ink=ink-max(vec3(0.),ink-vec3(.91))*.65;
 float alpha=1.;
 if(world&&(tree||m==95&&canopyRise>=.0)&&treeMode==0){
  float curtain=texture(pathField,vec2(coord.x,1.-coord.y)).a;
  float reduction=smoothstep(.35,.84,curtain+(.11*(variation.g-.5)));
  alpha*=max(.035,1.-.985*plantFade-.71*reduction);
  if(alpha<.05)discard;
 }else if(world&&tree&&treeMode==3){discard;}
 else if(automatic&&world&&!tree&&!broad&&!surface&&!water&&!flatPaint&&m!=93&&m!=99&&m!=100&&m!=103&&m!=125){
  float passage=texture(pathField,vec2(coord.x,1.-coord.y)).a;
  alpha*=1.-.78*smoothstep(.32,.77,passage);
 }else if(automatic&&!world&&plantFade>=0.&&viewHeight>29.&&orbit.z>.1&&orbit.w>.025){
  vec2 slide=vec2(-orbit.y,orbit.x)*(viewHeight-28.)*orbit.w/vec2(orbit.z);
  float cut=texture(pathField,uv-slide/ground.zw).a;
  float cover=smoothstep(29.,73.,viewHeight);
  alpha*=1.-.89*cut*cover;
 }
 // A pin is a guide overlay. Keep a tall roof in the foreground from
 // making a ground encounter appear to be walking on the roof. Use the
 // same orthographic axes as the ground and cut only the near occluder.
 if(automatic&&world&&inspectArea.w>0.&&p.z>inspectArea.z+105.){
  vec3 d=p-inspectArea.xyz;
  vec2 along=vec2(-orbit.y,orbit.x);
  float front=dot(d.xy,along);
  float projected=length(vec2(dot(d.xy,orbit.xy),front*orbit.z-(d.z-42.)*orbit.w));
  float radius=inspectArea.w;
  float cut=(1.-smoothstep(radius*.79,radius+70.,projected))*smoothstep(110.,235.,d.z);
  if(front < -65.)cut=0.;
  if(cut>.975)discard;
  alpha*=1.-.91*cut;
 }
 color=vec4(clamp(ink,.015,.99),alpha);
}`;

 const fail=()=>Error('场景暂不可用');

 // BEGIN ATLAS DECODER
// Packed diagrams use first-visit indices. A zero introduces the next vertex.
// Attributes are little-endian deltas by axis, followed by the material fields.
// This routine is shared by the offline reader, the web worker and the data tests.
function unpackAtlas(meta,bytes){
 const n=meta[8],length=meta[9],pixels=meta[5]*meta[6],small=n<65536;
 const invalid=()=>{throw Error('场景数据不完整')};
 if(!Number.isSafeInteger(n)||n<1||n>3450000||!Number.isSafeInteger(length)||length<3||length>10800000||length%3!==0||
    !Number.isSafeInteger(pixels)||pixels<=0||pixels>900000||meta[15]!==8)invalid();
 const vertexBytes=n*8,fieldBytes=pixels*(meta[16]?2:6),fieldStart=bytes.length-fieldBytes;
 if(fieldStart<vertexBytes+length||fieldStart>vertexBytes+length*4)invalid();
 const offset=vertexBytes+length*(small?2:4);
 const buffer=new ArrayBuffer(offset+fieldBytes);
 const words=new Uint16Array(buffer,0,n*4);
 let x=0,y=0,z=0;
 for(let j=0,q=0;j<n;j++){
  x=(x+bytes[j]+256*bytes[n+j])&65535;
  y=(y+bytes[n*2+j]+256*bytes[n*3+j])&65535;
  z=(z+bytes[n*4+j]+256*bytes[n*5+j])&65535;
  words[q++]=x;words[q++]=y;words[q++]=z;
  words[q++]=bytes[6*n+j]+256*bytes[7*n+j]
 }
 const indices=small?new Uint16Array(buffer,vertexBytes,length):new Uint32Array(buffer,vertexBytes,length);
 let count=0,at=vertexBytes;
 for(let j=0;j<length;j++){
  let distance=bytes[at++];
  if(!distance){if(count>=n)invalid();indices[j]=count++;continue}
  if(distance>=128){
   distance&=127;
   for(let shift=7;;shift+=7){
    if(shift>21||at>=fieldStart)invalid();
    const c=bytes[at++];
    distance|=(c&127)<<shift;
    if(c<128)break
   }
  }
  if(distance<1||distance>count)invalid();
  indices[j]=count-distance
 }
 if(at!==fieldStart||count!==n)invalid();
 const field=new Uint8Array(buffer,offset);
 for(let i=0;i<pixels;i++){
  field[i*2]=bytes[at+i];field[i*2+1]=bytes[at+pixels+i]
 }
 if(!meta[16]){
  at+=2*pixels;
  for(let i=0,j=pixels*2;i<pixels;i++){
   field[j++]=bytes[at+i];field[j++]=bytes[at+pixels+i];
   field[j++]=bytes[at+2*pixels+i];field[j++]=bytes[at+3*pixels+i]
  }
 }
 return buffer
}

function unpackTerrain(meta,bytes){
 const [pixels,count]=meta;
 const start=pixels*4;
 if(!Number.isInteger(pixels)||pixels<1||pixels>8400000||!Number.isInteger(count)||count<0||count>100000||
    bytes.byteLength!==start+count*40)throw Error('地形数据不完整');
 const out=new Uint8Array(bytes.length),v=new Int32Array(out.buffer,start);
 for(let i=0;i<pixels;i++){
  out[4*i]=bytes[i];out[4*i+1]=bytes[pixels+i];
  out[4*i+2]=bytes[pixels*2+i];out[4*i+3]=bytes[pixels*3+i]
 }
 for(let j=0;j<10;j++){
  const a=start+j*count*4;
  let val=0;
  for(let i=0;i<count;i++){
   val=(val+bytes[a+i]+(bytes[a+count+i]<<8)+(bytes[a+2*count+i]<<16)+(bytes[a+3*count+i]<<24))|0;
   v[i*10+j]=val
  }
 }
 return out.buffer
}

 // END ATLAS DECODER
// One bounded decoder for a city load. Transfer a finished buffer to the
// renderer and release the worker after the user stops changing areas.
async function unpackPayload(meta,text,format){
 const input=Uint8Array.fromBase64?Uint8Array.fromBase64(text):null;
 let bytes=input;
 if(!bytes){
  const s=atob(text);bytes=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i)
 }
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
 const raw=await new Response(stream).arrayBuffer();
 if(format===1)return unpackAtlas(meta,new Uint8Array(raw));
 if(format===2)return unpackTerrain(meta,new Uint8Array(raw));
 if(!format)return raw;
 throw Error('场景格式不匹配')
}
let unpackWorker=null,workerDisabled=false,workerTimer=0,workerID=0;
const backlog=new Map();
function disposeWorker(){
 clearTimeout(workerTimer);unpackWorker?.terminate();unpackWorker=null
}
function stopWorker(){
 workerDisabled=true;disposeWorker();
 for(const callback of backlog.values())callback(null);
 backlog.clear()
}
function prepareWorker(){
 if(unpackWorker)return;
 const body='const unpackTerrain='+unpackTerrain.toString()+';const unpackAtlas='+unpackAtlas.toString()+';const unpackPayload='+unpackPayload.toString()+
  ';self.onmessage=async({data:[n,m,s,f]})=>{try{const a=await unpackPayload(m,s,f);postMessage([n,a],[a])}catch{postMessage([n,null])}}';
 const url=URL.createObjectURL(new Blob([body],{type:'text/javascript'}));
 try{unpackWorker=new Worker(url)}finally{URL.revokeObjectURL(url)}
 unpackWorker.onerror=e=>{e.preventDefault();stopWorker()};
 unpackWorker.onmessageerror=stopWorker;
 unpackWorker.onmessage=e=>{
  const [id,value]=e.data,accept=backlog.get(id);
  if(!accept)return;
  backlog.delete(id);accept(value);
  if(!backlog.size)workerTimer=setTimeout(disposeWorker,10000)
 }
}
async function inflate(meta,encoded,format){
 if(!workerDisabled&&typeof Worker!=='undefined'&&encoded.length>=84000){
  try{
   clearTimeout(workerTimer);prepareWorker();
   const buffer=await new Promise(resolve=>{
    const id=++workerID,timer=setTimeout(stopWorker,26000);
    backlog.set(id,result=>{clearTimeout(timer);resolve(result)});
    unpackWorker.postMessage([id,meta,encoded,format])
   });
   if(buffer)return buffer;
  }catch{stopWorker()}
 }
 return unpackPayload(meta,encoded,format)
}
function register(id,meta,data,format){
 const active=pending.get(id);
 if(!active||active.reading)return;
 active.reading=true;
 active.complete([meta,data,format])
}
function readLocalScene(id){
 const entry={reading:false};
 pending.set(id,entry);
 entry.promise=new Promise((resolve,reject)=>{
  const s=document.createElement('script');
  const timer=setTimeout(()=>entry.complete(null),36000);
  let finished=false;
  entry.complete=async packet=>{
   if(finished)return;
   finished=true;clearTimeout(timer);s.onload=null;s.onerror=null;s.remove();
   try{
    if(!packet)throw fail();
    const [meta,base64,format]=packet;
    const [,x,y,,,w,h,,count,len]=meta;
    if(meta[15]!==8||!meta.every(Number.isFinite)||w*h>900000||count>3450000||len>10800000||len%3||base64.length>(meta[16]?19500000:28800000))throw fail();
    const buffer=await inflate(meta,base64,format);
    const Type=count<65536?Uint16Array:Uint32Array,offset=8*count+Type.BYTES_PER_ELEMENT*len;
    const tail=buffer.byteLength-offset;
    if(tail!==w*h*2&&tail!==w*h*6)throw fail();
    const item=remember(fromBuffer(id,meta,buffer));
    resolve(item)
   }catch(e){reject(e)}finally{pending.delete(id)}
  };
  const group=id.includes('__')?'region':'scene';
  s.src='assets/'+group+'/'+id+'.js?v='+version;s.async=true;
  s.onerror=()=>entry.complete(null);s.onload=()=>entry.complete(null);document.head.append(s)
 });
 return entry.promise
}
// Read the unchanged offline-compatible packets as data, never as executable
// script. Decode bounded chunks as they arrive and transfer the final buffer.
function packetWorker(){
 const running=new Map();
 const malformed=()=>{throw new Error('场景数据不完整')};
 function bytes(s){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);
  const b=atob(s),v=new Uint8Array(b.length);
  for(let i=0;i<b.length;i++)v[i]=b.charCodeAt(i);
  return v
 }
 async function read(id,url,signal,priority){
  const response=await fetch(url,{signal,priority,cache:'force-cache',mode:'same-origin',credentials:'same-origin'});
  if(!response.ok||!response.body)throw Error('HTTP '+response.status);
  const reader=response.body.getReader(),decoder=new TextDecoder();
  const lead="'use strict';\nwindow.SceneAtlas.register("+JSON.stringify(id)+",";
  let meta,tail='',closed=false,amount=0;
  const encoded=new ReadableStream({
   async pull(controller){
    for(;;){
     const {done,value}=await reader.read();
     if(done){
      if(!meta||!closed||!/^',1\);\s*$/.test(tail))malformed();
      controller.close();return
     }
     amount+=value.length;if(amount>15500000)malformed();
     tail+=decoder.decode(value,{stream:true});
     if(!meta){
      const cut=tail.indexOf("],'");
      if(cut<0){if(tail.length>65536)malformed();continue}
      if(!tail.startsWith(lead)||cut>65536)malformed();
      meta=JSON.parse(tail.slice(lead.length,cut+1));
      if(!Array.isArray(meta)||meta[15]!==8||!meta.every(Number.isFinite)||meta[5]*meta[6]>900000||meta[8]>3450000||meta[9]>10800000)malformed();
      tail=tail.slice(cut+3)
     }
     if(closed)continue;
     const end=tail.indexOf("'");
     if(end<0&&tail.length<65536)continue;
     const count=end<0?tail.length-tail.length%4:end;
     if(count%4)malformed();
     if(end>=0)closed=true;
     if(count){
      controller.enqueue(bytes(tail.slice(0,count)));
      tail=tail.slice(count);return
     }
    }
   },
   cancel(){return reader.cancel()}
  });
  const inflated=new Response(encoded.pipeThrough(new DecompressionStream('deflate')));
  const v=await inflated.arrayBuffer();
  return {meta,data:unpackAtlas(meta,new Uint8Array(v)),amount}
 }
 self.onmessage=async({data:{seq,id,url,priority,cancel}})=>{
  if(cancel){running.get(seq)?.abort();return}
  const ctl=new AbortController();running.set(seq,ctl);
  try{
   const r=await read(id,url,ctl.signal,priority);
   self.postMessage({seq,...r},[r.data])
  }catch(e){
   ctl.abort();self.postMessage({seq,error:e.message||'读取失败'})
  }finally{running.delete(seq)}
 }
}
// A single decoding worker and one in-flight request per ID. The cache is
// byte-bounded. Abandon queued or obsolete work before starting a new view.
const touchDevice=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1||Math.min(innerWidth,innerHeight)<=760;
const lowMemory=Number(navigator.deviceMemory||8)<=4;
const maxDecoded=(lowMemory?52:touchDevice?72:112)*1024*1024;
const simultaneous=lowMemory||touchDevice?2:3;
const streamRequests=new Map(),workerCalls=new Map();
let laneCount=simultaneous;
const metrics={reopens:0,frames:0,coalesced:0,hits:0,started:0,completed:0,cancelled:0,fallbacks:0,gpuHits:0,gpuUploads:0,gpuBytes:0,gpuEvictions:0,planned:0};
let networkWorker=null,streamTimer=0,seqNo=0,retainedBytes=0,protectedId='';
let supportsStream=/^https?:$/.test(location.protocol)&&!!window.Worker&&!!window.DecompressionStream&&!!window.ReadableStream;
function stats(){
 return {...metrics,retainedBytes,cached:cache.size,inflight:workerCalls.size,jobs:streamRequests.size,limit:maxDecoded,worker:supportsStream}
}
function remember(item){
 const {id}=item;
 if(cache.has(id)){retainedBytes-=cache.get(id).size;cache.delete(id)}
 while(cache.size&&retainedBytes+item.size>maxDecoded){
  let k=cache.keys().next().value;
  if(k===protectedId&&cache.size>1)k=[...cache.keys()][1];
  retainedBytes-=cache.get(k).size;cache.delete(k)
 }
 cache.set(id,item);retainedBytes+=item.size;
 return item
}
function resident(id){
 const hit=cache.get(id);
 if(hit){cache.delete(id);cache.set(id,hit);metrics.hits++}
 return hit
}
function fromBuffer(id,meta,buffer){
 const [,x,y,,,w,h,,count,len]=meta;
 if(!(buffer instanceof ArrayBuffer)||meta[15]!==8||!Number.isInteger(count)||count<=0||!Number.isInteger(len)||len%3||count>3450000||len>10800000||w*h>900000)throw fail();
 const Type=count<65536?Uint16Array:Uint32Array,offset=count*8+len*Type.BYTES_PER_ELEMENT;
 if(buffer.byteLength!==offset+w*h*(meta[16]?2:6))throw fail();
 return {id,meta,x,y,vertices:new Uint8Array(buffer,0,8*count),index:new Type(buffer,8*count,len),
  shade:new Uint8Array(buffer,offset,w*h*2),surface:meta[16]?null:new Uint8Array(buffer,offset+w*h*2,w*h*4),size:buffer.byteLength}
}
function dropWorker(){
 if(workerCalls.size||!networkWorker)return;
 networkWorker.terminate();networkWorker=null
}
function stopStreaming(){
 supportsStream=false;
 for(const q of [...workerCalls.values()])finishRead(q,{error:'worker'});
 dropWorker()
}
function decoder(){
 clearTimeout(streamTimer);
 if(networkWorker)return networkWorker;
 const src=unpackAtlas.toString()+'\n('+packetWorker.toString()+')();';
 const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
 try{networkWorker=new Worker(url)}finally{URL.revokeObjectURL(url)}
 networkWorker.onmessage=({data})=>{
  const q=workerCalls.get(data.seq);
  if(q)finishRead(q,data)
 };
 networkWorker.onerror=e=>{e.preventDefault();stopStreaming()};
 networkWorker.onmessageerror=stopStreaming;
 return networkWorker
}
function finishRead(q,r){
 if(streamRequests.get(q.id)!==q)return;
 clearTimeout(q.timer);workerCalls.delete(q.seq);streamRequests.delete(q.id);
 if(q.aborted)q.reject(new DOMException('已切换楼层','AbortError'));
 else if(r.error){
  if(q.priority>0)q.reject(fail());
  else{metrics.fallbacks++;localFile(q.id).then(q.resolve,q.reject)}
 }else{
  try{const item=fromBuffer(q.id,r.meta,r.data);metrics.completed++;q.resolve(remember(item))}
  catch(error){q.reject(error)}
 }
 if(!workerCalls.size&&networkWorker)streamTimer=setTimeout(dropWorker,30000);
 queueMicrotask(pump)
}
function pump(){
 while(workerCalls.size<laneCount){
  const q=[...streamRequests.values()].filter(q=>!q.running).sort((a,b)=>a.priority-b.priority||a.seq-b.seq)[0];
  if(!q)return;
  q.running=true;
  const group=q.id.includes('__')?'region':'scene';
  const url=new URL('assets/'+group+'/'+q.id+'.js?v='+version,document.baseURI).href;
  if(!supportsStream){finishRead(q,{error:'unavailable'});continue}
  try{
   const worker=decoder();
   workerCalls.set(q.seq,q);metrics.started++;
   worker.postMessage({seq:q.seq,id:q.id,url,priority:q.priority?'low':'high'});
   q.timer=setTimeout(()=>{
    if(workerCalls.has(q.seq)){
     worker.postMessage({seq:q.seq,cancel:true});finishRead(q,{error:'timeout'})
    }
   },q.priority?28000:45000)
  }catch{supportsStream=false;finishRead(q,{error:'startup'})}
 }
}
function cancelStale(needed,softOnly=false){
 for(const [id,q]of streamRequests){
  if(needed.has(id)||softOnly&&!q.priority)continue;
  q.aborted=true;
  if(q.running)networkWorker?.postMessage({seq:q.seq,cancel:true});
  finishRead(q,{});metrics.cancelled++
 }
}
function localFile(id){
 return pending.get(id)?.promise||readLocalScene(id)
}
function file(id,priority=0){
 if(!/^[A-Za-z0-9_-]+$/.test(id))return Promise.reject(fail());
 const item=resident(id);
 if(item)return Promise.resolve(item);
 const job=streamRequests.get(id);
 if(job){job.priority=Math.min(job.priority,priority);return job.promise}
 if(pending.has(id)||!supportsStream)return localFile(id);
 const q={seq:++seqNo,id,priority};
 q.promise=new Promise((resolve,reject)=>{q.resolve=resolve;q.reject=reject});
 streamRequests.set(id,q);
 pump();return q.promise
}
// Direct links and navigation use a small itinerary index. Coordinates and
// visibility still come from the live chapter; hints never select a level.
const arrivals={"routes":{"25":"BlueCreek_2F","26":"BlueCreek_2F","27":"BlueCreek_3F","28":"BlueCreek_3F","29":"BlueCreek_2F","30":"BlueCreek_2F","31":"BlueCreek_1F","32":"BlueCreek_2F","33":"BlueCreek_1F","130":"Scene_Final","130-1":"Scene_Final","130-2":"Scene_Monologue","130-3":"Scene_Catwalk","130-4":"Scene_UpperLanding","130-5":"Scene_UpperLanding","130-6":"Scene_MaryA","130-7":"Scene_MaryA","130-8":"Scene_MaryB","130-9":"Scene_MaryC","130-10":"Scene_MaryD","69":"Street_Lakeside","70":"Street_Laundry","71":"Street_Laundry","69-ssaveOW":"Place_saveOW_0","69-slakeside":"Place_lakeside_0","70-srvOW":"Place_rvOW_0","70-sburgOW":"Place_burgOW_0","70-sbarOW":"Place_barOW_0","70-slaundry":"Place_laundry_0","71-slaundry":"Place_laundry_0","71-slost":"Place_lost_0","71-stunnel":"Place_tunnel_0","34":"Street_Rosewater","35":"Street_Jack","36":"Street_Nightclub","37":"Street_Grove","34-garage":"Street_Service","34-sbluestairs":"Place_bluestairs_0","34-spark":"Place_park_0","35-sbowl":"Place_bowl_0","35-sgarage":"Place_garage_0","35-sbaldwin":"Place_baldwin_0","35-sjack":"Place_jack_0","35-sflight":"Place_flight_0","35-sroadend":"Place_roadend_0","35-sdoghouse":"Place_doghouse_0","36-sheaven":"Place_heaven_0","36-sheaven2":"Place_heaven_1","36-sdoghouse":"Place_doghouse_0","37-sheaven":"Place_heaven_0","37-sheaven2":"Place_heaven_1","37-smoon":"Place_moon_0","73":"Scene_Historical","73-1":"Scene_Tunnel","73-2":"Scene_HistoryPit","73-3":"Scene_HistoryWell","55":"Hospital_OW_1F","56":"Hospital_OW_2F","57":"Hospital_OW_3F","58":"Hospital_OW_1F","59":"Hospital_OW_3F","60":"Hospital_OW_2F","61":"Hospital_OW_2F","62":"Hospital_OW_3F","63":"Hospital_OW_2F","64":"Hospital_OW_BF","65":"Hospital_OW_BF","66":"Hospital_OW_1F","67":"Hospital_OW_2F","67-1":"Scene_ChaseStairs1","67-2":"Scene_ChaseStairs2","67-3":"Scene_ChaseRun","67-4":"Scene_ChaseRun","68":"Hospital_OW_1F","38":"Hospital_FW_1F","39":"Hospital_FW_1F","40":"Hospital_FW_BF","41":"Hospital_FW_BF","42":"Hospital_FW_2F","43":"Hospital_FW_2F","44":"Hospital_FW_1F","45":"Hospital_FW_2F","46":"Hospital_FW_3F","46-1":"Hospital_FW_2F","46-2":"Hospital_FW_1F","47":"Hospital_FW_1F","48":"Hospital_FW_1F","49":"Hospital_FW_1F","50":"Hospital_FW_2F","51":"Hospital_FW_3F","52":"Hospital_FW_2F","53":"Hospital_FW_3F","53-r":"Hospital_FW_RF","54":"Hospital_FW_3F","126":"LakeviewHotel_FW_3F","127":"LakeviewHotel_FW_2F","128":"LakeviewHotel_FW_BF","129":"LakeviewHotel_FW_EF","104":"LakeviewHotel_OW_GF","105":"LakeviewHotel_OW_1F","106":"LakeviewHotel_OW_1F","107":"LakeviewHotel_OW_2F","108":"LakeviewHotel_OW_2F","109":"LakeviewHotel_OW_2F","110":"LakeviewHotel_OW_3F","111":"LakeviewHotel_OW_2F","112":"LakeviewHotel_OW_1F","113":"LakeviewHotel_OW_GF","114":"LakeviewHotel_OW_1F","115":"LakeviewHotel_OW_GF","115-1":"LakeviewHotel_OW_1F","115-2":"LakeviewHotel_OW_2F","116":"LakeviewHotel_OW_3F","117":"LakeviewHotel_OW_2F","118":"LakeviewHotel_OW_EF","118-1":"LakeviewHotel_OW_EF","118-2":"LakeviewHotel_OW_EF","118-3":"LakeviewHotel_OW_EF","118-4":"LakeviewHotel_OW_EF","119":"LakeviewHotel_OW_EF","120":"LakeviewHotel_OW_BF","120-1":"LakeviewHotel_OW_BF","120-2":"LakeviewHotel_OW_BF","121":"LakeviewHotel_OW_VF","122":"LakeviewHotel_OW_1F","123":"LakeviewHotel_OW_2F","124":"LakeviewHotel_OW_1F","124-1":"LakeviewHotel_OW_2F","125":"LakeviewHotel_OW_3F","88":"Scene_LabEntry","88-1":"Scene_LabBoss","88-2":"Scene_LabBoss","88-3":"Scene_LabBoss","88-4":"Scene_LabBoss","88-5":"Scene_LabBoss","89":"Labyrinth_MainArea","90":"Labyrinth_DisgustPath","91":"Labyrinth_DisgustPath","92":"Labyrinth_DisgustPath","92-1":"Labyrinth_MainArea","93":"Labyrinth_FearPathUp","94":"Labyrinth_FearPathDown","95":"Labyrinth_FearPathUp","96":"Labyrinth_FearPathDown","97":"Labyrinth_FearPathUp","98":"Labyrinth_FearPathDown","99":"Labyrinth_FearPathUp","100":"Labyrinth_FearPathDown","100-1":"Labyrinth_MainArea","101":"Labyrinth_AngerPath","102":"Labyrinth_MainArea","92-b1":"Cube_1","100-b2":"Cube_2","100-b3":"Cube_3","103":"Scene_BurialStairs","103-1":"Scene_LockerLobby","103-2":"Scene_ColdStore","103-3":"Scene_Lake","103-4":"Scene_Crossing","74":"Toluca_Prison_OW_1F_Main","75":"Toluca_Prison_OW_1F_Main","76":"Toluca_Prison_OW_1F_Serpent","76-1":"Toluca_Prison_OW_1F_Serpent","77":"Toluca_Prison_OW_1F_Serpent","78":"Toluca_Prison_OW_1F_Main","79":"Toluca_Prison_OW_2F","80":"Toluca_Prison_OW_2F","80-1":"Toluca_Prison_OW_2F","80-2":"Toluca_Prison_OW_2F","81":"Toluca_Prison_OW_1F_Main","82":"Toluca_Prison_OW_1F_Boar","82-1":"Toluca_Prison_OW_1F_Boar","83":"Toluca_Prison_OW_1F_Boar","83-1":"Toluca_Prison_OW_2F","84":"Toluca_Prison_OW_3F","84-1":"Toluca_Prison_OW_2F","85":"Toluca_Prison_OW_1F_Main","86":"Toluca_Prison_OW_BF","86-1":"Toluca_Prison_OW_BF","87":"Toluca_Prison_OW_1F_Main","87-1":"Scene_Morgue","87-2":"Scene_CellDrop","87-3":"Scene_Lift","72":"Street_Night","72-garage":"Street_Service","72-smotelNight":"Place_motelNight_0","72-sbowl":"Place_bowl_0","72-sparkNight":"Place_parkNight_0","1":"Street_Lookout","2":"Street_Ranch","3":"Street_CarShop","4":"Street_Footpath","5":"Street_Martin","6":"Street_Martin","7":"Street_Neely","8":"Street_Neely","9":"Street_Neely","10":"Street_Neely","11":"Street_Neely","5-sflower":"Place_flower_0","5-smartin":"Place_martin_0","5-sgate":"Place_gate_0","6-smartin":"Place_martin_0","6-scoffee":"Place_coffee_0","6-smartinSt":"Place_martinSt_0","6-smartinSt2":"Place_martinSt_1","7-scoffee":"Place_coffee_0","7-sbar":"Place_bar_0","7-sbar2":"Place_bar_1","8-sbar":"Place_bar_0","8-sbar2":"Place_bar_1","8-smusic":"Place_music_0","8-sbigjay":"Place_bigjay_0","8-spet":"Place_pet_0","8-spet2":"Place_pet_1","8-smarket":"Place_market_0","8-skatz":"Place_katz_0","8-skatz2":"Place_katz_1","9-smusic":"Place_music_0","9-sburger":"Place_burger_0","9-srv":"Place_rv_0","9-ssanders":"Place_sanders_0","9-ssanders2":"Place_sanders_1","10-sbar":"Place_bar_0","10-sbar2":"Place_bar_1","10-smarket":"Place_market_0","10-ssanders":"Place_sanders_0","10-ssanders2":"Place_sanders_1","11-sbar":"Place_bar_0","11-sbar2":"Place_bar_1","11-skatz":"Place_katz_0","11-skatz2":"Place_katz_1","11-scar":"Place_car_0","12":"Woodside_1F","13":"Woodside_2F","14":"Woodside_2F","15":"Woodside_1F","16":"Woodside_1F","17":"Woodside_2F","18":"Woodside_2F","19":"Woodside_2F","20":"Woodside_2F","21":"Woodside_3F","22":"Woodside_1F","23":"Woodside_1F","24":"Woodside_2F","87-g1":"ExtraYardBelow","87-g2":"ExtraYardBelow"},"parts":{"35":{"floors":[[0,"Street_Jack"],[2,"town-motel-0"],[10,"town-motel-1"],[29,"town-motel-0"],[40,"Street_Jack"]],"steps":[0,2,6,12,16,26,35,40,42],"stops":[31]},"37":{"floors":[[0,"Street_Grove"],[30,"town-theater-0"],[58,"town-theater-1"],[82,"town-theater-0"],[90,"Street_Grove"]],"steps":[0,14,19,30,35,45,50,58,71,90,96],"stops":[]},"9":{"floors":[[0,"Street_Neely"],[12,"town-saul-0"]],"steps":[0,9,12,15,23],"stops":[]},"10":{"floors":[[0,"town-saul-0"],[7,"town-saul-1"],[31,"town-saul-2"],[56,"town-saul-0"],[60,"Street_Neely"]],"steps":[0,7,12,18,22,29,33,40,55,65,68,71],"stops":[68]}},"size":{"BlueCreek_1F":[2263,15508],"BlueCreek_2F":[7337,39543],"BlueCreek_3F":[3255,19906],"Cube_1":[25,271],"Cube_2":[23,271],"Cube_3":[13,274],"ExtraYardBelow":[592,4657],"Hospital_FW_1F":[7009,38919],"Hospital_FW_2F":[5004,28086],"Hospital_FW_3F":[2294,14775],"Hospital_FW_BF":[2393,15395],"Hospital_FW_RF":[319,5064],"Hospital_OW_1F":[7546,44017],"Hospital_OW_2F":[8230,47075],"Hospital_OW_3F":[3811,23758],"Hospital_OW_BF":[4166,25276],"Labyrinth_AngerPath":[1773,11869],"Labyrinth_DisgustPath":[2455,17932],"Labyrinth_FearPathDown":[2350,14776],"Labyrinth_FearPathUp":[842,7250],"Labyrinth_MainArea":[600,6403],"LakeviewHotel_FW_2F":[3221,18067],"LakeviewHotel_FW_3F":[3142,17907],"LakeviewHotel_FW_BF":[1504,9268],"LakeviewHotel_FW_EF":[985,7642],"LakeviewHotel_OW_1F":[3567,22213],"LakeviewHotel_OW_2F":[3990,24259],"LakeviewHotel_OW_3F":[1466,10140],"LakeviewHotel_OW_BF":[2918,20733],"LakeviewHotel_OW_EF":[2906,16796],"LakeviewHotel_OW_GF":[2211,13417],"LakeviewHotel_OW_VF":[857,6366],"Place_baldwin_0":[241,2579],"Place_barOW_0":[841,5793],"Place_bar_0":[285,1791],"Place_bar_1":[581,3749],"Place_bigjay_0":[477,3815],"Place_bluestairs_0":[443,4179],"Place_bowl_0":[661,5308],"Place_burger_0":[818,6083],"Place_burgOW_0":[860,7137],"Place_car_0":[347,2982],"Place_coffee_0":[522,4072],"Place_doghouse_0":[153,2388],"Place_flight_0":[48,1086],"Place_flower_0":[706,6416],"Place_garage_0":[501,3697],"Place_gate_0":[91,1998],"Place_heaven_0":[962,7160],"Place_heaven_1":[996,8258],"Place_jack_0":[958,6361],"Place_katz_0":[177,2335],"Place_katz_1":[142,1810],"Place_lakeside_0":[595,5108],"Place_laundry_0":[655,5205],"Place_lost_0":[104,1315],"Place_market_0":[869,6458],"Place_martinSt_0":[190,2704],"Place_martinSt_1":[285,2359],"Place_martin_0":[1360,8328],"Place_moon_0":[430,4817],"Place_motelNight_0":[942,7364],"Place_music_0":[630,4671],"Place_parkNight_0":[167,1890],"Place_park_0":[133,2135],"Place_pet_0":[294,2598],"Place_pet_1":[109,1190],"Place_roadend_0":[79,2752],"Place_rvOW_0":[73,493],"Place_rv_0":[267,2526],"Place_sanders_0":[105,1644],"Place_sanders_1":[237,3304],"Place_saveOW_0":[543,4505],"Place_tunnel_0":[149,2594],"Scene_BurialStairs":[9,442],"Scene_Catwalk":[45,979],"Scene_CellDrop":[103,691],"Scene_ChaseRun":[872,8561],"Scene_ChaseStairs1":[19,241],"Scene_ChaseStairs2":[21,231],"Scene_ColdStore":[917,8589],"Scene_Crossing":[81,527],"Scene_Final":[331,3051],"Scene_Historical":[570,3765],"Scene_HistoryPit":[226,2647],"Scene_HistoryWell":[432,4172],"Scene_LabBoss":[4420,27656],"Scene_LabEntry":[704,6313],"Scene_Lake":[369,4157],"Scene_Lift":[117,518],"Scene_LockerLobby":[685,7808],"Scene_MaryA":[62,1481],"Scene_MaryB":[235,3266],"Scene_MaryC":[176,2034],"Scene_MaryD":[171,2033],"Scene_Monologue":[24,799],"Scene_Morgue":[191,2079],"Scene_Tunnel":[24,409],"Scene_UpperLanding":[114,797],"Street_CarShop":[36,680],"Street_Footpath":[147,1291],"Street_Grove":[90,830],"Street_Jack":[31,303],"Street_Lakeside":[141,3321],"Street_Laundry":[118,3121],"Street_Lookout":[171,4782],"Street_Martin":[131,1203],"Street_Neely":[92,879],"Street_Night":[42,775],"Street_Nightclub":[95,616],"Street_Ranch":[81,2552],"Street_Rosewater":[70,518],"Street_Service":[62,478],"Toluca_Prison_OW_1F_Boar":[2649,16288],"Toluca_Prison_OW_1F_Main":[3630,25148],"Toluca_Prison_OW_1F_Serpent":[2198,16482],"Toluca_Prison_OW_2F":[3045,23258],"Toluca_Prison_OW_3F":[1380,9618],"Toluca_Prison_OW_BF":[1711,12469],"town-motel-0":[931,7084],"town-motel-1":[281,2037],"town-saul-0":[930,6434],"town-saul-1":[890,5461],"town-saul-2":[551,3740],"town-theater-0":[1802,12078],"town-theater-1":[944,7776],"Woodside_1F":[4523,27993],"Woodside_2F":[4679,29823],"Woodside_3F":[2027,13628]},"tiles":{"Street_CarShop__1":2684,"Street_Footpath__1":2050,"Street_Footpath__2":1814,"Street_Grove__1":5303,"Street_Grove__2":2752,"Street_Grove__3":4763,"Street_Grove__4":2378,"Street_Grove__5":7024,"Street_Jack__1":3722,"Street_Jack__2":676,"Street_Lakeside__1":2196,"Street_Lakeside__10":1495,"Street_Lakeside__2":3513,"Street_Lakeside__3":1000,"Street_Lakeside__4":3671,"Street_Lakeside__5":4109,"Street_Lakeside__6":4372,"Street_Lakeside__7":2067,"Street_Lakeside__8":4344,"Street_Lakeside__9":2572,"Street_Laundry__1":2599,"Street_Laundry__2":1306,"Street_Laundry__3":3526,"Street_Laundry__4":4386,"Street_Laundry__5":4886,"Street_Laundry__6":4831,"Street_Laundry__7":5656,"Street_Laundry__8":5234,"Street_Lookout__1":2938,"Street_Lookout__2":4462,"Street_Martin__1":5124,"Street_Martin__2":2625,"Street_Martin__3":4426,"Street_Martin__4":2173,"Street_Martin__5":4534,"Street_Martin__6":1803,"Street_Martin__7":2264,"Street_Martin__8":2352,"Street_Martin__9":6149,"Street_Neely__1":4472,"Street_Neely__2":3565,"Street_Neely__3":4931,"Street_Neely__4":6626,"Street_Neely__5":4698,"Street_Neely__6":2541,"Street_Neely__7":4986,"Street_Nightclub__1":3116,"Street_Nightclub__2":2596,"Street_Nightclub__3":2397,"Street_Nightclub__4":2491,"Street_Nightclub__5":931,"Street_Night__1":1085,"Street_Night__2":1782,"Street_Ranch__1":1195,"Street_Rosewater__1":3467,"Street_Rosewater__2":4053,"Street_Service__1":2703,"Street_Service__2":2268,"Street_Service__3":2540}};
const prediction=(key,where={})=>{
 const id=arrivals.routes[key],series=arrivals.parts[key];
 if(!series||where?.world)return id;
 if(where?.foe>=0||where?.pin>=0)return null;
 const node=where?.node??series.steps[where?.step]??series.stops[where?.stop]??0;
 return series.floors.reduce((mid,[start,name])=>node>=start?name:mid,id)
};
function saveBytes(){
 const c=navigator.connection;
 return !!(c?.saveData||c?.effectiveType==='slow-2g'||c?.effectiveType==='2g'||c?.effectiveType==='3g'||c?.downlink>0&&c.downlink<2||navigator.onLine===false)
}
let earlyScene=null,anticipateTimer=0;
function early(key,where){
 if(pref.mode!=='scene')return;
 const id=prediction(key,where);
 if(!id)return;
 if(!earlyScene||earlyScene!==id){
  earlyScene=id;
  if(supportsStream)file(id).catch(()=>{});
  warmChart()
 }
 warmRenderer()
}
function warmTerrain(area,id){
 if(area&&pref.mode==='scene'&&window.Valleys?.[area]?.patches?.some(([name])=>name===id)){
  Promise.resolve().then(()=>needGround(true,id)).catch(()=>{})
 }
}
function anticipate(id,delay=touchDevice?900:440,explicit=false){
 clearTimeout(anticipateTimer);
 if(!id||!supportsStream||saveBytes()||cache.has(id)||streamRequests.has(id)||document.hidden||pref.mode!=='scene')return;
 const [compressed,size]=arrivals.size[id]||[];
 if(!size||!explicit&&(compressed>(touchDevice?4800:8500)||lowMemory&&touchDevice))return;
 if(size*1024+(cache.get(protectedId)?.size||0)>maxDecoded)return;
 anticipateTimer=setTimeout(()=>{
  if(document.hidden||saveBytes()||pref.mode!=='scene'||cache.has(id)||streamRequests.size)return;
  metrics.planned++;
  file(id,1).catch(()=>{})
 },delay)
}
function suspend(){
 clearTimeout(anticipateTimer);earlyScene=null;cancelStale(new Set());
 if(!workerCalls.size)dropWorker()
}


// Orthographic light space. Only the light buffer is cached. There is no
// alternate mesh or substitution of a lower fidelity drawing while moving.
// Shared fixed-detail tree archetypes, instanced at measured foot, crown
// radius, height, yaw and lean. No picture planes, sprite swaps or depth sorting.
function grove(gl){
 let name='',records=[],instances=null,blocks=[];
 const forms=new Map();
 const tau=Math.PI*2;
 function shape(species,style){
  let rng=307+species*3319+style*4831;
  const random=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return (rng>>>0)/4294967296};
  const vertices=[];
  const tri=(a,b,c,material,gain)=>{for(const p of [a,b,c])vertices.push(...p,material,gain)};
  const beam=(a,b,r,r1=r,kind=95)=>{
   const circle=(point,len,i)=>[point[0]+Math.cos(i*tau/5)*len,point[1]+Math.sin(i*tau/5)*len,point[2]];
   for(let i=0;i<5;i++){
    const p=circle(a,r,i),q=circle(a,r,i+1),u=circle(b,r1,i),v=circle(b,r1,i+1);
    tri(p,q,u,kind,133);tri(v,u,q,kind,136)
   }
  };
  function crown(origin,size,tint){
   const [cx,cy,cz]=origin,[dx,dy,dz]=size;
   let prev;
   const rotation=random()*tau,n=7;
   const profile=[[.04,-.81],[.82,-.43],[1,.07],[.77,.61],[.1,1.]];
   for(const [j,[r,h]]of profile.entries()){
    const ring=[];
    for(let i=0;i<n;i++){
     const d=rotation+i*tau/n+.19*j+.13*(random()-.5);
     const extent=r*(.864+random()*.228);
     ring.push([cx+Math.cos(d)*dx*extent,cy+Math.sin(d)*dy*extent,Math.min(1,cz+dz*(h+(random()-.5)*.18))])
    }
    if(prev)for(let i=0;i<n;i++){
     const t=(i+1)%n;
     tri(prev[i],prev[t],ring[i],113,tint+j*12+random()*25);
     tri(ring[t],ring[i],prev[t],113,tint+j*12+random()*19)
    }
    prev=ring
   }
   const hi=[cx,cy,Math.min(1,cz+dz)];
   for(let i=0;i<n;i++)tri(prev[i],prev[(i+1)%n],hi,113,tint+76)
  }
  if(species===1){
   beam([0,0,-.045],[0,0,.951],.062,.012);
   // Drooping conifer boughs. Alternate radii so lobes remain visible overhead.
   for(let j=0;j<8;j++){
    const start=.176+j*.093,wide=(1.-j*.10)*(.93+.06*random()),spin=j*2.67+.19*random()+style;
    const n=17,ring=[],mid=[];
    for(let k=0;k<n;k++){
     const theta=spin+k*tau/n+(random()-.5)*.12;
     const d=wide*(k%2===0?.96+.11*random():.61+.19*random());
     const rise=wide*(k%2===0?-.03+.045*random():.012+.038*random());
     ring.push([d*Math.cos(theta),d*Math.sin(theta),start+rise]);
     mid.push([d*.45*Math.cos(theta+.11),d*.45*Math.sin(theta+.11),start+.104+(random()-.43)*.037])
    }
    const center=[0,0,j===7?1:Math.min(1,start+.207)];
    for(let i=0;i<n;i++){
     const v=(i+1)%n,t=60+j*11+random()*35;
     tri([0,0,start+.038],ring[v],ring[i],96,t-22);
     tri(ring[i],ring[v],mid[v],96,t+19);tri(mid[v],mid[i],ring[i],96,t+12);
     tri(mid[i],mid[v],center,96,t+30)
    }
   }
  }else if(species===2){
   beam([0,0,-.07],[0,0,.73],.063,.021);
   crown([0,0,.796],[.655,.62,.203],126);
   for(let j=0;j<8;j++){
    const a=j*2.399+style,dx=Math.cos(a),dy=Math.sin(a);
    const shift=.47+random()*.124,z=.53+.253*random(),r=.394+random()*.18;
    const x=dx*shift,y=dy*shift;
    beam([0,0,.204+random()*.118],[x,y,z],.033,.012);
    crown([x,y,z],[r,r*(.864+.25*random()),.157+.06*random()],76+random()*60)
   }
  }else if(species===3){
   const lean=(random()-.5)*.44,tip=[lean,.02,1.];
   beam([0,0,-.039],tip,.113,.028);
   for(let i=0;i<8;i++){
    const a=i*2.39+style,x=Math.cos(a),y=Math.sin(a),h=.28+random()*.46;
    const b=[x*.46,y*.46,h+.122],d=[x*(.6+.38*random()),y*(.6+.38*random()),Math.min(.988,h+.37)];
    beam([lean*h,0,h],b,.046,.028);beam(b,d,.028,.009);beam(b,[b[0]+y*.24,b[1]-x*.22,h+.19],.017,.002)
   }
  }else if(species===4){
   crown([0,0,.643],[.66,.67,.357],111);
   for(let j=0;j<4;j++)crown([Math.sin(j*1.57)*.45,Math.cos(j*1.57)*.45,.36+random()*.1],[.55,.52,.45],85+random()*45)
  }else{
   for(let j=0;j<10;j++){
    const a=j*2.399,c=Math.cos(a),s=Math.sin(a),d=.22+.62*random(),w=.073+.154*random();
    tri([d*c*.51+w*s,d*s*.49-w*c,-.085],[d*c*.51-w*s,d*s*.49+w*c,-.085],[d*c,d*s,.49+random()*.5],97,82+random()*76)
   }
  }
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  return {buffer,n:vertices.length/5}
 }
 function clear(){
  for(const a of forms.values()){gl.deleteVertexArray(a.array);gl.deleteBuffer(a.buffer)}
  forms.clear();blocks=[];records=[];name='';
  if(instances)gl.deleteBuffer(instances);instances=null
 }
 function bindNext(world){
  if(!world||world===name)return;
  clear();name=world;
  const data=window.Valleys?.[world]?.plants;
  if(!data?.length)return;
  const by=new Map(),width=7100;
  for(const [i,[x,y,z,h,r,s,ang,m,tx,ty]]of data.entries()){
   const form=s*10+(i%(s===5?2:4)),key=form+'-'+Math.floor(x/width)+'-'+Math.floor(y/width);
   if(!by.has(key))by.set(key,{form,values:[],l:1e6,t:1e6,r:-1e6,b:-1e6,z:-1e6,base:1e6});
   const f=by.get(key),yaw=ang*tau/360;
   f.values.push(x,y,z,h,r,Math.cos(yaw),Math.sin(yaw),m,tx,ty);
   f.l=Math.min(f.l,x-r-Math.abs(tx));f.t=Math.min(f.t,y-r-Math.abs(ty));
   f.r=Math.max(f.r,x+r+Math.abs(tx));f.b=Math.max(f.b,y+r+Math.abs(ty));
   f.z=Math.max(f.z,z+h);f.base=Math.min(f.base,z-70)
  }
  let address=0;
  for(const b of [...by.values()].sort((a,b)=>a.form-b.form)){
   b.offset=address;b.count=b.values.length/10;address+=b.values.length;blocks.push(b);
   if(!forms.has(b.form)){
    const mesh=shape(Math.floor(b.form/10),b.form%10),array=gl.createVertexArray();
    gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);
    for(let j=2;j<=4;j++){gl.enableVertexAttribArray(j);gl.vertexAttribDivisor(j,1)}
    gl.bindVertexArray(null);forms.set(b.form,{...mesh,array})
   }
  }
  records=new Float32Array(address);for(const b of blocks){records.set(b.values,b.offset);delete b.values}
  instances=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,instances);gl.bufferData(gl.ARRAY_BUFFER,records,gl.STATIC_DRAW)
 }
 function draw(where){
  if(!instances)return;
  let first=null,count=0;
  function perform(){
   if(!count)return;
   const q=forms.get(first.form);gl.bindVertexArray(q.array);
   gl.bindBuffer(gl.ARRAY_BUFFER,instances);
   gl.vertexAttribPointer(2,4,gl.FLOAT,false,40,first.offset*4);
   gl.vertexAttribPointer(3,4,gl.FLOAT,false,40,first.offset*4+16);
   gl.vertexAttribPointer(4,2,gl.FLOAT,false,40,first.offset*4+32);
   gl.drawArraysInstanced(gl.TRIANGLES,0,q.n,count);first=null;count=0
  }
  for(const f of blocks){
   const painted=where(f);
   if(!painted||first&&first.form!==f.form)perform();
   if(!painted)continue;
   if(!first)first=f;count+=f.count
  }
  perform();gl.bindVertexArray(null)
 }
 return {clear,bindNext,draw,get count(){return records.length/10}}
}

function drawOnPlate(tag,v,opt){
 if(tag>=0)return !tag||!!(tag&(opt.clockRoom||1));
 if(!v.stack)return true;
 const bits=-tag,priority=bits&v.stack.selected;
 return v.stack.bit===(priority||(bits&-bits))
}
const shadowSources=(()=>{
 const vs=vertex.replace('#version 300 es','#version 300 es\n#define LIGHT_PASS');
 const fs='#version 300 es\nprecision highp float;\nin highp float trimPlane;\nvoid main(){if(trimPlane>0.)discard;}';
 return [vs,fs]
})();
function makeSun(gl,program,canvas,trees,shadow){
 const cap=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 const size=Math.min(cap,2048);
 const tex=gl.createTexture(),frameBuffer=gl.createFramebuffer();
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.bindFramebuffer(gl.FRAMEBUFFER,frameBuffer);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 const supported=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);

 if(!gl.getProgramParameter(shadow,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(shadow));
 const uniforms=(prog,names)=>Object.fromEntries(names.map(key=>[key,gl.getUniformLocation(prog,key)]));
 const depth=uniforms(shadow,['displayBand','fineAxis','vessel','planting','sunBox','baseXY','treeMode','upper','alley','openGate','world','wallStage','heightFactor','orbit']);
 const art=uniforms(program,['sunBox','sunDepth','receives']);
 gl.uniform1i(art.sunDepth,3);
 let signature='',last=[0,0,1,1],previousDoors=null;
 function near(list,opt){
  const area=!!list[0].world;
  const {w,h,k,c,s,t,u}=opt;
  const tile=list.find(q=>q.id===opt.levelId)||list.at(-1);
  const z=area?opt.altitude||0:0;
  const [ox,oy]=tile.project([0,0,z]);
  const x=(w*.5-ox)/k,y=(h*.5-oy)/k/Math.max(.19,t);
  const tx=c*x+s*y+.54*z,ty=-s*x+c*y+.41*z;
  const r=Math.max((Math.abs(c)*w+Math.abs(s)*h/Math.max(.19,t))*.5/k,(Math.abs(s)*w+Math.abs(c)*h/Math.max(.19,t))*.5/k);
  const margin=area?Math.min(4200,Math.max(740,r*.71)):255;
  const span=Math.max(520,Math.ceil((r*1.3+margin)/256)*256);
  const grid=Math.max(64,span*.23);
  const box=[Math.round(tx/grid)*grid,Math.round(ty/grid)*grid,span,span*2/size];
  return {box,area,tile,reach:r+margin*.60}
 }
 function ensure(list,opt,items,leafArray,writeDoors){
  if(!supported||!list.length)return false;
  const {box,area,reach,tile}=near(list,opt);
  const group=area?list:[tile];
  const id=[group.map(q=>q.id).join(','),pref.trees,opt.upper,opt.alley,opt.gate,opt.clockRoom,opt.ward,!!tile.stack,opt.boat?.[0]||0,area?1:Math.round(opt.height*30),opt.t>.955].join('/');
  if(id===signature&&previousDoors===opt.hardware&&
     ((last[0]===box[0]&&last[1]===box[1]&&last[2]===box[2])||
     (Math.abs(last[0]-box[0])+reach<last[2]&&Math.abs(last[1]-box[1])+reach<last[2]&&last[2]<box[2]*1.5))){
   gl.uniform4fv(art.sunBox,last);return true
  }
  signature=id;last=box;previousDoors=opt.hardware;
  gl.useProgram(shadow);
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,frameBuffer);
  gl.viewport(0,0,size,size);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.BLEND);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.3,2.0);
  gl.uniform4fv(depth.sunBox,box);gl.uniform4f(depth.orbit,opt.c,-opt.s,opt.t,opt.u);
  gl.uniform1i(depth.world,+area);gl.uniform1i(depth.treeMode,Number(pref.trees)||0);
  gl.uniform1i(depth.upper,opt.upper||0);gl.uniform1i(depth.alley,opt.alley||0);gl.uniform1i(depth.openGate,opt.gate||0);
  gl.uniform1f(depth.heightFactor,opt.height);gl.uniform1f(depth.wallStage,opt.ward||0);
  for(const entry of group){
   const q=items.get(entry.id);if(!q)continue;
   gl.uniform2fv(depth.displayBand,entry.stack?.cut||[0,0]);
   gl.uniform1i(depth.fineAxis,Number(entry.id==='BlueCreek_2F'));gl.uniform2f(depth.vessel,entry.id==='Scene_Crossing'?opt.boat?.[0]||0:0,0);gl.uniform2f(depth.baseXY,q.x,q.y);gl.bindVertexArray(q.name);
   if(!area&&q.meta.length<=17){gl.drawElements(gl.TRIANGLES,q.n,q.type,0);continue}
    const m=q.meta,stride=q.type===gl.UNSIGNED_SHORT?2:4;
    let first=0,take=0;
    const submit=()=>{if(take)gl.drawElements(gl.TRIANGLES,take,q.type,first*stride)};
    for(let i=17;i<m.length;i+=10){
    if(m[i+9]===0||!drawOnPlate(m[i+8],entry,opt))continue;
    if(m[i+2]+.54*m[i+4]>box[0]+box[2]||m[i+5]+.54*m[i+7]<box[0]-box[2]||
       m[i+3]+.41*m[i+4]>box[1]+box[2]||m[i+6]+.41*m[i+7]<box[1]-box[2])continue;
     if(take&&first+take!==m[i]){submit();take=0}
     if(!take)first=m[i];
     take+=m[i+1]
    }
    submit()
   }
   if(area&&trees.count){
   gl.uniform1i(depth.planting,1);gl.uniform2f(depth.baseXY,0,0);
   trees.draw(f=>f.l+.54*f.base<box[0]+box[2]&&f.r+.54*f.z>box[0]-box[2]&&f.t+.41*f.base<box[1]+box[2]&&f.b+.41*f.z>box[1]-box[2]);
   gl.uniform1i(depth.planting,0)
  }
  if(opt.hardware?.v.length){
   gl.bindVertexArray(leafArray);
   writeDoors(opt.hardware);
   gl.uniform2f(depth.baseXY,0,0);
   gl.drawArrays(gl.TRIANGLES,0,opt.hardware.v.length/5)
  }
  gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindVertexArray(null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.useProgram(program);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.uniform4fv(art.sunBox,box);canvas.dataset.sun='on';
  return true
 }
 return {ensure,select(active){gl.uniform1i(art.receives,Number(active&&supported))},
  reset(){signature='';previousDoors=null},
  close(){gl.deleteProgram(shadow);gl.deleteFramebuffer(frameBuffer);gl.deleteTexture(tex)}}
}

// Filtered, tileable material grain. Seeded locally, independent of mesh boundaries.
function makeGrain(gl,program){
 const size=256,r=new Uint8Array(size*size*4);
 let state=2390971;
 const rand=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296};
 const smooth=x=>x*x*(3-2*x);
 const noise=n=>{
  const a=Float32Array.from({length:n*n},rand),at=(x,y)=>a[(y%n)*n+(x%n)];
  return (x,y)=>{
   const u=x*n/size,v=y*n/size,i=Math.floor(u),j=Math.floor(v),s=smooth(u-i),t=smooth(v-j);
   return (at(i,j)*(1-s)+at(i+1,j)*s)*(1-t)+(at(i,j+1)*(1-s)+at(i+1,j+1)*s)*t
  }
 };
 const levels=[4,8,16,32,64,128].map(noise);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=4*(x+y*size),q=levels.map(n=>n(x,y));
  r[i]=Math.round(255*(.41*q[0]+.22*q[1]+.14*q[2]+.11*q[3]+.08*q[4]+.04*q[5]));
  r[i+1]=Math.round(255*(q[2]*.30+q[3]*.30+q[4]*.23+q[5]*.17));
  r[i+2]=Math.round(255*(.55*q[5]+.45*rand()));
  r[i+3]=Math.round(255*rand())
 }
 const tex=gl.createTexture();
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,r);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(gl.getUniformLocation(program,'grain'),4);return tex
}

// Orthographic contact shadows in camera space over the static map only.
// The overlay (navigation, actors, icons) stays on its original crisp canvases.
const ambientSources=(()=>{
 const vs=`#version 300 es
 out vec2 uv;
 void main(){
   uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
   gl_Position=vec4(uv*2.-1.,0.,1.);
 }`;
 const fs=`#version 300 es
 precision highp float;
 in vec2 uv;
 uniform highp sampler2D sceneColor;
 uniform highp sampler2D elevation;
 uniform vec4 field;
 uniform vec4 radius;
 out vec4 color;
 float sampleZ(vec2 pos){return texture(elevation,pos).r;}
 float smoothDerivative(float posDelta,float negDelta){
  float d=abs(posDelta)<abs(negDelta)?posDelta:-negDelta;
  return clamp(d,-5.,5.);
 }
 float luminance(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 void main(){
  vec2 pixel=field.xy;
  vec4 center=texture(sceneColor,uv);
  vec2 p=pixel;
  if(center.a<.008){
   // Project a restrained cast shadow onto the transparent presentation surface.
   float edge=.0;
   for(int i=0;i<7;i++){
    float a=float(i)*.897598;
    edge+=texture(sceneColor,uv+pixel*vec2(cos(a)*6.-2.,sin(a)*6.+4.)*radius.w).a;
   }
   color=vec4(.018,.037,.036,edge*.06);
   return;
  }
  float z=sampleZ(uv);
  float fx=(z-sampleZ(uv+vec2(p.x,0)))*field.z;
  float bx=(z-sampleZ(uv-vec2(p.x,0)))*field.z;
  float fy=(z-sampleZ(uv+vec2(0,p.y)))*field.z;
  float by=(z-sampleZ(uv-vec2(0,p.y)))*field.z;
  vec2 nabla=vec2(smoothDerivative(fx,bx),smoothDerivative(fy,by));
  vec3 normal=normalize(vec3(-nabla,1.));
  float AO=0.,sunside=0.;
  // Symmetric rings avoid speckle and avoid temporal history or ghosting.
  vec2 dir=vec2(.91712,.39861);
  for(int i=0;i<8;i++){
   float r=mix(2.9,radius.x,(float(i)+.25)*.125);
   vec2 q=round(dir*r);
   float zr=(z-sampleZ(uv+pixel*q))*field.z;
   float zl=(z-sampleZ(uv-pixel*q))*field.z;
   vec2 dz=vec2(zr,zl);
   vec2 len=sqrt(dot(q,q)+dz*dz);
   vec2 adj=vec2(dot(q,normal.xy),-dot(q,normal.xy))+dz*normal.z;
   vec2 incidence=clamp((adj-.26)/max(len,vec2(.61))-.088,vec2(0.),vec2(1.));
   vec2 falloff=1.-smoothstep(vec2(radius.y*.16),vec2(radius.y),len);
   AO+=dot(incidence,falloff);
   dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
  }
  AO=min(.345,AO*.089)*radius.z;
  vec2 hi=pixel*.90;
  vec4 n=texture(sceneColor,uv+vec2(0,hi.y));
  vec4 s=texture(sceneColor,uv-vec2(0,hi.y));
  vec4 e=texture(sceneColor,uv+vec2(hi.x,0));
  vec4 w=texture(sceneColor,uv-vec2(hi.x,0));
  vec3 mean=(n.rgb+s.rgb+e.rgb+w.rgb)*.25;
  vec2 derivative=vec2(luminance(w.rgb-e.rgb),luminance(s.rgb-n.rgb));
  float slope=length(derivative);
  vec3 albedo=center.rgb;
  // Only soften along a contrasting edge, preserving mortar, trim and grain.
  vec2 along=vec2(-derivative.y,derivative.x)/max(slope,.0001);
  if(slope>.083){
   vec2 dp=along*pixel*.99;
   vec4 soft=.5*(texture(sceneColor,uv+dp)+texture(sceneColor,uv-dp));
   if(soft.a>.67)albedo=mix(albedo,soft.rgb,.31*smoothstep(.066,.31,slope));
  }else{
   albedo+=clamp(albedo-mean,-.063,.063)*.17;
  }
  float contour=smoothstep(1.7,9.,max(max(-fx,-bx),max(-fy,-by)));
  float edge=smoothstep(2.,10.,max(max(fx,bx),max(fy,by)));
  float sharpen=contour*(.16+.84*normal.z);
  vec3 result=albedo*(1.-AO*vec3(.957,1.,1.017))*(1.-edge*.036);
  result+=vec3(.071,.065,.051)*sharpen*(1.-AO);
  // Soft shoulder and warm bounce to keep pale paper and dark greens related.
  float y=luminance(result);
  result=mix(vec3(y),result,1.031);
  result=(result-.40)*1.052+.40;
  float peripheral=pow(length(uv-.5)*1.23,2.);
  result=mix(result,result*vec3(.93,.959,.964),peripheral);
  color=vec4(result,center.a);
 }`;
 return [vs,fs]
})();
function makeAmbient(gl,scene,canvas,compiled){
 let shader=null,tex=null,depth=null,frame=null,vao=null,active=false;
 let lastW=0,lastH=0,uf,ur,failed=false;
 function clear(){
  if(tex)gl.deleteTexture(tex);
  if(depth)gl.deleteTexture(depth);
  if(frame)gl.deleteFramebuffer(frame);
  tex=depth=frame=null;lastW=lastH=0
 }
 function dispose(){
  clear();if(compiled){gl.deleteProgram(compiled);compiled=null}
  if(vao)gl.deleteVertexArray(vao);shader=vao=null
 }
 function program(){
  shader=compiled;
  if(!gl.getProgramParameter(shader,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(shader));
  vao=gl.createVertexArray();gl.useProgram(shader);
  const value=n=>gl.getUniformLocation(shader,n);
  gl.uniform1i(value('sceneColor'),8);gl.uniform1i(value('elevation'),9);
  uf=value('field');ur=value('radius');gl.useProgram(scene);
 }
 function layer(unit,format,filter,w,h){
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
  for(const code of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,code,gl.CLAMP_TO_EDGE);
  for(const code of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,code,filter);
  gl.texStorage2D(gl.TEXTURE_2D,1,format,w,h);
  return t
 }
 function begin(w,h){
  if(failed)return;
  try{
   if(!shader)program();
   if(lastW!==w||lastH!==h){
    clear();tex=layer(8,gl.RGBA8,gl.LINEAR,w,h);
    depth=layer(9,gl.DEPTH_COMPONENT24,gl.NEAREST,w,h);
    frame=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('offscreen colour or depth not supported');
    lastW=w;lastH=h
   }
   gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
   active=true;canvas.dataset.ambient='on'
  }catch(e){
   active=false;failed=true;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(scene);dispose();
   canvas.dataset.ambient='off';console.warn('接触阴影已停用',e.message)
  }
 }
 function end(opt,world){
  if(!active)return;
  const scale=lastW/opt.w,dp=opt.k*scale;
  const radius=Math.min(29*scale,Math.max(4.9,(world?218:80)*dp));
  const falloff=Math.max(13.,Math.min(180*scale,(world?544:186)*dp));
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(shader);
  gl.uniform4f(uf,1/lastW,1/lastH,(world?245760:68000)*dp,dp);
  gl.uniform4f(ur,radius,falloff,world?.96:1.03,scale);
  gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,depth);
  gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindVertexArray(null);gl.useProgram(scene);gl.enable(gl.DEPTH_TEST);
  active=false
 }
 return {begin,end,close:dispose}
}

// Reusable physical finishes. Each layer is a neutral, original relief pattern,
// separate from the local measurements used to pick a finish and an albedo.
// R = value, G = accent, BA = shallow bevel normal. All modules are in cm.
let chartCache=null;
function buildChart(){
 if(chartCache)return chartCache;
 const n=384,N=n*n;
 const frames=[],scale=[];
 const frac=x=>x-Math.floor(x),edge=x=>Math.abs(frac(x+.5)-.5);
 const hash=(a,b)=>{let h=Math.imul(a+1063,11734181)^Math.imul(b+45277,118178349);h=Math.imul(h^(h>>>13),1979339339);return ((h^(h>>>16))&65535)/65535};
 const clamp=v=>v<0?0:v>1?1:v;
 const create=(w,h,action,emboss=.35)=>{
  const id=frames.length,row=new Uint8Array(N*4),grey=new Float32Array(N);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=y*n+x,k=i*4;
   const gray=action((x+.5)/n,(y+.5)/n,row,k);
   grey[i]=gray;
   row[k]=Math.round(180*clamp(gray/1.405)*1.405);
  }
  for(let y=0;y<n;y++){
   const j=y*n,above=(y===0?n-1:y-1)*n,below=(y===n-1?0:y+1)*n;
   for(let x=0;x<n;x++){
    const ix=(j+x)*4;
    const sx=grey[j+(x+1)%n]-grey[j+(x+n-1)%n],sy=grey[below+x]-grey[above+x];
    row[ix+2]=Math.round(clamp(.5+emboss*sx)*255);
    row[ix+3]=Math.round(clamp(.5+emboss*sy)*255)
   }
  }
  scale[id]=[1/w,1/h,id];frames.push(row);return id
 };
 const flat=create(48,48,()=>1.);
 const timber=(x,y)=>1.+.052*Math.sin(6.283185*(y*37+.27*Math.sin(x*18.8495+y*8.1)))+.098*(hash(Math.floor(x*43),Math.floor(y*142))-.5)+.062*(hash(3,Math.floor(y*16))-.5);
 const wood=create(237,121,timber,.145);
 const planks=create(504,204,(x,y)=>{
  const j=Math.floor(y*12),u=x*4+(j%3)*.331,i=Math.floor(u)%4;
  const joint=Math.min(edge(u)*126,edge(y*12)*17),tone=hash(i,j)-.5;
  const stamp=Math.hypot(edge(u)*126-3,edge(y*12)*17-3.1);
  return timber(x,y+tone*.02)+tone*.175-.252*clamp(1.12-joint)+.063*clamp(1.-Math.abs(joint-1.35)*2.)-.49*clamp(1.-stamp)
 },.265);
 const parquet=create(192,192,(x,y)=>{
  const u=x*4,v=y*4;const alt=(Math.floor(u)+Math.floor(v))%2;
  const line=alt?u:v;
  const length=Math.min(edge(line*4)*12.,edge(alt?v:u)*48.);
  return (alt?timber(y,x):timber(x,y))+.23*(hash(Math.floor(u*(alt?4:1)),Math.floor(v*(alt?1:4)))-.5)-.25*clamp(1.11-length*1.65)
 },.3);
 const tiles=create(288,288,(x,y,b,k)=>{
  x*=8;y*=8;const i=Math.floor(x),j=Math.floor(y),d=Math.min(edge(x),edge(y));
  b[k+1]=255*((i+j)%2);
  return 1.+.067*(hash(i,j)-.5)-.297*clamp(1.35-d*66.)+.081*clamp(1.-Math.abs(d-.027)*47.)
 },.265);
 const carpet=create(200,200,(x,y)=>{
  const d=Math.min(edge((x-y)*5),edge((x+y)*5));
  const pin=Math.min(edge((x-y)*5+.1),edge((x+y)*5+.1));
  return 1.01+.14*clamp(1.-d*41)-.05*clamp(1.-pin*56)+.136*(hash(Math.floor(x*345),Math.floor(y*345))-.5)
 },.065);
 const plate=create(408,408,(x,y)=>{
  const a=edge(3*x)*136,b=edge(3*y)*136;
  return 1.-.383*clamp(1.32-Math.min(a,b)*.55)+.12*clamp(1.5-Math.abs(Math.min(a,b)-2.7))-.48*clamp(2.1-Math.hypot(a-7,b-7))
 },.38);
 const pavement=create(568,568,(x,y)=>{
  const a=edge(4*x)*142,b=edge(4*y)*142;
  const cell=hash(Math.floor(4*x),Math.floor(4*y));
  return 1.01+.085*(cell-.5)-.28*clamp(1.4-Math.min(a,b)*.8)+.074*clamp(1.1-Math.abs(Math.min(a,b)-2.25))
 },.31);
 const brick=create(254,210,(x,y,b,k)=>{
  const j=Math.floor(y*20),offset=(j&1)*.5;
  const i=Math.floor(x*10+offset)%10;
  const d=Math.min(edge(x*10+offset)*25.4,edge(y*20)*10.5);
  const tint=hash(i,j);
  b[k+1]=Math.round(255*clamp(1.39-d*1.46));
  return 1.+(tint-.489)*.233-.16*clamp(1.-d*.89)
 },.396);
 const slate=create(280,230,(x,y)=>{
  const j=Math.floor(y*10),u=x*10+.5*(j&1);
  const d=Math.min(edge(u)*28,edge(y*10)*23);
  return .985+.19*(hash(Math.floor(u)%10,j)-.5)-.34*clamp(1.23-d)+.116*clamp(1.-Math.abs(frac(y*10)*23-1.75))
 },.41);
 const felt=create(612,420,(x,y)=>{
  const ix=Math.floor(x*6),dy=frac(y+.51*hash(ix,2));
  const d=edge(x*6)*102;
  return 1.+.057*(hash(ix,4)-.5)+.06*(hash(Math.floor(x*370),Math.floor(y*370))-.5)-.14*clamp(1.35-d*.79)-.072*clamp(1-dy*180)
 },.23);
 const zinc=create(426,456,(x,y)=>{
  const d=edge(x*6)*71;
  return 1.-.29*clamp(1.41-d*.58)+.146*clamp(1.1-Math.abs(d-2.88))-.104*clamp(1.-edge(y)*326.)
 },.34);
 const siding=create(272,180,(x,y)=>timber(x,y)-.29*clamp(1.18-edge(y*10)*15.)+.092*clamp(1-Math.abs(frac(y*10)-.09)*17),.28);
 const grate=create(90,90,(x,y)=>1.-.49*clamp(2.-Math.min(edge(9*x),edge(9*y))*13.),.43);
 const vents=create(94,72,(x,y)=>.83+.21*Math.cos(6.283185*y*8)-.27*clamp(1.5-edge(y*8)*9.),.42);
 const cloth=create(203,126,(x,y,b,k)=>{
  b[k+1]=Math.round(255*clamp((.098-edge(7*x))*40.));
  return 1.-.13*clamp(1.-edge(x)*104.)+.061*(hash(Math.floor(x*310),Math.floor(y*310))-.5)
 },.08);
 const runner=create(304,304,(x,y)=>.95+.04*(hash(Math.floor(x*350),Math.floor(y*350))-.45)-.15*clamp(1.-edge((x+y)*7)*31.),.098);
 const data=new Uint8Array(frames.length*N*4);
 for(const [i,buf]of frames.entries())data.set(buf,i*N*4);
 const records=new Float32Array(256*4*3);
 const rgb=h=>[0,2,4].map(s=>parseInt(h.slice(s,s+2),16)/255);
 function set(ids,h,motif=flat,j=h,amount=.09,dx=1,dy=1){
  for(const id of Array.isArray(ids)?ids:[ids]){
   const c=rgb(h||'000000'),d=rgb(j||h||'000000'),[sx,sy,idx]=scale[motif];
   records.set([...c,h?0:1],id*4);
   records.set([...d,amount],(256+id)*4);
   records.set([sx*dx,sy*dy,idx,0],(512+id)*4);
  }
 }
 set(Array.from({length:256},(_,i)=>i),'526761');
 set([16,20,41,49,65,73,127],null);
 set(1,null,brick);set(2,null,flat,null,.163);set(11,null,wood);
 set(64,null,siding);set(66,null,cloth);set(67,null,slate);set(69,null,felt,null,.128);
 set(70,null,zinc);set(79,null,vents);
 set(3,'516766',flat,'738680');set([4,23,24,56,59],'895938',wood,'bb8752');
 set(5,'cecec0');set(6,'536653',flat,'7a794f');set(7,'bfb49f');
 set([8,55],'354748');set([9,27,42,43],'4e6565',flat,'6a8480');
 set([10,33,35,63],'994231');set([12,52,53],'31583f',flat,'667e50');
 set([13,15],'4b463b');set(14,'83837a');set([17,26,58,34,36,71],'e3a347');
 set(19,'ef8032');set(21,'476a70');set(22,'a97642',planks);
 set([25,37,78],'64442c',wood,'a87143');set([29,39],'47605d');
 set(32,'ddd0b4');set([38,107,112],'334851',flat,'4a6b6d');
 set(44,'99988c',flat,'b7ae99');set(45,'c99a46');set(46,'d0ceba');set(47,'394345');set(48,'233032');
 set(68,'667371');set(72,'98543f');set([74,75],'395953');set(76,'202a28');set(77,'7f8077',runner);
 set([94,101],'605d56',flat,'919084',.216);set(95,'503f32',wood);
 set(96,'1f3f34',flat,'537459');set([97,113],'324e37',flat,'7e8f58');
 set(100,'948f82');set(104,'92836e',brick,'bbae96');set(124,'875242',brick,'b7815b');
 set(105,'636b6e',felt,'737571');set([106,108],'bcaf98',flat,'cdbb9e');
 set(117,'464e50',flat,'667472');set(120,'c4b999');set(121,'7c5943',wood,'9a734b');
 set(109,'8b8678',brick);set(123,'a09983',tiles,'a09983',.09,.75,.75);
 set(129,'ad8360',planks);set(130,'a07957',planks);set(131,'b48456',parquet);
 set(132,'b7b4a0',tiles,null,.09,.90,.90);set(133,'bcbaa5',tiles,null,.09,1.24,1.24);
 set(134,'bdb097',tiles,null,.09,.548,.548);set(135,'996d56',carpet);set(136,'845743',carpet);
 set(137,'626055',plate);set(138,'575854',grate);set(139,'948f82',flat,null,.22);
 set(140,'b6baa7',tiles,null,.09,1.16,1.16);set(141,'856649',planks);
 set(142,'72876f',flat,null,.19);set(143,'798285',zinc);set(144,'aca796',flat,null,.21);
 set(145,'8e886d',flat,null,.22);
 set(146,'a6b0a7',tiles,null,.09,.9,.9);set(147,'848683',tiles,null,.09,.72,.72);
 set(148,'a5aca4',tiles,null,.09,.55,.55);
 set(149,'938978',brick);set(150,'a19a85',pavement);
 set(151,'d8c5a5');set(152,'68523e',siding);set(153,'547f7f',tiles);
 set(154,'c7ccb6',tiles);set(155,'decfb4');set(156,'d7dac8');
 set(157,'7d603a');set(158,'5a4433');set(159,'b39870');
 set(160,'843f2b');set(161,'91867c',brick);
 set(164,'555756');set(162,'aabfb2',tiles,null,.088,1.24,1.24);
 ['808080','bab8ad','947d63','71868a','594a3a','565e5c','945f48','808b62'].forEach((v,k)=>set(170+k,v));
 return chartCache={n,data,depth:frames.length,records};
}
function attachChart(gl,program){
 const {n,data,depth,records}=buildChart();
 const chart=gl.createTexture(),patterns=gl.createTexture();
 gl.uniform1i(gl.getUniformLocation(program,'chart'),10);
 gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,chart);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,256,3,0,gl.RGBA,gl.FLOAT,records);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 gl.uniform1i(gl.getUniformLocation(program,'patterns'),11);
 gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_2D_ARRAY,patterns);
 gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.floor(Math.log2(n))+1,gl.RGBA8,n,n,depth);
 gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,0,n,n,depth,gl.RGBA,gl.UNSIGNED_BYTE,data);
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
 return ()=>{gl.deleteTexture(patterns);gl.deleteTexture(chart)}
}

// Build the reusable material fields while the browser is compiling the
// lighting program and inflating local geometry. The worker contains no input
// filenames or URLs and transfers ownership of the resulting typed arrays.
let chartTask;
function warmChart(){
 if(chartCache)return chartCache;
 if(chartTask)return chartTask;
 chartTask=new Promise(resolve=>{
  let task,url,timer,closed=false;
  const finish=value=>{
   if(closed)return;
   closed=true;task?.terminate();if(url)URL.revokeObjectURL(url);
   clearTimeout(timer);
   if(value&&value.data?.length===value.n*value.n*value.depth*4&&value.records?.length===3072)chartCache=value;
   resolve(chartCache||buildChart());
  };
  try{
   const code='let chartCache;'+buildChart.toString()+';const r=buildChart();postMessage(r,[r.data.buffer,r.records.buffer]);';
   url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
   task=new Worker(url);
   task.onmessage=e=>finish(e.data);
   task.onerror=e=>{e.preventDefault();finish(null)};
   timer=setTimeout(()=>finish(null),3900)
  }catch{finish(null)}
 });
 return chartTask
}
// Keep visibility computation on the GPU. One oriented quad for each
// projected route segment; max blending gives a continuous round-capped
// stroke at junctions, regardless of the number of overlapping segments.
const visibilitySources=(()=>{
 const vert=`#version 300 es
 precision highp float;
 layout(location=0) in vec4 ends;
 uniform vec2 extent;
 uniform float band;
 out vec2 distanceXY;
 flat out float segmentLength;
 void main(){
   vec2 a=ends.xy,d=ends.zw-a;
   float n=length(d);segmentLength=n;
   vec2 u=n>.0001?d/n:vec2(1.,0.);
   vec2 v=vec2(-u.y,u.x);
   int i=gl_VertexID;
   float pad=.5*band+4.;
   float ax=(i==1||i==2||i==4)?n+pad:-pad;
   float ay=(i==2||i==4||i==5)?pad:-pad;
   distanceXY=vec2(ax,ay);
   vec2 xy=a+u*ax+v*ay;
   gl_Position=vec4(2.*xy/extent-1.,0.,1.);
 }`;
 const frag=`#version 300 es
 precision highp float;
 uniform float band;
 in vec2 distanceXY;
 flat in float segmentLength;
 out vec4 result;
 void main(){
   float d=length(vec2(distanceXY.x-clamp(distanceXY.x,0.,segmentLength),distanceXY.y));
   float edge=max(.5,fwidth(d)*.58);
   float r=band*.5;
   // These are the optical coverage values of the same 12 strokes used
   // by the Canvas fallback. They never depend on the active world tile.
   const float extent[12]=float[12](1.,.88,.77,.66,.56,.46,.38,.32,.25,.19,.145,.105);
   const float density[12]=float[12](.028,.041,.047,.064,.071,.082,.09,.12,.15,.15,.21,.30);
   float a=.0;
   for(int j=0;j<12;j++){
    float reach=max(1.5,r*extent[j]);
    float layer=1.-smoothstep(reach-edge,reach+edge,d);
    a+=(1.-a)*density[j]*layer;
   }
   result=vec4(0.,0.,0.,a);
 }`;
 return [vert,frag]
})();
function makeVisibility(gl,program,texture,compiled){
 let prog=null,vao=null,fbo=null,segments=null,lastW=0,lastH=0,failed=false;
 let buf=new Float32Array(384),size=null,girth=null;
 function init(){
  prog=compiled;
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  size=gl.getUniformLocation(prog,'extent');girth=gl.getUniformLocation(prog,'band');
  fbo=gl.createFramebuffer();vao=gl.createVertexArray();segments=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,segments);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);
  gl.vertexAttribDivisor(0,1);gl.bindVertexArray(null)
 }
 function close(){
  if(compiled){gl.deleteProgram(compiled);compiled=null}
  if(fbo)gl.deleteFramebuffer(fbo);
  if(segments)gl.deleteBuffer(segments);
  if(vao)gl.deleteVertexArray(vao);
  prog=vao=fbo=segments=null;lastW=0;lastH=0
 }
 function draw(path,w,h,band,ww,hh){
  if(failed||gl.isContextLost())return false;
  try{
   if(!prog)init();
   gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
   if(lastW!==ww||lastH!==hh){
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,ww,hh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('route visibility target');
    lastW=ww;lastH=hh
   }
   gl.bindTexture(gl.TEXTURE_2D,null);
   if(buf.length<path.length*4)buf=new Float32Array(path.length*6);
   let off=0;
   for(const e of path){
    const xa=e.p[0],ya=e.p[1],xb=e.q[0],yb=e.q[1];
    if(Math.max(xa,xb)<-band||Math.max(ya,yb)<-band||Math.min(xa,xb)>w+band||Math.min(ya,yb)>h+band)continue;
    buf[off++]=xa;buf[off++]=ya;buf[off++]=xb;buf[off++]=yb
   }
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,segments);
   gl.bufferData(gl.ARRAY_BUFFER,buf.subarray(0,off),gl.DYNAMIC_DRAW);
   gl.useProgram(prog);gl.uniform2f(size,w,h);gl.uniform1f(girth,band);
   gl.viewport(0,0,ww,hh);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);
   if(off)gl.drawArraysInstanced(gl.TRIANGLES,0,6,off/4);
   return true
  }catch(e){
   failed=true;close();return false
  }finally{
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);
   gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(null);gl.useProgram(program);
   gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,texture)
  }
 }
 return {draw,invalidate(){lastW=0;lastH=0},close}
}

// Submit all shader pairs in one pass. Defer status reads until the
// parallel compiler has finished. No shader, sample or material is removed.
function startProgram(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'high-performance',premultipliedAlpha:false,depth:true,preserveDrawingBuffer:true});
 if(!gl)throw fail();
 const parallel=gl.getExtension('KHR_parallel_shader_compile');
 function link([vs,fs]){
  const prog=gl.createProgram();
  for(const [kind,source]of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const sh=gl.createShader(kind);gl.shaderSource(sh,source);gl.compileShader(sh);
   gl.attachShader(prog,sh);gl.deleteShader(sh)
  }
  gl.linkProgram(prog);return prog
 }
 const programs=[[vertex,fragment],shadowSources,ambientSources,visibilitySources].map(link);
 const [prog,shadow,ambient,mask]=programs;
 let stopped=false,frame=0,done;
 const ready=new Promise(resolve=>{
  done=resolve;
  function check(){
   if(stopped||gl.isContextLost()||!parallel||programs.every(p=>gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR)))resolve();
   else frame=requestAnimationFrame(check)
  }
  frame=requestAnimationFrame(check)
 });
 return {gl,prog,shadow,ambient,mask,ready,stop(){
  if(stopped)return;stopped=true;cancelAnimationFrame(frame);done();
  if(!gl.isContextLost())for(const program of programs)gl.deleteProgram(program)
 }}
}
// Crossing over to the paper reader for a moment should not recompile
// programs. Keep one idle renderer, never the other floors or any actor.
let primed=null,warmFrame=0,viewers=0,parked=null;
function discardParked(){
 const slot=parked;
 if(!slot)return;
 parked=null;clearTimeout(slot.timer);
 slot.renderer.close();FigureStage.give(slot.canvas)
}
window.addEventListener('pagehide',discardParked);
document.addEventListener('visibilitychange',()=>{if(document.hidden)discardParked()});
function dropPrime(){
 cancelAnimationFrame(warmFrame);warmFrame=0;
 if(!primed)return;
 const p=primed;primed=null;clearTimeout(p.timer);p.job?.stop();FigureStage.give(p.canvas)
}
function warmRenderer(){
 if(viewers||primed||parked||warmFrame||!window.FigureStage||document.hidden||pref.mode!=='scene')return;
 warmFrame=requestAnimationFrame(()=>{
  warmFrame=0;if(viewers||primed||parked||document.hidden||pref.mode!=='scene')return;
  const slot={lost:null};
  slot.canvas=FigureStage.take('architecture',()=>{if(slot.lost)slot.lost();else if(primed===slot)dropPrime()});
  primed=slot;
  try{slot.job=startProgram(slot.canvas);slot.timer=setTimeout(dropPrime,30000)}catch{dropPrime()}
 })
}
 function pipeline(canvas,{gl,prog,ambient:occlusionProgram,shadow,mask}){
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0,0,0,0);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  const loc=Object.fromEntries(['displayBand','fineAxis','mapScale','vessel','ground','survey','hasSurvey','planting','baseXY','lens','orbit','setting','street','opacity','light','heightFactor','wallStage','shadow','openGate','upper','alley','automatic','pathField','viewport','inspectArea','world','depthShift','treeMode'].map(k=>[k,gl.getUniformLocation(prog,k)]));
  function texture(unit,w,h,data,repeat){
   const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
   for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
   gl.texImage2D(gl.TEXTURE_2D,0,unit===1?gl.RG8:gl.R8,w,h,0,unit===1?gl.RG:gl.RED,gl.UNSIGNED_BYTE,data);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.generateMipmap(gl.TEXTURE_2D);return t
  }
gl.uniform1i(loc.shadow,1);gl.activeTexture(gl.TEXTURE1);
  gl.uniform1i(loc.pathField,5);
  gl.uniform1i(loc.survey,2);
  const coords=gl.getUniformLocation(prog,'groundMap'),hasWorld=gl.getUniformLocation(prog,'hasWorld');
  const exterior=gl.getUniformLocation(prog,'exterior');
  gl.uniform1i(exterior,6);
  let sceneKey='',siteTexture=null;
  function releaseWorld(){
   if(siteTexture)gl.deleteTexture(siteTexture);
   siteTexture=null;sceneKey=''
  }
  function useWorld(name){
   const ref=datasets.get(name);
   if(!ref){
    gl.uniform1i(hasWorld,0);
    gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,emptyTex);
    return
   }
   if(sceneKey!==name){
    releaseWorld();sceneKey=name;
    siteTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D,siteTexture);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,ref.w,ref.h,0,gl.RGBA,gl.UNSIGNED_BYTE,ref.raw);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D)
   }else{gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,siteTexture)}
   gl.uniform4fv(coords,ref.map);gl.uniform1i(hasWorld,1)
  }

  const ambient=makeAmbient(gl,prog,canvas,occlusionProgram);
  const forgetChart=attachChart(gl,prog);
  const trees=grove(gl),lamp=makeSun(gl,prog,canvas,trees,shadow),grainTex=makeGrain(gl,prog);
  const paintTex=gl.createTexture();gl.activeTexture(gl.TEXTURE7);
  gl.bindTexture(gl.TEXTURE_2D,paintTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([31,31,30,255,42,42,41,255,55,55,54,255,67,67,65,255,77,77,75,255,88,88,86,255,99,99,97,255,110,111,107,255,123,124,120,255,136,137,133,255,148,149,145,255,161,162,157,255,175,175,170,255,190,190,185,255,209,209,203,255,230,230,224,255,32,31,28,255,44,42,38,255,57,55,50,255,70,67,61,255,80,77,70,255,92,88,81,255,103,99,91,255,115,110,101,255,129,123,113,255,142,136,124,255,155,148,135,255,168,161,147,255,182,174,159,255,198,189,173,255,217,208,190,255,239,229,210,255,34,30,27,255,46,41,36,255,60,54,47,255,73,66,58,255,84,76,66,255,96,87,76,255,108,97,85,255,120,108,95,255,134,121,106,255,148,134,117,255,161,145,128,255,175,158,139,255,189,171,150,255,206,186,163,255,226,204,179,255,249,225,197,255,36,29,24,255,49,40,33,255,65,52,43,255,79,63,53,255,90,73,61,255,103,83,69,255,116,93,78,255,129,104,87,255,144,116,97,255,160,128,107,255,174,140,116,255,189,152,127,255,204,164,137,255,222,178,149,255,244,196,164,255,255,216,180,255,39,28,22,255,53,38,29,255,70,50,38,255,85,61,47,255,97,70,54,255,111,80,61,255,125,90,69,255,139,100,77,255,156,112,86,255,172,124,95,255,187,135,103,255,204,146,112,255,220,158,121,255,239,172,132,255,255,189,145,255,255,208,160,255,43,26,19,255,59,35,26,255,77,46,34,255,93,56,42,255,107,65,48,255,123,74,55,255,138,83,62,255,153,93,68,255,171,104,77,255,189,115,85,255,206,125,92,255,224,136,100,255,242,147,108,255,255,159,118,255,255,175,129,255,255,193,142,255,46,24,18,255,62,33,25,255,81,43,32,255,99,53,39,255,114,60,45,255,130,69,51,255,147,78,58,255,163,86,64,255,182,97,72,255,201,107,80,255,219,116,87,255,238,126,94,255,255,137,102,255,255,148,111,255,255,163,122,255,255,180,134,255,47,22,18,255,64,30,25,255,83,40,32,255,102,49,39,255,117,56,45,255,133,64,51,255,150,72,58,255,167,80,64,255,187,89,72,255,206,98,79,255,225,107,86,255,244,117,94,255,255,126,102,255,255,137,110,255,255,151,121,255,255,166,134,255,50,21,16,255,67,28,21,255,88,37,28,255,108,45,34,255,124,52,39,255,141,59,45,255,159,67,51,255,177,74,56,255,197,83,63,255,218,92,69,255,238,100,76,255,255,109,82,255,255,117,89,255,255,128,97,255,255,140,106,255,255,155,117,255,47,28,15,255,64,38,20,255,84,50,27,255,102,61,33,255,117,70,37,255,134,80,43,255,151,90,48,255,168,100,54,255,188,112,60,255,207,124,66,255,226,135,72,255,246,146,78,255,255,158,85,255,255,172,92,255,255,189,101,255,255,208,112,255,32,32,21,255,44,43,29,255,57,56,38,255,69,68,46,255,80,79,53,255,91,90,61,255,103,101,68,255,114,112,76,255,128,126,85,255,141,139,94,255,153,151,102,255,167,164,111,255,180,178,120,255,196,193,130,255,216,212,143,255,237,234,158,255,25,33,25,255,34,44,34,255,44,58,44,255,54,71,54,255,62,81,62,255,70,93,71,255,79,104,80,255,88,116,89,255,98,130,99,255,109,143,110,255,118,156,120,255,129,170,130,255,139,183,141,255,151,199,153,255,166,219,168,255,183,241,185,255,23,33,32,255,32,45,44,255,41,59,57,255,51,71,69,255,58,82,80,255,66,94,91,255,75,105,103,255,83,117,114,255,93,131,127,255,103,145,141,255,112,158,153,255,121,171,167,255,131,185,180,255,143,201,196,255,157,222,215,255,173,244,237,255,22,33,35,255,30,44,48,255,39,58,62,255,48,71,76,255,55,81,87,255,63,93,100,255,70,104,112,255,78,116,125,255,87,130,140,255,97,143,154,255,105,156,168,255,114,170,183,255,124,184,198,255,134,199,215,255,148,219,236,255,163,242,255,255,25,32,36,255,34,43,48,255,45,56,63,255,54,68,77,255,62,79,89,255,71,90,101,255,80,101,114,255,89,112,127,255,100,126,142,255,110,139,157,255,120,151,170,255,130,164,185,255,141,178,200,255,153,193,218,255,168,212,240,255,185,234,255,255,29,31,33,255,39,42,45,255,51,55,59,255,63,67,72,255,72,77,82,255,82,89,94,255,93,100,106,255,103,111,117,255,115,124,131,255,127,137,145,255,138,149,158,255,151,162,172,255,163,175,186,255,177,190,202,255,194,209,222,255,214,230,245,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.uniform1i(gl.getUniformLocation(prog,'pigments'),7);
  const emptyTex=texture(2,1,1,new Uint8Array([0]),false);
  const pathCanvas=document.createElement('canvas'),pathInk=pathCanvas.getContext('2d');
  const lineTexture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,lineTexture);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  const visibility=makeVisibility(gl,prog,lineTexture,mask);
  let maskSet=null;
  function updateTrack(track,q){
   if(maskSet===track)return;
   const [,x,y,l,t,w,h,d]=q.meta;pathCanvas.width=w;pathCanvas.height=h;
   pathInk.setTransform(1/d,0,0,1/d,-(x+l)/d,-(y+t)/d);
   pathInk.lineJoin='round';pathInk.lineCap='round';
   pathInk.beginPath();
   for(const seg of track){
    if(Math.abs(seg.a[2])>37||Math.abs(seg.b[2])>37)continue;
    pathInk.moveTo(seg.a[0],seg.a[1]);pathInk.lineTo(seg.b[0],seg.b[1])
   }
   for(const [width,t]of [[124,.11],[99,.28],[80,.54],[64,1]]){
    pathInk.lineWidth=width;pathInk.strokeStyle='rgba(0,0,0,'+t+')';pathInk.stroke()
   }
   gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,lineTexture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pathCanvas);
   visibility.invalidate();maskSet=track
  }
  function screenPath(path,w,h,k){
   maskSet=null;
   const r=Math.min(.5,720/Math.max(w,h)),ww=Math.max(1,Math.round(r*w)),hh=Math.max(1,Math.round(r*h));
   const extent=k<.009?8:Math.min(288,Math.max(62,1420*k+49));
   if(visibility.draw(path,w,h,extent,ww,hh)){
    canvas.dataset.visibility='gpu';return
   }
   canvas.dataset.visibility='cpu';
   if(pathCanvas.width!==ww||pathCanvas.height!==hh){pathCanvas.width=ww;pathCanvas.height=hh}
   pathInk.setTransform(1,0,0,1,0,0);pathInk.clearRect(0,0,ww,hh);
   pathInk.setTransform(ww/w,0,0,hh/h,0,0);
   pathInk.lineJoin='round';pathInk.lineCap='round';pathInk.beginPath();
   for(const e of path){pathInk.moveTo(...e.p);pathInk.lineTo(...e.q)}

   for(const [scale,t] of [[1,.028],[.88,.041],[.77,.047],[.66,.064],[.56,.071],[.46,.082],[.38,.09],[.32,.12],[.25,.15],[.19,.15],[.145,.21],[.105,.30]]){
    pathInk.strokeStyle='rgba(0,0,0,'+t+')';pathInk.lineWidth=Math.max(3,extent*scale);pathInk.stroke()
   }
   gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,lineTexture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pathCanvas);
  }
  const leafArray=gl.createVertexArray(),leafBuffer=gl.createBuffer();
  gl.bindVertexArray(leafArray);gl.bindBuffer(gl.ARRAY_BUFFER,leafBuffer);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);
  gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);
  gl.bindVertexArray(null);let currentLeaves=null;
  function writeDoors(hw){
   if(currentLeaves===hw)return;
   gl.bindBuffer(gl.ARRAY_BUFFER,leafBuffer);
   if(hw.prior&&currentLeaves?.stamp===hw.prior){
    for(const [from,count]of hw.changes)if(count)gl.bufferSubData(gl.ARRAY_BUFFER,from*4,hw.v,from,count)
   }else gl.bufferData(gl.ARRAY_BUFFER,hw.v,gl.DYNAMIC_DRAW);
   currentLeaves=hw
  }
  // Budgets apply to *spare* plates. The visible set is always complete,
  // including high-detail rooms that are larger than the reuse allowance.
  const items=new Map(),limit=(lowMemory?54:touchDevice?78:116)*1024*1024;
  let stamp=0,allocated=0,wanted=new Set(),spare=0;
  function sizeOf(v){
   return v.vertices.byteLength+v.index.byteLength+
    Math.ceil((v.shade.byteLength+(v.surface?.byteLength||0))*4/3)
  }
  function discard(id,slot){
   slot.remove();items.delete(id);allocated-=slot.cost;metrics.gpuEvictions++
  }
  function trim(extra=0,force=false){
   const cold=[];
   for(const [id,v]of items){
    if(wanted.has(id))continue;
    // CPU triangles are only consulted by the *current* room's actor
    // occlusion pass. Never pin a second copy in the GPU cache.
    v.geometry=null;v.small=true;
    cold.push([id,v])
   }
   cold.sort((a,b)=>(a[1].lastFocus||0)-(b[1].lastFocus||0)||a[1].used-b[1].used);
   while(cold.length&&(force||allocated+extra>limit||cold.length>(touchDevice?2:4))){
    const [id,v]=cold.shift();discard(id,v)
   }
   spare=cold.length;metrics.gpuBytes=allocated
  }
  function select(keys){
   wanted=new Set(keys.map(v=>v.id));
   trim()
  }
  function install(list,staged){
   for(const v of list){
    let m=items.get(v.id);
    if(!m){
     const cost=sizeOf(v);
     if(allocated+cost>limit&&spare)trim(cost);
     m=bind(v,staged);m.cost=cost;
     allocated+=cost;items.set(v.id,m);metrics.gpuUploads++
    }else{
     metrics.gpuHits++;
     if(v.small)m.geometry=null;
     else if(!m.geometry&&v.vertices&&!v.world){
      m.geometry={v:v.vertices,i:v.index,x:v.x,y:v.y,ranges:v.id==='BlueCreek_2F'?v.meta:null}
     }
     m.small=v.small
    }
    m.used=++stamp;if(!v.small)m.lastFocus=stamp;
   }
   metrics.gpuBytes=allocated;

  }
  function releaseCold(){trim(0,true)}
  // Large, lossless meshes use fixed-size transfers. Share a time budget
  // across flights so a whole stack cannot monopolise the render thread.
  const chunkBytes=(touchDevice?2:4)*1024*1024;
  let frameWait=null,tickStart=0,bytesThisTick=0;
  function nextSlice(){
   if(!frameWait)frameWait=new Promise(resolve=>requestAnimationFrame(()=>{
    frameWait=null;tickStart=performance.now();bytesThisTick=0;resolve()
   }));
   return frameWait
  }
  async function upload(v,valid){
   if(!valid())return false;
   if(items.has(v.id)){install([v]);return true}
   if(!tickStart||performance.now()-tickStart>30){
    tickStart=performance.now();bytesThisTick=0
   }
   const cost=sizeOf(v);
   if(allocated+cost>limit&&spare)trim(cost);
   if(bytesThisTick&&(performance.now()-tickStart>5||bytesThisTick>=chunkBytes*3))await nextSlice();
   if(!valid())return false;
   if(cost<=chunkBytes*2){
    install([v]);bytesThisTick+=cost;return true
   }
   // Bind the upload targets individually. A draw can occur between
   // slices, so no half-initialised VAO is ever reachable by draw().
   const a=gl.createBuffer(),b=gl.createBuffer();
   let complete=false;
   try{
    for(const [target,handle,data]of [[gl.ARRAY_BUFFER,a,v.vertices],[gl.ELEMENT_ARRAY_BUFFER,b,v.index]]){
     gl.bindVertexArray(null);gl.bindBuffer(target,handle);
     gl.bufferData(target,data.byteLength,gl.STATIC_DRAW);
     const step=chunkBytes/data.BYTES_PER_ELEMENT;
     for(let offset=0;offset<data.length;offset+=step){
      if(bytesThisTick&&(performance.now()-tickStart>5||bytesThisTick>=chunkBytes*3)){
       gl.bindBuffer(target,null);await nextSlice();
       if(!valid())return false;
       gl.bindVertexArray(null);gl.bindBuffer(target,handle)
      }
      const n=Math.min(step,data.length-offset);
      gl.bufferSubData(target,offset*data.BYTES_PER_ELEMENT,data,offset,n);
      bytesThisTick+=n*data.BYTES_PER_ELEMENT
     }
     gl.bindBuffer(target,null)
    }
    if(!valid())return false;
    install([v],{a,b});complete=true;return true
   }finally{
    if(!complete){gl.deleteBuffer(a);gl.deleteBuffer(b)}
   }
  }
  let fence=null,checkFrame=0;
  function cancelCheck(){
   cancelAnimationFrame(checkFrame);checkFrame=0;
   if(fence){gl.deleteSync(fence);fence=null}
  }
  // One asynchronous allocation check per batch. Reading errors directly
  // after every transfer would force a GPU/CPU synchronisation per tile.
  function verifyBatch(stale,failed){
   cancelCheck();
   if(gl.isContextLost())return;
   fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
   const check=()=>{
    if(stale()||gl.isContextLost()){cancelCheck();return}
    if(fence&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
     checkFrame=requestAnimationFrame(check);return
    }
    cancelCheck();
    if(gl.getError()!==gl.NO_ERROR){clear();failed()}
   };
   checkFrame=requestAnimationFrame(check)
  }
  function bind(v,staged){
   const [family,,,,,w,h]=v.meta;
   const name=gl.createVertexArray(),a=staged?.a||gl.createBuffer(),b=staged?.b||gl.createBuffer();
   if(!name||!a||!b)throw fail();
   gl.bindVertexArray(name);
   gl.bindBuffer(gl.ARRAY_BUFFER,a);if(!staged)gl.bufferData(gl.ARRAY_BUFFER,v.vertices,gl.STATIC_DRAW);
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,8,0);
   gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,8,6);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);if(!staged)gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,v.index,gl.STATIC_DRAW);
   gl.bindVertexArray(null);
   const shadow=texture(1,w,h,v.shade,false);
   const textures=[shadow];
   let surface;
   if(v.surface){
    surface=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,surface);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,v.surface);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D)
   }

   const type=v.index.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT;
   const remove=()=>{gl.deleteVertexArray(name);gl.deleteBuffer(a);gl.deleteBuffer(b);if(surface)gl.deleteTexture(surface);for(const image of textures)gl.deleteTexture(image)};
   return {name,shadow,surface,textures,small:v.small,remove,meta:v.meta,type,family,n:v.index.length,x:v.x,y:v.y,
     geometry:!v.small&&!v.world?{v:v.vertices,i:v.index,x:v.x,y:v.y,ranges:v.id==="BlueCreek_2F"?v.meta:null}:null}
  }

  // One in-flight camera frame. A zero-timeout fence only checks work
  // already submitted. There is never a synchronous wait on a pointer event.
  let submitted=null,dispatched=0;
  function forgetFrame(){
   if(submitted)gl.deleteSync(submitted);
   submitted=null
  }
  function busy(){
   if(!submitted)return false;
   if(!gl.isContextLost()&&performance.now()-dispatched<320&&
      gl.clientWaitSync(submitted,0,0)===gl.TIMEOUT_EXPIRED){
    metrics.coalesced++;return true
   }
   forgetFrame();return false
  }
  function draw(list,opt){
   const {w,h,c,s,t,u,k,dpr,height,light=1,ward=0}=opt;
   const scale=Math.min(Math.max(dpr,1.36),2,Math.sqrt(3360000/(w*h)));
   const width=Math.max(1,Math.round(w*scale)),hh=Math.max(1,Math.round(h*scale));
   if(canvas.width!==width||canvas.height!==hh){canvas.width=width;canvas.height=hh}
   useWorld(list[0]?.world);trees.bindNext(list[0]?.world);
   if(list[0]?.world&&(opt.auto||!pref.trees)&&opt.segments?.length)screenPath(opt.segments,w,h,k);
   const activeSun=lamp.ensure(list,opt,items,leafArray,writeDoors);
   ambient.begin(width,hh);
   gl.viewport(0,0,width,hh);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform4f(loc.orbit,c,-s,t,u);gl.uniform1f(loc.mapScale,k);
   gl.uniform1f(loc.heightFactor,height);gl.uniform1f(loc.light,light);gl.uniform1f(loc.wallStage,ward);
   gl.uniform2f(loc.viewport,width,hh);
   gl.uniform4fv(loc.inspectArea,opt.inspect||[0,0,0,0]);
   const united=!!list[0]?.world;
   const focus=list.find(item=>item.id===opt.levelId)||list[0],datum=items.get(focus?.id);
   const split=!united&&!!focus?.stack;
   canvas.floorView=null;
   gl.uniform1i(loc.treeMode,Number(pref.trees)||0);

   gl.uniform1i(loc.world,Number(united));
   for(const v of list){
    if(v.onPlate===false)continue;
    const q=items.get(v.id);if(!q)continue;
    const [x,y]=v.project([q.x,q.y,0]);
    if(!united&&v.id===opt.levelId&&q.geometry){
     const [hx,hy]=v.project([0,0,0]);
     canvas.floorView={geometry:q.geometry,hardware:opt.hardware?.v,doors:opt.hardware,visible:null,w,h,k,c,s,t,u,
      lens:[2*x/w-1,1-2*y/h,2*k/w,-2*k/h],leafLens:[2*hx/w-1,1-2*hy/h,2*k/w,-2*k/h],
      height,ward,gate:opt.gate,upper:opt.upper,alley:opt.alley,clockRoom:opt.clockRoom}
    }
    const [,,,,,a,b,unit]=q.meta;
    if(!united&&!split)gl.clear(gl.DEPTH_BUFFER_BIT);
    const offsetZ=split&&datum?((q.x-datum.x)*s+(q.y-datum.y)*c)*u+((v.stack?.z||0)-(focus.stack?.z||0))*t:0;
    gl.uniform1f(loc.depthShift,united?(q.x*s+q.y*c)*u:offsetZ);
    gl.uniform2fv(loc.displayBand,v.stack?.cut||[0,0]);
    gl.uniform1i(loc.fineAxis,Number(v.id==='BlueCreek_2F'));gl.uniform2f(loc.vessel,v.id==='Scene_Crossing'?opt.boat?.[0]||0:0,0);gl.uniform1i(loc.openGate,opt.gate||0);
    gl.uniform1i(loc.upper,v.id===opt.levelId||!united?opt.upper||0:0);gl.uniform1i(loc.alley,opt.alley||0);
    const cut=opt.auto&&v.track?.length;
    gl.uniform1i(loc.automatic,cut?1:0);
    if(cut){if(!united)updateTrack(v.track,q);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
    else gl.disable(gl.BLEND);
    gl.uniform1i(loc.setting,q.family);gl.uniform1i(loc.street,q.meta[13]?1:q.meta[14]?2:0);
    gl.uniform4f(loc.lens,2*x/w-1,1-2*y/h,2*k/w,-2*k/h);
    gl.uniform2f(loc.baseXY,q.x,q.y);
    gl.uniform4f(loc.ground,q.meta[3],q.meta[4],a*unit,b*unit);
    lamp.select(activeSun&&(united||v.id===(opt.levelId||list.at(-1).id)));
    gl.uniform1i(loc.hasSurvey,Number(!!q.surface));
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,q.surface||emptyTex);
    gl.uniform1f(loc.opacity,v.alpha??1);
    for(let i=0;i<q.textures.length;i++){gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_2D,q.textures[i])}
    gl.bindVertexArray(q.name);
    if(!united&&q.meta.length<=17){gl.drawElements(gl.TRIANGLES,q.n,q.type,0);continue}
    // Cull only off-screen spatial batches. This is independent of the active quest.
    const ranges=q.meta,stride=q.type===gl.UNSIGNED_SHORT?2:4;
    let start=-1,total=0;
    // Reuse these exact index ranges in the actor depth pass. A second
    // visibility estimate could hide an actor behind an off-screen room.
    const visible=!united&&v.id===opt.levelId&&canvas.floorView?(canvas.floorView.visible=[]):null;
    const submit=()=>{
     if(total){
      gl.drawElements(gl.TRIANGLES,total,q.type,start*stride);
      if(visible)visible.push(start,total)
     }
     start=-1;total=0
    };
    for(let i=17;i+9<ranges.length;i+=10){
     if(!drawOnPlate(ranges[i+8],v,opt)){submit();continue}
     const j=ranges[i],n=ranges[i+1],x0=ranges[i+2],y0=ranges[i+3],z0=ranges[i+4],x1=ranges[i+5],y1=ranges[i+6],z1=ranges[i+7];
     const hw=(x1-x0)*.5,hd=(y1-y0)*.5,hz=(z1-z0)*.5;
     const [cx,cy]=v.project([x0+hw,y0+hd,z0+hz]);
     const rx=k*(Math.abs(c)*hw+Math.abs(s)*hd)+2,ry=k*((Math.abs(s)*hw+Math.abs(c)*hd)*t+hz*u)+2;
     if(cx+rx<0||cy+ry<0||cx-rx>w||cy-ry>h)continue;
     if(start+total!==j){submit();start=j}total+=n
    }
    submit()
   }
   const hardware=opt.hardware;
   if(hardware?.v.length&&focus?.onPlate!==false){
    const layer=list.find(t=>t.id===opt.levelId)||list.at(-1);
    const [x,y]=layer.project([0,0,0]);
    gl.bindVertexArray(leafArray);
    writeDoors(hardware);
    gl.uniform2fv(loc.displayBand,focus?.stack?.cut||[0,0]);
    gl.uniform4f(loc.lens,2*x/w-1,1-2*y/h,2*k/w,-2*k/h);
    gl.uniform2f(loc.baseXY,0,0);
    const owner=items.get(layer.id);
    const shift=united||!owner?0:-(owner.x*s+owner.y*c)*u;
    gl.uniform1f(loc.depthShift,shift);
    gl.uniform1f(loc.opacity,1);
    gl.uniform1i(loc.automatic,0);
    gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES,0,hardware.v.length/5)
   }
   if(united&&trees.count&&pref.trees!==3){
    const proj=list[0].project,[x,y]=proj([0,0,0]);
    gl.uniform1i(loc.planting,1);gl.uniform2f(loc.baseXY,0,0);gl.uniform1f(loc.depthShift,0);
    gl.uniform4f(loc.lens,2*x/w-1,1-2*y/h,2*k/w,-2*k/h);
    gl.uniform1f(loc.opacity,1);gl.uniform1i(loc.automatic,Number(!!opt.auto));
    gl.uniform1i(loc.hasSurvey,0);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    trees.draw(f=>{
     const hw=(f.r-f.l)*.5,hd=(f.b-f.t)*.5,hz=(f.z-f.base)*.5;
     const [cx,cy]=proj([f.l+hw,f.t+hd,f.base+hz]);
     const rx=k*(Math.abs(c)*hw+Math.abs(s)*hd)+3,ry=k*((Math.abs(s)*hw+Math.abs(c)*hd)*t+hz*u)+3;
     return cx+rx>=0&&cy+ry>=0&&cx-rx<=w&&cy-ry<=h
    });
    gl.uniform1i(loc.planting,0);
   }
   gl.bindVertexArray(null);ambient.end(opt,united);
   forgetFrame();
   submitted=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);dispatched=performance.now();metrics.frames++
  }
  function clear(){
   cancelCheck();forgetFrame();canvas.floorView=null;lamp.reset();for(const q of items.values())q.remove();items.clear();allocated=spare=metrics.gpuBytes=0;wanted.clear()
  }
  function close(){
   if(gl.isContextLost())return;
   clear();releaseWorld();trees.clear();forgetChart();ambient.close();lamp.close();gl.deleteTexture(grainTex);gl.deleteTexture(paintTex);gl.deleteTexture(emptyTex);currentLeaves=null;gl.deleteBuffer(leafBuffer);gl.deleteVertexArray(leafArray);gl.useProgram(null);visibility.close();gl.deleteTexture(lineTexture);pathCanvas.width=1;pathCanvas.height=1;gl.deleteProgram(prog)
  }
  function retained(id,small){
   const q=items.get(id);
   if(!q)return null;
   if(q.small===small||small)return {id,meta:q.meta,small};
   const resident=cache.get(id);
   return resident?{...resident,small}:null
  }
  return {draw,busy,install,upload,verifyBatch,select,releaseCold,clear,close,retained}
 }
 const pref={mode:'scene',height:1,light:1,trees:0},choices={scene:'立体场景',plan:'轮廓'};
 try{
  const saved=JSON.parse(localStorage.getItem('sh2-diagram-1'));
  if(saved&&Object.hasOwn(choices,saved.mode))pref.mode=saved.mode;
  if([0,.42,1,1.35].includes(saved?.height))pref.height=saved.height;
  if([.87,1,1.19].includes(saved?.light))pref.light=saved.light;
  if([0,1,2,3].includes(saved?.trees))pref.trees=saved.trees
 }catch{}
 function set(key,v){
  pref[key]=v;
  try{localStorage.setItem('sh2-diagram-1',JSON.stringify(pref))}catch{}
 }
 // World packets have one resolution. Test the actual 3D bounds, including
 // depth and height, before fetching a section. Overscan prepares the neighbours.
// Keep the order of the source triangles. Test the actual subranges, since
// a single roof strip and a distant kerb can share an otherwise empty box.
function visiblePackets(list,{w,h,c,s,t,u,k}){
 if(!list[0]?.world)return list;
 const region=window.Valleys[list[0].world],selected=[];
 const margin=Math.max(54,Math.min(w,h)*.13);
 const cc=Math.abs(c),ss=Math.abs(s),tt=Math.max(.0001,t);
 const ex=(w*.5+margin)/k;
 let nearest=list[0],best=Infinity;
 function visible(tile,box,root){
  const [l,a,r,b,z,hi]=box,dx=(r-l)*.5,dy=(b-a)*.5,dz=(hi-z)*.5;
  const [x,y]=tile.project([l+dx,a+dy,z+dz]);
  const hw=k*(cc*dx+ss*dy);
  const hh=k*((ss*dx+cc*dy)*t+dz*u);
  if(root){
   const d=Math.hypot(Math.max(0,Math.abs(x-w*.5)-hw),Math.max(0,Math.abs(y-h*.5)-hh));
   if(d<best){best=d;nearest=tile}
  }
  if(x+hw< -margin||y+hh< -margin||x-hw>w+margin||y-hh>h+margin)return false;
  const ey=((h*.5+margin)/k+dz*u)/tt;
  const px=(x-w*.5)/k,py=(y-h*.5)/(k*tt);
  return Math.abs(px*c+py*s)<=dx+cc*ex+ss*ey&&Math.abs(py*c-px*s)<=dy+ss*ex+cc*ey
 }
 for(const tile of list){
  if(tile.bounds?.length!==6){selected.push(tile);continue}
  if(!visible(tile,tile.bounds,true))continue;
  selected.push(tile);
  for(const part of region.tiles?.[tile.id]||[]){
   const [id,...box]=part;
   if(!visible(tile,box,false))continue;
   const sub=region.partsBounds?.[id];
   if(sub&&!sub.some(q=>visible(tile,q,false)))continue;
   selected.push({...tile,id,bounds:box,parent:tile.id})
  }
 }
 return selected.length?selected:[nearest]
}

 function mount(stage,refresh,notify){
  viewers++;
  let starting=null,waiting=false,canvas=null,gpu=null,closed=false,request=0,status='',key='',props=0,ready=false,problem='';
  const signal=state=>{status=state;stage.dataset.scene=state;notify?.(state,props,problem)};
  function release(){
   const old=canvas;canvas=null;
   starting?.stop();starting=null;gpu?.close();gpu=null;if(old)FigureStage.give(old)
  }
  function unavailable(err,keepProgram=false){
   if(closed)return;
   ready=false;waiting=false;
   if(keepProgram&&canvas)canvas.hidden=true;else release();
   problem=err;signal('failed');refresh()
  }
  const lost=()=>{if(closed)return;request++;gpu=null;unavailable('显卡绘制中断')};
  function keepRoom(){
   if(!ready||!gpu||waiting||!canvas||lowMemory||document.hidden||viewers!==1||status!=='scene')return false;
   if(!FigureStage.owner(canvas,discardParked))return false;
   discardParked();
   gpu.select([{id:primary}]);gpu.releaseCold();
   canvas.remove();canvas.hidden=true;canvas.floorView=null;
   parked={canvas,renderer:gpu,timer:setTimeout(discardParked,touchDevice?5200:8500)};
   gpu=canvas=null;return true
  }
  function prime(){
   if(gpu||starting)return;

   if(primed){
    const slot=primed;primed=null;clearTimeout(slot.timer);
    slot.lost=lost;canvas=slot.canvas;starting=slot.job
   }else canvas=FigureStage.take('architecture',lost);
   canvas.className='archCanvas';
   canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
   stage.firstElementChild.after(canvas);
   if(!starting)starting=startProgram(canvas)
  }
  let loaded=new Set(),sweep=0,primary='';
  if(parked){
   if(pref.mode==='scene'&&FigureStage.owner(parked.canvas,lost)){
    ({canvas,renderer:gpu}=parked);clearTimeout(parked.timer);parked=null;
    stage.firstElementChild.after(canvas);ready=true;metrics.reopens++
   }else discardParked()
  }
  function hintFirst(id){
   if(closed||pref.mode!=='scene'||!id||loaded.has(id)||gpu?.retained(id,false))return;
   if(supportsStream)file(id).catch(()=>{})
  }
  function readyInfo(keys,packets){
   const active=packets[0];
   loaded=new Set(keys.map(v=>v.id));
   props=packets.reduce((sum,v)=>sum+v.meta[10],0);
   const data=stage.dataset;
   data.levelCount=String(new Set(keys.map(v=>v.parent||v.id)).size);
   data.readyParts=data.tiles=data.totalParts=String(keys.length);
   data.sourceSurvey='17080069';
   data.areaCount=String(packets.reduce((n,v)=>n+(v.meta[11]?1:0),0));
   data.routeKind=active.id.startsWith('Place_')?'site':'map';
   data.finish=active.meta[12]?'diagram':active.meta[11]?'area':active.meta[13]?'street':active.meta[14]?'room':'level';
   waiting=false;ready=true;problem='';
   const ticket=request;
   clearTimeout(sweep);
   sweep=setTimeout(()=>{if(!closed&&request===ticket)gpu?.releaseCold()},touchDevice?12500:20000)
  }
  function prepare(keys,area){
   const ticket=++request;
   const alive=()=>!closed&&ticket===request;
   const selected=new Set(keys.map(v=>v.id));
   clearTimeout(sweep);clearTimeout(anticipateTimer);
   cancelStale(selected);earlyScene=null;
   laneCount=area?(lowMemory?3:touchDevice?4:6):simultaneous;
   protectedId=primary=keys[0].id;
   const ds=stage.dataset;
   ds.requestId=String(ticket);ds.registered=String(keys.length);
   ds.totalParts=String(keys.length);ds.readyParts='0';
   delete ds.firstPlate;
   if(pref.mode!=='scene'){
    if(canvas)canvas.hidden=true;
    gpu?.clear();loaded.clear();ready=waiting=false;signal('plan');return
   }
   gpu?.select(keys);
   const packets=new Array(keys.length),needed=[];
   let count=0;
   for(const [i,k]of keys.entries()){
    const saved=gpu?.retained(k.id,k.small);
    if(saved){packets[i]=saved;count++;continue}
    const data=resident(k.id);
    if(data)packets[i]={...data,small:k.small};
    else needed.push(i)
   }
   function invalid(error){
    if(!alive())return;
    ++request;
    if(error?.name!=='AbortError')console.warn('场景读取',error.message);
    unavailable('地图数据未能载入',!!gpu)
   }
   // Re-entering a resident room takes the synchronous path. No hiding
   // the previous canvas for a frame and no extra texture/buffer upload.
   if(gpu&&ready&&count===keys.length&&(!area||datasets.has(area))){
    try{
     gpu.install(packets);readyInfo(keys,packets);
    }catch(e){invalid(e)}
    return
   }
   const done=packets.filter(v=>v&&!v.vertices);
   if(gpu&&done.length)gpu.install(done);
   loaded=new Set(done.map(v=>v.id));
   ready=!!(gpu&&loaded.size&&(loaded.has(primary)||area&&datasets.has(area)));
   if(canvas&&!ready)canvas.hidden=true;
   waiting=true;problem='';props=0;ds.readyParts=String(loaded.size);
   signal('loading');
   // Request the target and nearby packets first. A rapid route switch
   // invalidates the batch, but requests still useful to its successor survive.
   const start=async()=>{
    const chart=warmChart(),terrain=needGround(!!area,keys[0].parent||primary);
    if(!gpu&&!starting){
     if(!alive())return;
     prime()
    }
    await Promise.all([chart,terrain,starting?.ready]);
    if(!alive())return;
    if(!gpu){gpu=pipeline(canvas,starting);starting=null}
    gpu.select(keys)
   };
   // Downloads run ahead of the single GPU writer. Ordering is fixed:
   // active floor first, then neighbours. A small sliding window limits
   // the amount of decoded data held by in-flight operations on a phone.
   // draw() paints resident tiles synchronously below. Do not submit
   // that same plate and all its shadows again for the very next tile.
   // Only large batches warrant another progress frame before completion.
   const missingCount=keys.length-loaded.size;
   let startedPainting=ready&&loaded.has(primary),lastNotice=-Infinity,intermediate=false;
   let paintTime=startedPainting?performance.now():0;
   // Street partitions are much smaller than indoor floors and can share
   // more requests without increasing the byte limit below.
   const capacity=laneCount,requests=new Map();
   let pointer=0,queuedBytes=0;
   function fill(){
    const cap=(lowMemory?35:touchDevice?48:84)*1024;
    while(alive()&&pointer<needed.length&&requests.size<capacity){
     const i=needed[pointer],k=keys[i],cost=arrivals.size[k.id]?.[1]||arrivals.tiles[k.id]||8192;
     if(queuedBytes+cost>cap&&requests.size>0)break;
     pointer++;queuedBytes+=cost;
     // An abort can occur before this slot becomes the head of the queue.
     const job=file(k.id).then(data=>({data}),error=>({error}));
     requests.set(i,{job,cost})
    }
   }
   async function show(item){
    if(!alive()||loaded.has(item.id)||!await gpu.upload(item,alive)||!alive())return;
    loaded.add(item.id);
    ds.readyParts=String(loaded.size);
    const useful=loaded.has(primary)||area&&loaded.size;
    if(!useful||loaded.size===keys.length)return;
    ready=true;
    const now=performance.now();
    if(now-lastNotice>130){
     lastNotice=now;notify?.('loading',0,'')
    }
    if(!startedPainting){
     startedPainting=true;paintTime=now;refresh();
     // Make it possible to see/interact with this level without waiting
     // for subsequent buffers to be copied onto the device.
     if(loaded.has(primary)&&keys.length>1)await new Promise(r=>requestAnimationFrame(r))
    }else if(!intermediate&&missingCount>=9&&now-paintTime>=240&&
      keys.length-loaded.size<=missingCount*.45&&loaded.size<keys.length-2&&!gpu.busy()){
     intermediate=true;refresh()
    }
   }
   fill();
   const serve=async()=>{
    const compiler=start();
    // Guard both the download and shader promises before any cancellation.
    await compiler;
    if(!alive())return;
    for(let i=0;i<keys.length&&alive();i++){
     if(loaded.has(keys[i].id))continue;
     const next=requests.get(i);
     let item=packets[i];
     if(next){
      const {data,error}=await next.job;
      if(!alive())return;
      requests.delete(i);queuedBytes-=next.cost;
      if(error)throw error;
      fill();
      item={...data,small:keys[i].small}
     }
     if(!item)throw fail();
     await show(item);
     packets[i]={id:item.id,meta:item.meta}
    }
    if(!alive())return;
    readyInfo(keys,packets);gpu.verifyBatch(()=>!alive(),()=>invalid(fail()));refresh()
   };
   serve().catch(invalid)
  }
  function draw(registered,opt){
   const list=visiblePackets(registered,opt);
   const area=list[0]?.world;
   const small=v=>v.stack?v.id!==opt.levelId:v.alpha<1;
   const signature=list.map(v=>v.id+(small(v)?'~':'')).join('/')+'|'+pref.mode;
   if(key!==signature){
    key=signature;
    const distance=v=>{
     if(v.id===opt.levelId)return -1e8;
     if(v.stack&&list[0].stack)return Math.abs(v.stack.z-list[0].stack.z);
     if(!v.bounds)return 0;
     const [x,y,r,b,l,h]=v.bounds;
     const at=v.project([(x+r)/2,(y+b)/2,(l+h)/2]);
     return Math.hypot(at[0]-opt.w/2,at[1]-opt.h/2)
    };
    const keys=list.map(v=>({id:v.id,parent:v.parent,small:small(v),range:distance(v)})).sort((a,b)=>a.range-b.range);
    prepare(keys,area);stage.dataset.registered=String(registered.length)
   }
   if(!gpu||!ready||closed)return false;
   const presented=waiting?list.filter(v=>loaded.has(v.id)):list;
   if(!presented.length)return false;
   try{
    const auto=pref.height===1;
    const k=pref.height===0?.024:auto?Math.max(.21,Math.min(.62,opt.t*.38/Math.max(.08,opt.u))):pref.height===1.35?1.:.265;
    gpu.draw(presented,{...opt,height:k,light:pref.light,auto});
    canvas.hidden=false;
    if(loaded.has(primary)&&stage.dataset.firstPlate!==primary)stage.dataset.firstPlate=primary;
    if(!waiting&&(status!=='scene'||stage.dataset.shownId!==stage.dataset.requestId)){
     stage.dataset.renderedSpace=stage.dataset.space||opt.levelId;
     stage.dataset.shownId=stage.dataset.requestId;signal('scene')
    }
    return true
   }catch(e){console.warn('场景绘制',e.message);unavailable('暂时切换到轮廓');return false}
  }
  function changing(){
   if(closed||pref.mode!=='scene')return;
   delete stage.dataset.shownId;delete stage.dataset.firstPlate;
   delete stage.dataset.renderedSpace;
   if(status==='scene')stage.dataset.scene='loading'
  }
  return {draw,hintFirst,changing,busy:()=>ready&&!waiting&&gpu?.busy(),has:id=>loaded.has(id),get pending(){return waiting},retry(){key='';refresh()},close(){if(closed)return;closed=true;clearTimeout(sweep);request++;if(!keepRoom())release();viewers--;if(!viewers){suspend();dropPrime()}delete stage.dataset.scene;delete stage.dataset.firstPlate;delete stage.dataset.shownId;delete stage.dataset.renderedSpace;delete stage.dataset.requestId;delete stage.dataset.finish;delete stage.dataset.levelCount;delete stage.dataset.tiles;delete stage.dataset.readyParts;delete stage.dataset.totalParts;delete stage.dataset.areaCount;delete stage.dataset.registered},get status(){return status}}
 }
 return {register,mount,pref,set,early,warmTerrain,anticipate,stats,prediction,cancelOpening(){if(!viewers){suspend();dropPrime()}}}
})();
