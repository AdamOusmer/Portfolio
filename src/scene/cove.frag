#version 300 es
precision highp float;
precision highp sampler2DArray;

out vec4 paper;

#pragma palette
const int most = 8;

uniform vec2 size;
uniform float density;
uniform float pad;
uniform vec4 edges;
uniform vec3 bend;
uniform float roundness;
uniform float opened;
uniform vec2 light;
uniform float shore;
uniform float pan;
uniform float time;
uniform float sway;
uniform float splash;
uniform int figures;
uniform float rise[most];
uniform vec4 habit[most];
uniform sampler2D sky;
uniform sampler2DArray painted;
uniform sampler2D coat;
uniform vec2 origin;

float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(.1031, .1030, .0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
             mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y);
}

vec3 stand(vec3 color, vec2 p, int index, float blur) {
  float rise = rise[index];
  vec4 habit = habit[index];
  if (rise < .003) return color;
  float side = shore*.74;
  vec2 at = vec2((p.x-size.x*.40)/side+.5, p.y/side+1.-rise);
  at.y += habit.x*sin(time*1.3)+(at.x-.5)*habit.y*sin(time*1.1);
  at.x += sway*.05*at.y;
  if (habit.z > 0.) {
    vec2 lamp = (at-habit.zw)*vec2(1.,1.2);
    color += sunlit_*.42*exp(-dot(lamp,lamp)*110.)*rise*(.85+.15*sin(time*1.7));
  }
  vec2 inside = step(vec2(0.),at)*step(at,vec2(1.));
  vec4 paint = textureLod(painted, vec3(at,index), blur+log2(400./(shore*.74*density)))*inside.x*inside.y;
  return color*(1.-paint.a)+paint.rgb;
}

vec3 above(vec2 p, float blur) {
  float wide = size.x*1.08;
  vec2 at = vec2((p.x-size.x*.5+sway*3.)/wide+.5, p.y/min(wide*.643,shore*1.28));
  float gust = noise(vec2(at.x*4.-time*.09,at.y*5.))-.5;
  at += vec2(gust*.010,gust*.004)*smoothstep(.03,.2,at.y);
  vec3 color = textureLod(sky, vec2(at.x,min(at.y,.995)), blur+log2(.786*float(textureSize(sky,0).x)/(wide*density))).rgb;
  for (int i = 0; i < figures; i++) color = stand(color,p,i,blur);
  return color;
}

vec3 water(vec2 p) {
  float s = -p.y;
  float depth = s/shore;
  float far = 1./(depth+.10);
  vec2 q = vec2((p.x/size.x-.5)*far*2.6, far*2.6);
  float wave = noise(q+vec2(time*.10,time*.36))-.5;
  float chop = noise(q*vec2(2.3,2.9)+vec2(-time*.16,time*.55))-.5;
  float reach = length(vec2(p.x-size.x*.40,s*3.2));
  float ring = sin(reach*.22-time*10.)*exp(-reach/58.)*splash;
  vec2 sway = vec2(wave*6.+chop*3.+ring*3.,wave*12.+chop*6.+ring*5.)*(.10+depth);
  vec3 color = above(vec2(p.x+sway.x,max(.5,s*1.04+sway.y)),1.2);

  vec3 deep = mix(menuTop_,menuDeep_,smoothstep(.2,1.35,depth));
  color = mix(color*mix(vec3(1.),waterTint_,.45),deep,smoothstep(-.12,.46,depth));
  float column = (p.x/size.x-.57+wave*.05)/(.05+depth*.16);
  color += sunlit_*exp(-column*column)*smoothstep(.02,.34,wave+chop*.5)*.42*exp(-depth*4.);
  color += glintTone_*smoothstep(.12,.5,wave+chop*.4)*smoothstep(.1,.5,depth)*.22;
  return color+sunlit_*(max(ring,0.)*.20*exp(-depth*2.)+.14*exp(-s*1.1));
}

vec3 lake(vec2 at) {
  vec2 p = vec2(at.x-pad, shore+pan+pad-at.y);
  return p.y >= 0. ? above(p,0.) : water(p);
}

float slab(vec2 p, vec2 half_, float radius) {
  vec2 q = abs(p)-half_+radius;
  vec2 corner = max(q,0.)/radius;
  float round_ = pow(pow(corner.x,roundness)+pow(corner.y,roundness),1./roundness);
  return min(max(q.x,q.y),0.)+radius*round_-radius;
}

