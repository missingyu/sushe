const TAU=2*Math.PI;
const wrap=x=>x-Math.floor(x);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

function gpu(canvas,image,gl){
 const program=gl.createProgram();
 function attach(type,code){
  const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 attach(gl.VERTEX_SHADER,`#version 300 es
 out vec2 uv;uniform vec2 viewport,center;uniform float focal,aspect;
 void main(){
   float x=float(gl_VertexID/2)/192.,y=float(gl_VertexID%2);
   float t=(x-.5)*viewport.x/(2.*focal);
   uv=center+vec2(2.*atan(t)/6.28318530718,(y-.5)*viewport.y*aspect/(focal*(1.+t*t)));
   gl_Position=vec4(2.*x-1.,1.-2.*y,0.,1.);
 }`);
 attach(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec2 uv;uniform sampler2D photo;out vec4 color;
 void main(){color=texture(photo,uv);}`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 let input=image;const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 if(image.width>limit){input=document.createElement('canvas');input.width=limit;input.height=Math.round(image.height*limit/image.width);input.getContext('2d').drawImage(image,0,0,input.width,input.height)}
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,input);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
 const ext=gl.getExtension('EXT_texture_filter_anisotropic');if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
 const loc=name=>gl.getUniformLocation(program,name);
 const viewport=loc('viewport'),center=loc('center'),focal=loc('focal');
 gl.uniform1f(loc('aspect'),image.width/(TAU*image.height));canvas.dataset.texture=input.width+'x'+input.height;
 return {paint(w,h,f,x,y){gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(viewport,w,h);gl.uniform2f(center,wrap(x),y);gl.uniform1f(focal,f);gl.drawArrays(gl.TRIANGLE_STRIP,0,386)},destroy(){gl.deleteTexture(tex);gl.deleteProgram(program)}};
}

function software(canvas,image){
 const ctx=canvas.getContext('2d',{alpha:false}),radius=image.width/TAU;
 canvas.dataset.texture=image.width+'x'+image.height;
 return {paint(w,h,f,x,y){
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.imageSmoothingQuality='high';
  const u=px=>image.width*(x+2*Math.atan((px-w/2)/(2*f))/TAU);
  for(let left=0;left<w;left+=2){
   const right=Math.min(w,left+2),start=u(left),span=u(right)-start,s=wrap(start/image.width)*image.width;
   const height=image.height*f*(1+(((right+left-w)/2)/(2*f))**2)/radius,top=h/2-y*height;
   const first=Math.min(span,image.width-s),split=left+(right-left)*first/span;
   ctx.drawImage(image,s,0,first,image.height,left,top,split-left+.25,height);
   if(first<span)ctx.drawImage(image,0,0,span-first,image.height,split,top,right-split+.25,height);
  }
 },destroy(){}};
}

export function cylindricalView(canvas,texture,anchors){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
 const backend=gl?gpu(canvas,texture,gl):software(canvas,texture);
 canvas.dataset.backend=gl?'WebGL2':'Canvas2D';
 const radius=texture.width/TAU;
 let previous='',lastTime=0,lastX=NaN,lastY=NaN,lastZoom=NaN,slowFrames=0,motionScale=1,settledAt=0;
 function layout(zoom){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  // 90° Panini projection on landscape screens; retain a covered vertical margin on taller viewports.
  const focal=Math.max(width/(4*Math.tan(22.5*Math.PI/180)),height*radius/texture.height*1.15)*zoom;
  return {width,height,focal};
 }
 function constrain(x,y,zoom){
  const {height,focal}=layout(zoom),margin=Math.min(.5,height*radius/(2*focal*texture.height));
  return [x,clamp(y,margin,1-margin)];
 }
 function draw(x,y,zoom){
  const {width,height,focal}=layout(zoom);if(!width||!height)return;
  const now=performance.now(),dt=now-lastTime;lastTime=now;
  const moving=Math.abs(x-lastX)+Math.abs(y-lastY)+Math.abs(zoom-lastZoom)>.00018;
  lastX=x;lastY=y;lastZoom=zoom;
  if(moving){
   settledAt=now;slowFrames=dt>28?slowFrames+1:Math.max(0,slowFrames-1);
   if(slowFrames>=3){motionScale=Math.max(.65,motionScale*.84);slowFrames=0}
  }else if(now-settledAt>180){motionScale=1;slowFrames=0}
  const dpr=Math.min(devicePixelRatio,2,Math.sqrt(8750000/(width*height)))*(width>=1024?1:motionScale);
  const state=[width,height,dpr,x.toFixed(6),y.toFixed(6),zoom.toFixed(5)].join(',');
  if(state===previous)return;previous=state;
  if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)}
  backend.paint(width,height,focal,x,y);
  for(const {button,u,v} of anchors){
   const a=(wrap(u-x+.5)-.5)*TAU,scale=2*focal/(radius*(1+Math.cos(a)));
   const px=width/2+2*Math.tan(a/2)*focal,py=height/2+(v-y)*texture.height*scale;
   button.hidden=Math.abs(a)>=Math.PI/2||px<0||px>width||py<0||py>height;
   button.style.left=px+'px';button.style.top=py+'px';
  }
  canvas.dataset.yaw=(x*360).toFixed(3);canvas.dataset.pitch=(Math.atan((.5-y)*texture.height/radius)*180/Math.PI).toFixed(3);
  canvas.dataset.zoom=zoom.toFixed(4);canvas.dataset.fov=(4*Math.atan(width/(4*focal))*180/Math.PI).toFixed(2);
 }
 return {constrain,draw,destroy:backend.destroy,dragScale(zoom){const {focal}=layout(zoom);return [TAU*focal,texture.height*focal/radius]}};
}
