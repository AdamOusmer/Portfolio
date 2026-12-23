#version 300 es
precision highp float;
#pragma palette

in vec3 surface;
in float tint;
uniform vec3 eye;
uniform float mirror;
uniform vec2 evening;
out vec4 color;

float hash(vec2 p) {
  vec3 v = fract(p.xyx*vec3(.1031,.1030,.0973));
  v += dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}

void main() {
  if (surface.y < 0.) discard;
  vec3 normal = normalize(cross(dFdx(surface),dFdy(surface)));
  vec3 toward = normalize(vec3(eye.x,eye.y*mirror,eye.z)-surface);
  if (dot(normal,toward) < 0.) normal = -normal;
  float stroke = noise(vec2(dot(surface,vec3(9.,5.,3.)),dot(surface,vec3(-14.,32.,20.))))-.5;
  float key = dot(normal,normalize(vec3(-.62,.66,.42)))*.55+.27;
  key += ((fract(tint)-.45)*.15+stroke*.22);
  float glow = max(0.,dot(normal,normalize(vec3(.86,.12,-.1))));
  vec3 shade = mix(foldDark_,foldDim_,smoothstep(-.1,.38,key));
  shade = mix(shade,foldPale_,smoothstep(.30,.56,key));
  shade = mix(shade,foldLit_,smoothstep(.56,.86,key));
  if (tint >= 1.) {
    shade = mix(accentDark_,accentDim_,smoothstep(-.1,.34,key));
    shade = mix(shade,accentPale_,smoothstep(.28,.62,key));
    shade = mix(shade,accentLit_,smoothstep(.62,.9,key));
  }
  shade = mix(shade,foldGlow_,glow*.6);
  shade *= .84+.16*smoothstep(0.,.5,surface.y);
  shade *= mix(vec3(1.),vec3(.34,.39,.56),evening.x);
  // Lit from inside, strongest near the foot, where the flame would be.
  float heat = .62+.62*exp(-surface.y*.5)+.13*stroke;
  float facing = abs(dot(normal,toward));
  vec3 fire = tint >= 1. ? mix(vec3(.92,.42,.25),vec3(1.,.66,.40),smoothstep(.5,1.1,heat)) : mix(vec3(1.,.64,.38),vec3(1.,.90,.70),smoothstep(.45,1.05,heat));
  shade = mix(shade,fire*heat*(.50+.50*facing)*1.14,evening.y*.86);
  shade = min(shade,vec3(1.,.97,.90));
  color = vec4(shade,1.);
}
