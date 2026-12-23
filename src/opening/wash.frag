#version 300 es
precision highp float;

uniform vec2 size;
uniform float horizonLine;
uniform vec2 sun;
uniform vec4 clouds;
uniform vec3 ferry;
uniform sampler2D turns;
out vec4 reached;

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

float cloudy(vec2 p) {
  float sum = 0., weight = .5;
  for (int i = 0; i < 6; i++) {
    sum += weight*noise(p);
    p = mat2(1.6,1.2,-1.2,1.6)*p+7.3;
    weight *= .52;
  }
  return sum;
}

float order(vec2 q) {
  float side = size.x*.5/horizonLine;
  return clamp(length(q-sun)/length(vec2(side+abs(sun.x),1.)),0.,1.);
}

/** When the pigment of the drops around here gets to a place, and how close that is to where two of them meet. */
vec2 bloom(vec2 q, vec2 cell, float seed, float from, float to) {
  vec2 frayed = q+cell*.62*(vec2(cloudy(q*3.1/cell.y*.4+seed),cloudy(q*3.1/cell.y*.4+seed+40.))-.5);
  vec2 at = frayed/cell, home = floor(at);
  float first = 9., second = 9.;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    vec2 spot = home+vec2(x,y);
    vec2 drop = spot+.5+.7*(vec2(hash(spot+seed),hash(spot+seed+17.))-.5);
    vec2 place = drop*cell;
    if (place.y*q.y < 0.) place.y = 0.;
    float start = order(place)*.62+.12*hash(spot+seed+31.);
    float time = start+length(at-drop)*.24;
    second = min(second,max(time,first));
    first = min(first,time);
  }
  return vec2(from+(to-from)*min(first,1.),(1.-smoothstep(0.,.16,second-first))*smoothstep(.42,.72,noise(q*2.3+seed)));
}

/** Arrival of the pale wash, the deeper one and the details, then the marks left where two blooms met. */
void main() {
  vec2 q = vec2((gl_FragCoord.x-size.x*.5)/horizonLine,1.-(size.y-gl_FragCoord.y)/horizonLine);
  if (q.y < 0.) {
    // The boat brings the lake: the paint runs out behind it.
    float passed = ferry.x+(ferry.y-ferry.x)*(q.x+ferry.z)/(2.*ferry.z);
    float far = abs(-q.y/(size.y/horizonLine-1.)-.12);
    vec3 fray = vec3(cloudy(q*vec2(4.,13.)+3.),cloudy(q*vec2(6.,15.)+11.),cloudy(q*vec2(5.,12.)+23.))-.35;
    reached = vec4(min(passed+vec3(.0,.07,.16)+far*vec3(.05,.06,.07)+fray*vec3(.10,.12,.14),vec3(.99)),0.);
    return;
  }
  vec2 at = (q-clouds.xy)/clouds.zw;
  at.y = min(at.y,.998);
  float inside = step(0.,at.x)*step(at.x,1.);
  vec3 brush = textureLod(turns,at,0.).rgb*inside;
  if (brush.b > .5) {
    reached = vec4(bloom(q,vec2(.16),5.,.76,.88).x,bloom(q,vec2(.10),13.,.82,.94).x,bloom(q,vec2(.08),29.,.90,1.).x,0.);
    return;
  }
  // The map has pinholes inside the clouds.
  float puff = 0.;
  vec2 grain = 1.6/vec2(textureSize(turns,0));
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) puff = max(puff,length(textureLod(turns,at+vec2(x,y)*grain,0.).rg*2.-1.));
  if (puff*inside > .3) {
    reached = vec4(bloom(q,vec2(.22),7.,.54,.70).x,bloom(q,vec2(.14),19.,.64,.82).x,bloom(q,vec2(.12),37.,.76,.95).x,0.);
    return;
  }
  vec2 pale = bloom(q,vec2(.40),1.,.0,.32);
  reached = vec4(pale.x,bloom(q,vec2(.24),9.,.32,.60).x,bloom(q,vec2(.3),21.,.62,.90).x,pale.y);
}
