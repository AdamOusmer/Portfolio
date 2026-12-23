precision highp float;

uniform vec2 size;
uniform float horizonLine;
uniform float rise;
uniform vec3 sun;
uniform sampler2D title;
uniform float ledge;

float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(.1031, .1030, .0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}

// How much of the name covers a point of the scene. Higher blur spreads it into a glow.
float lettering(vec2 q, float blur) {
  vec2 pixel = vec2(q.x*horizonLine+size.x*.5, horizonLine-q.y*horizonLine-(1.-rise)*size.y*.34);
  return texture2D(title, pixel/size, blur).r;
}

float spread(vec2 q, float reach, float blur) {
  return .25*(lettering(q+vec2(reach,reach*.6),blur)+lettering(q+vec2(-reach,reach*.6),blur)
             +lettering(q+vec2(reach,-reach*.6),blur)+lettering(q+vec2(-reach,-reach*.6),blur));
}

void main() {
  vec2 screen = gl_FragCoord.xy+vec2(0.,ledge);
  vec2 q = vec2((screen.x-size.x*.5)/horizonLine, 1.-(size.y-screen.y)/horizonLine);
  // Letters are smaller against the sky on tall screens, and so is their light.
  float scale = clamp(size.x/size.y,.4,1.);
  float tight = spread(q,.007*scale,2.5);
  float halo = .5*spread(q,.030*scale,4.5)+.5*spread(q,.085*scale,5.6);
  vec2 inward = (sun.xy-q)*.045;
  float streak = 0., weight = 1., total = 0.;
  vec2 p = q+inward*hash(screen);
  for (int i = 0; i < 10; i++) {
    streak += weight*lettering(p,3.4);
    total += weight;
    weight *= .86;
    p += inward;
  }
  gl_FragColor = vec4(tight, halo, streak/total, 1.);
}
