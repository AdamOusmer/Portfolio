#version 300 es
precision highp float;

#pragma palette

out vec4 shown;
uniform vec2 size;
uniform float horizonLine;
uniform sampler2D scene;
uniform vec4 place;
uniform float fades;
uniform sampler2D sky;
uniform float broad;
uniform sampler2D wash;
uniform float painted;
uniform float wet;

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

vec2 skyAt(vec2 q) { return vec2(q.x*horizonLine/size.x+.5,min(q.y,.998)); }

vec3 finished() {
  vec2 at = (gl_FragCoord.xy-place.xy)/place.zw;
  vec3 color = mix(texture(scene,at).rgb,paper_,fades < 1. ? smoothstep(fades,.995,1.-at.y) : 0.);
  return at.y < 0. ? paper_ : color;
}

/** The scene as a wash that only holds so many patches of colour across the painting. The lake mirrors the sky. */
vec3 diluted(vec2 q, float patches, float depth) {
  vec2 p = q+.9/patches*vec2(noise(q*patches*.35)-.5,noise(q*patches*.35+9.)-.5);
  p.y = abs(p.y);
  float pixels = broad/patches*horizonLine*float(textureSize(sky,0).x)/size.x;
  vec3 color = textureLod(sky,skyAt(p),max(0.,log2(pixels))).rgb;
  float s = max(0.,-q.y);
  color = mix(color,deep_,depth*(1.-mix(.26,.97,exp(-s*2.3)))*step(q.y,0.));
  return mix(color,deep_,depth*.68*smoothstep(.24,.46,s));
}

float edge(float age, float width) { return smoothstep(0.,width*.35,age)*(1.-smoothstep(width*.35,width,age)); }

/** Watercolour on wet paper: a pale wash, a deeper one, then the scene itself. */
vec3 watercolour(vec2 q) {
  vec4 reached = texture(wash,gl_FragCoord.xy/size);
  vec3 age = painted-reached.rgb;
  float grain = noise(gl_FragCoord.xy*.71)*.6+noise(gl_FragCoord.xy*.31+31.)*.4;
  float soft = mix(.006,.05,smoothstep(.35,.7,noise(q*3.1)));
  vec3 paper = blank_*(.982+.03*grain);
  vec3 pale = mix(paper,diluted(q,q.y < 0. ? 9. : 26.,0.),.70);
  vec3 deeper = mix(paper,diluted(q,q.y < 0. ? 24. : 90.,.85),.95);
  pale = pow(pale,vec3(1.+.24*(grain-.5)+.20*reached.a));
  deeper = pow(deeper,vec3(1.+.16*(grain-.5)+.12*reached.a));
  vec3 color = mix(paper,pow(pale,vec3(1.+.75*edge(age.r,.035))),smoothstep(0.,soft,age.r));
  color = mix(color,pow(deeper,vec3(1.+.20*edge(age.g,.03))),smoothstep(0.,soft*1.6,age.g));
  return mix(color,finished(),smoothstep(0.,.10,age.b));
}

void main() {
  vec2 q = (gl_FragCoord.xy-vec2(size.x*.5,size.y-horizonLine))/horizonLine;
  vec3 color = watercolour(q)+(hash(gl_FragCoord.xy)-.5)*.012;
  shown = vec4(color*wet,wet);
}
