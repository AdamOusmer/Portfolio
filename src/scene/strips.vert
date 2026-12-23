#version 300 es
precision highp float;
precision highp sampler2D;
#pragma palette

const float segments = 14.;

uniform sampler2D paths;
uniform sampler2D original;
uniform sampler2D flow;
uniform float time;
uniform float aspect;

out vec2 at;
flat out vec2 traits;
out vec3 tint;
flat out float airy;
flat out float clear;

vec2 along(float t, int row, float last) {
  float place = clamp(t,0.,1.)*last;
  int i = int(min(floor(place),last-1.));
  return mix(texelFetch(paths,ivec2(i+1,row),0).xy, texelFetch(paths,ivec2(i+2,row),0).xy, place-float(i));
}

float clouded(vec2 at) {
  vec3 ground = textureLod(flow,at,0.).rgb;
  return smoothstep(.35,.8,length(ground.rg*2.-1.))*(1.-smoothstep(.35,.6,ground.b));
}

vec3 cloudAt(vec2 p) {
  vec2 at = vec2(p.x/aspect,p.y);
  return mix(strokeCloud_,textureLod(original,at,4.).rgb,clouded(at));
}

void main() {
  vec4 strip = texelFetch(paths,ivec2(0,gl_InstanceID),0);
  float last = float(textureSize(paths,0).x-2);
  float t = float(gl_VertexID>>1)/segments, side = float(gl_VertexID&1)*2.-1.;
  float head = fract(strip.z+time*strip.y)*(1.+strip.w);
  float s = clamp(head-strip.w+t*strip.w,0.,1.);
  vec2 p = along(s,gl_InstanceID,last);
  vec2 ahead = along(s+.045,gl_InstanceID,last)-along(s-.045,gl_InstanceID,last);
  vec2 normal = vec2(-ahead.y,ahead.x)/max(length(ahead),1e-5);
  float swell = smoothstep(0.,.3,s)*(1.-smoothstep(.7,1.,s));
  vec2 middle = along(head-strip.w*.5,gl_InstanceID,last);
  vec3 under = mix(cloudAt(p), cloudAt(middle), .75);
  float lot = fract(strip.z*57.31);
  float sunny = smoothstep(.62,.88,dot(under,vec3(.35,.45,.2)));
  tint = mix(under, lot<.5 ? strokeShade_ : strokeLight_, mix(.45,1.,sunny)*(lot<.5 ? .02+.20*pow(1.-lot*2.,2.) : .03+.24*(lot*2.-1.)));
  airy = texelFetch(paths,ivec2(1,gl_InstanceID),0).z;
  clear = 1.;
  if (airy > .5) {
    vec3 air = textureLod(original,vec2(middle.x/aspect,middle.y),2.).rgb;
    clear = 1.-clouded(vec2(middle.x/aspect,middle.y));
    tint = air*(1.+.09*(lot-.46))+vec3(.016,.020,.030)*lot;
  }
  at = vec2(t,side);
  traits = vec2(lot,strip.z)*50.;
  p += normal*side*strip.x*swell*.5;
  gl_Position = vec4(p.x/aspect*2.-1., p.y*2.-1., 0., 1.);
}
