in vec3 surface;
in vec3 facing;
flat in float tint;
out vec4 color;
uniform sampler2D depths;
uniform vec2 size;
uniform float part;
const float near = .6, far = 90.;
void main() {
  float ground = 2.*far*near/(far+near-(textureLod(depths,gl_FragCoord.xy/size*part,0.).r*2.-1.)*(far-near));
  if (ground < 1./gl_FragCoord.w) discard;
  vec3 n = normalize(facing);
  if (n.z < 0.) n = -n;
  float stroke = noise(vec2(dot(surface,vec3(9.,5.,3.)),dot(surface,vec3(-14.,32.,20.))))-.5;
  float key = dot(n,normalize(vec3(.62,.60,.50)))*.60+.27+(fract(tint)-.45)*.15+stroke*.20;
  vec3 c = mix(foldDark_,foldDim_,smoothstep(-.1,.38,key));
  c = mix(c,foldPale_,smoothstep(.30,.56,key));
  c = mix(c,foldLit_,smoothstep(.56,.86,key));
  if (tint >= 1.) {
    c = mix(accentDark_,accentDim_,smoothstep(-.1,.34,key));
    c = mix(c,accentPale_,smoothstep(.28,.62,key));
    c = mix(c,accentLit_,smoothstep(.62,.9,key));
  }
  color = vec4(c*(.84+.16*smoothstep(0.,.5,surface.y)),1.);
}
