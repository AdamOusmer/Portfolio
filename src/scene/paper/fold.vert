#version 300 es
precision highp float;

in vec3 fromCorner;
in vec3 fromMiddle;
in float fromTint;
in vec3 toCorner;
in vec3 toMiddle;
in float toTint;

uniform float fold;
uniform float turn;
uniform float bob;
uniform float mirror;
uniform vec4 lens;
uniform vec3 eye;
uniform vec2 place;

out vec3 surface;
out float tint;

const float circle = 6.2831853;

vec3 random(float n) {
  return fract(sin(vec3(n, n+17.3, n+41.9))*vec3(43758.5453, 22578.1459, 19642.3490));
}

vec3 spin(vec3 v, vec3 axis, float angle) {
  return v*cos(angle)+cross(axis,v)*sin(angle)+axis*dot(axis,v)*(1.-cos(angle));
}

void main() {
  vec3 chance = random(float(gl_VertexID/3));
  float late = chance.x*.35+.25*clamp(fromMiddle.y/2.2,0.,1.);
  float part = smoothstep(0.,1.,clamp((fold*1.6-late)/1.,0.,1.));
  float loose = sin(part*3.14159);
  vec3 axis = normalize(chance-.5+.001);
  vec3 middle = mix(fromMiddle,toMiddle,part);
  float swirl = loose*(.9+.9*chance.y);
  middle.xz = mat2(cos(swirl),sin(swirl),-sin(swirl),cos(swirl))*middle.xz;
  middle += loose*vec3((chance.x-.5)*1.5,.1+chance.y*.5,(chance.z-.5)*1.4);
  float point = float(gl_VertexID%3)*2.0943951;
  vec3 scrap = vec3(cos(point),sin(point),.25*cos(point*2.))*(.045+.03*chance.y);
  vec3 corner = spin(mix(mix(fromCorner,toCorner,part),scrap,smoothstep(.1,.75,loose)),axis,part*circle*(1.+step(.6,chance.z)));
  vec3 p = middle+corner;
  p.xz = mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p.xz;
  p.y += bob;
  surface = p;
  tint = part < .5 ? fromTint : toTint;
  p.y *= mirror;
  float depth = eye.z-p.z;
  gl_Position = vec4(lens.x*p.x+place.x*depth, lens.y*(p.y-eye.y)+lens.z*depth, depth*(depth/40.-1.), depth);
}
