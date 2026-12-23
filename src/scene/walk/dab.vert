layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 growth;
layout(location=3) in vec3 stroke;
layout(location=4) in vec3 chance;
uniform sampler2D depths;
uniform vec2 size;
/** How much of the pictures of the mountain is in use, across and up. */
uniform float part;
out vec2 at;
out float height;
flat out vec4 tint;
flat out vec4 trait;

float depthOf(float stored) { return 2.*far*near/(far+near-(stored*2.-1.)*(far-near)); }

void main() {
  float along = float(gl_VertexID>>1)/3.-.5, side = float(gl_VertexID&1)*2.-1.;
  gl_Position = vec4(2.,2.,0.,1.);
  if (dot(normal,normalize(eye-position)) < -.3) return;
  vec4 here = project(position), there = project(position+growth*.12);
  if (here.w < near) return;
  vec2 a = here.xy/here.w;
  if (max(abs(a.x),abs(a.y)) > 1.25) return;
  vec2 way = (there.xy/there.w-a)*size*.5;
  float unit_ = lens.y*size.y*.5/here.w;
  float shown = clamp(length(way)/(.12*unit_),0.,1.);
  way = normalize(way+vec2(1e-4,0.));
  float swing = (chance.x-.5)*(stroke.x < 0. ? .7 : .16);
  way = mat2(cos(swing),sin(swing),-sin(swing),cos(swing))*way;
  float behind = here.w-depthOf(textureLod(depths,(a*.5+.5)*part,0.).r);
  float hidden = stroke.x < 0. ? smoothstep(.12,.30,behind) : smoothstep(.5,.9,behind);
  if (hidden > .98) return;
  float reach = stroke.y*unit_*mix(.5,1.,shown), wide = stroke.z*unit_;
  float bend = (chance.y-.5)*.8;
  vec2 q = way*along*reach+vec2(-way.y,way.x)*(side*wide*.5+bend*(along*along-.08)*reach*.35);
  height = position.y+q.y/unit_;
  tint = vec4(paintSlope(normal,position,stroke.x,chance.z),1.-hidden);
  trait = vec4(chance.xy,stroke.y/stroke.z,here.w-(stroke.x < 0. ? 0. : .6));
  at = vec2(float(gl_VertexID>>1)/3.,side);
  gl_Position = vec4(a+q/(size*.5),0.,1.);
}