float pane(vec2 at) {
  vec2 half_ = (edges.zw-edges.xy)*.5;
  vec2 p = at-(edges.xy+edges.zw)*.5;
  float across = clamp(p.x/half_.x,-1.2,1.2);
  float down = clamp((p.y+half_.y)/(2.*half_.y),0.,1.);
  p.x += across*bend.y*sin(3.14159*down);
  p.y -= bend.z*(1.-min(1.,across*across))*down;
  return slab(p,half_,bend.x);
}

vec3 through(vec2 at, vec2 normal, float strength) {
  if (strength < .4) return lake(at);
  vec2 shift = normal*strength;
  vec3 middle = lake(at-shift);
  return vec3(lake(at-shift*.97).r,middle.g,lake(at-shift*1.03).b);
}

/** Light caught by the edge of the glass, brightest where the edge faces the light and opposite it. */
float glare(float inward, vec2 normal, float width) {
  float facing = dot(normal,light);
  float edge = smoothstep(0.,.8,inward)*exp(-max(0.,inward-.8)/width);
  return edge*(.16+.95*pow(max(0.,facing),4.)+.50*pow(max(0.,-facing),5.));
}

/** The button's paint, stretched with the glass. It opens from the label outwards, along the strokes. The alpha is how much still covers the lake. */
vec4 coating(vec2 at) {
  vec2 span = edges.zw-edges.xy;
  vec2 p = at-(edges.xy+edges.zw)*.5;
  vec3 color = textureLod(coat, vec2(.5+p.x/(span.x*1.63),.5-p.y/(span.y*1.28)), 0.).rgb;
  vec2 away = at-origin;
  float reach = length(max(abs(edges.xy-origin),abs(edges.zw-origin)));
  vec2 along = vec2(away.x*.92+away.y*.38,away.y*.92-away.x*.38);
  float stroke = noise(along*vec2(.018,.075)+7.)*.65+noise(along*vec2(.05,.21))*.35;
  float left = length(away)/reach+(stroke-.5)*.55;
  float front = mix(-.35,1.35,smoothstep(.04,1.,opened));
  float cover = smoothstep(front-.05,front+.09,left);
  float thin = 1.-smoothstep(front,front+.42,left);
  return vec4(mix(color,color*waterTint_,thin*smoothstep(.05,.2,opened)),cover);
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y*density+2.*pad*density-gl_FragCoord.y)/density;
  float d = pane(at);
  float shade = 0.;
  if (d > -1.) {
    shade = mix(.20,.34,opened)*exp(-max(0.,pane(at-vec2(0.,mix(7.,14.,opened))))/mix(8.,15.,opened))*smoothstep(-1.,2.,d);
    shade *= smoothstep(0.,14.,min(min(at.x,at.y),min(size.x+2.*pad-at.x,size.y+2.*pad-at.y)));
  }
  float solid = smoothstep(.6,-.6,d);
  if (solid <= 0.) { paper = vec4(0.,0.,0.,shade); return; }

  float inward = max(0.,-d);
  float bezel = mix(13.,24.,opened);
  vec2 normal = vec2(0.);
  if (inward < bezel) {
    vec2 e = vec2(.75,0.);
    normal = normalize(vec2(pane(at+e)-pane(at-e),pane(at+e.yx)-pane(at-e.yx))+1e-5);
  }
  float slope = pow(clamp(1.-inward/bezel,0.,1.),2.2);
  vec3 color = through(at,normal,slope*mix(16.,46.,opened));
  float clearness = mix(.46,1.,smoothstep(.0,.42,opened));
  float alpha = clearness*(1.-.62*pow(clamp(1.-inward/mix(9.,13.,opened),0.,1.),1.6));

  vec4 coated = opened < .98 ? coating(at-normal*slope*6.) : vec4(0.);
  color = mix(color,coated.rgb,coated.a);
  alpha = mix(alpha,1.,coated.a);

  vec3 rim = mix(vec3(1.),sunlit_,.5)*glare(inward,normal,1.3);
  rim += .075*exp(-inward/9.);
  rim *= 1.-.6*coated.a;
  color += (hash(gl_FragCoord.xy)-.5)*.012;
  float shine = clamp(max(rim.r,max(rim.g,rim.b)),0.,1.);
  vec4 glass = vec4(color*alpha*(1.-shine)+rim,alpha+(1.-alpha)*shine);
  paper = mix(vec4(0.,0.,0.,shade),glass,solid);
}
