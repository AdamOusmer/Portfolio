layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 growth;
layout(location=3) in vec3 surface;
layout(location=4) in float plant;
layout(location=5) in vec2 span;
layout(location=6) in vec3 chance;
uniform sampler2D depths;
uniform vec2 size;
out vec2 at;
flat out vec4 tint;
flat out vec4 trait;

void main() {
  int id = int(plant+.5);
  float along = float(gl_VertexID>>1)/3.-.5, side = float(gl_VertexID&1)*2.-1.;
  vec3 p = position, n = normal;
  vec3 ahead = position+growth*4., tilt = normal;
  if (surface.z < 2.5) { unfurl(p,n,surface,id); unfurl(ahead,tilt,surface+(span.x < 0. ? vec3(0.) : vec3(4.,-4.,0.)),id); }
  vec4 here = project(placed(p,id)), there = project(placed(ahead,id));
  vec2 a = here.xy/here.w, way = (there.xy/there.w-a)*size;
  float shown = clamp(length(way)/(8./948.*size.y*places[id].w),.0,1.);
  way = normalize(way+vec2(1e-4,0.));
  bool lip = span.x < 0.;
  float swing = (chance.x-.5)*(lip ? .05 : surface.z > 2.5 ? .10 : .42);
  way = rotate(swing)*way;
  float depth = here.z/here.w*.5+.5;
  float unitSize = size.y/948.*places[id].w/here.w;
  float hidden = 0.;
  for (int i = 0; i < 9; i++) {
    vec2 aside = vec2(i%3-1,i/3-1)*unitSize*5./size;
    hidden += smoothstep(.010,.024,depth-textureLod(depths,a*.5+.5+aside,0.).r)/9.;
  }
  float reach = abs(span.x)*unitSize*mix(.45,1.,shown), wide = span.y*unitSize*(lip ? 1. : mix(.55,1.,smoothstep(0.,40.,surface.y+step(2.5,surface.z)*99.)));
  float bend = (chance.y-.5)*(surface.z > 2.5 || lip ? .1 : .9);
  if (!lip && surface.z < 2.5) along = min(along,-.5+max(.12,.5+(surface.y+2.)/abs(span.x))*(along+.5));
  vec2 q = a*size*.5+way*along*reach+vec2(-way.y,way.x)*(side*wide*.5+bend*(along*along-.08)*reach*.35);
  vec3 facing = turned(n,id);
  // A stroke seen edge-on is half of either side, so that its colour never jumps as the flower sways.
  float front = smoothstep(-.16,.16,facing.z), petal = step(surface.z,2.5), run = runner(around(position,id),surface.z);
  if (petal < .5) hidden = max(hidden,1.-smoothstep(-.02,.30,facing.z));
  vec3 outside = vec3(facing.xy,max(facing.z,0.)), within = vec3(-facing.xy,max(-facing.z,0.));
  vec3 paint = front > 0. ? edgeLit(paintFlower(outside,surface,0.,chance.z),outside,surface,run) : vec3(0.);
  if (front < 1. && petal > .5) paint = mix(edgeLit(paintFlower(within,surface,1.,chance.z),within,surface,run),paint,front);
  tint = vec4(paint,1.-hidden);
  trait = vec4(chance.xy,abs(span.x)/span.y,depth);
  at = vec2(float(gl_VertexID>>1)/3.,side);
  gl_Position = hidden > .995 ? vec4(2.,2.,0.,1.) : vec4(q/(size*.5),0.,1.);
}
