const float waterline = .3111;
uniform sampler2D surface;
uniform float rippling;
uniform vec4 rings[4];

/** The rings of `rings.ts`: where each one started, its age and its strength. */
vec2 ringsAt(float x, float depth) {
  vec2 lean = vec2(0.);
  for (int i = 0; i < 4; i++) {
    vec4 ring = rings[i];
    if (ring.w <= 0.) continue;
    vec2 off = vec2((x-ring.x)*16./9.,(depth-ring.y)*waterline*3.2);
    float reach = length(off), gap = reach-ring.z*.3, wide = .045+.02*ring.z;
    lean += off/max(reach,.004)*sin(gap*84.)*exp(-gap*gap/(wide*wide))*smoothstep(0.,.03,reach)*ring.w;
  }
  return lean*1.3;
}

/** Which way the water leans where the ripples pass. `depth` runs from the horizon to the near edge. */
vec2 washAt(float x, float depth) {
  if (rippling <= 0.) return vec2(0.);
  vec2 s = vec2(x,depth), texel = vec2(1.5/384.,1.5/160.);
  vec2 lean = vec2(texture2D(surface,s+vec2(texel.x,0.)).r-texture2D(surface,s-vec2(texel.x,0.)).r,
                   texture2D(surface,s+vec2(0.,texel.y)).r-texture2D(surface,s-vec2(0.,texel.y)).r);
  return lean*16./(1.+length(lean)*12.)+ringsAt(x,depth);
}

float crestOf(vec2 lean) { return (lean.y+lean.x*.35)*1.7; }

/** The rings that a boat at rest sends out. `boat` is where its keel meets the water, then its length. */
float ringAround(vec2 at, vec3 boat, float time) {
  float reach = length((at-boat.xy)*vec2(16./9.,3.4)/boat.z);
  return sin(reach*15.-time*2.6)*exp(-reach*1.9)*smoothstep(.25,.6,reach);
}
