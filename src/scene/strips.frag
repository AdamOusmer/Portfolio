#version 300 es
precision highp float;

uniform sampler2D flow;
uniform vec2 size;
uniform float joined;

in vec2 at;
flat in vec2 traits;
in vec3 tint;
flat in float airy;
flat in float clear;
out vec4 color;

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

void main() {
  float hair = noise(vec2(at.x*5.+traits.x, at.y*5.+traits.y));
  float ends = smoothstep(0.,.5,at.x+(hair-.5)*.4)*(1.-smoothstep(.55,1.,at.x+(hair-.5)*.2));
  float sides = 1.-smoothstep(.5,1.,abs(at.y)+(hair-.5)*.4);
  float load = mix(smoothstep(-.1,.8,hair),1.,smoothstep(0.,.7,at.x));
  vec3 ground = texture(flow,gl_FragCoord.xy/size).rgb;
  float owl = smoothstep(.35,.6,ground.b);
  float cloud = airy*smoothstep(.10,.35,length(ground.rg*2.-1.));
  color = vec4(tint*(1.+(hair-.5)*.06), ends*sides*load*(1.-owl)*(1.-cloud)*clear*joined*mix(.80,.70,airy));
}
