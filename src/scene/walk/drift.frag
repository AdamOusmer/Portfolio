in vec2 at;
out vec4 color;
uniform sampler2D clouds;
uniform sampler2D matte;
/** Left, bottom, width and height of the cloud in its painting. */
uniform vec4 part;
uniform float time;
uniform float there;
/** Quiets the lower part, where words lie on it. */
uniform float calm;
uniform sampler2D depths;
/** The size of the screen, how far the cloud is, and 1 when it may hide the mountain. */
uniform vec4 rank;
uniform float share;
/** Where the sun is on the screen, how wide its light spreads, and the width over height of the screen. */
uniform vec4 sun;
uniform vec2 size;
const float near = .6, far = 90.;
void main() {
  vec2 p = part.xy+at*part.zw;
  p.x = 1.-abs(mod(p.x,2.)-1.);
  p += breeze(p,0.,time,0.)*.4;
  float cover = smoothstep(.25,.75,textureLod(matte,p,0.).r)*there, low = calm*smoothstep(.19,.12,p.y);
  if (rank.w > 0.) {
    float ground = 2.*far*near/(far+near-(textureLod(depths,gl_FragCoord.xy/rank.xy*share,0.).r*2.-1.)*(far-near));
    cover *= smoothstep(-.2,.9,ground-rank.z);
  }
  float streak = noise(vec2(p.x*9.+p.y*14.,p.y*90.-p.x*16.))*.6+noise(vec2(p.x*30.+p.y*40.,p.y*260.-p.x*50.))*.4;
  vec3 pale = mix(strokeCloud_,strokeLight_,.25+.6*streak);
  vec3 tone = mix(textureLod(clouds,p,0.).rgb,pale,calm*mix(.45,1.,smoothstep(.20,.12,p.y))*smoothstep(.32,.20,p.y));
  cover = max(cover,low);
  vec2 off = (gl_FragCoord.xy/size-sun.xy)*vec2(sun.w,1.)/sun.z;
  tone += sunHigh_*exp(-dot(off,off))*(1.-tone)*.75;
  color = vec4(tone*cover,cover);
}
