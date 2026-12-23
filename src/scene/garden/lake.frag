in vec2 at;
out vec4 color;
const float waterline = .3111;
uniform vec2 size;
uniform vec4 art;
uniform float time;
/** Middle and half width of the cloud bank, in shares of the width. */
uniform vec2 bank;
uniform sampler2D open;
uniform sampler2D scene;

/** Mist at the foot of the bank, where the cloud lies down on the water. */
vec4 mist(float shore) {
  float side = (at.x-bank.x)/bank.y, up = (at.y-shore)*size.y/(bank.y*size.x);
  if (abs(up) > .34 || abs(side) > 1.6) return vec4(0.);
  float ragged = noise(vec2(side*4.-time*.05,2.))*.5+noise(vec2(side*11.+time*.07,5.))*.25;
  float reach = smoothstep(1.55,.55,abs(side)+ragged*.5);
  if (reach <= 0.) return vec4(0.);
  float body = exp(-pow(up/(up > 0. ? .045 : .042),2.))+.42*exp(-pow(up/(up > 0. ? .085 : .085),2.));
  float strokes = noise(vec2(side*7.-time*.07,up*62.+ragged*3.))*.6+noise(vec2(side*19.+time*.05,up*130.))*.4;
  float there = clamp(reach*body*(.28+1.1*smoothstep(.22,.78,strokes)),0.,.94);
  vec3 tone = mix(mix(strokeShade_,petalTurn_,.5),mix(strokeLight_,sunHigh_,.5),smoothstep(.30,.80,strokes)*smoothstep(-.10,.05,up));
  return vec4(mix(tone,horizonNear_,.16+.18*strokes),there);
}

/** The empty lake, with everything that stands on it and its reflection. */
void main() {
  vec2 p = (at-art.xy)/art.zw, across = dFdx(p), rise = dFdy(p);
  float shore = art.y+waterline*art.w;
  vec4 haze = mist(shore);
  vec2 off = vec2(p.x-.5,p.y-waterline)*vec2(16./9.,1.)/(1.-waterline);
  if (p.y >= waterline) {
    vec4 above = textureLod(scene,at,0.);
    vec3 sky = sunOver(textureGrad(open,p,across,rise).rgb,off,min(1.,time*.6));
    color = vec4(mix(sky*(1.-above.a)+above.rgb,haze.rgb,haze.a)+(hash(gl_FragCoord.xy)-.5)*.008,1.);
    return;
  }
  float depth = (waterline-p.y)/waterline, far = 1./(depth+.09);
  vec2 water = vec2((p.x-.5)*far*5.,far*3.4);
  float wave = noise(water+vec2(time*.10,time*.34))-.5;
  float chop = noise(water*vec2(2.3,2.9)+vec2(-time*.16,time*.52))-.5;
  vec2 shift = vec2((wave*.012+chop*.006)*(.15+depth),(wave*.03+chop*.014)*depth);
  vec2 lean = leanAt(vec2(at.x,1.-at.y/shore));
  shift += lean*vec2(.012,.02);
  shift.y = min(shift.y,waterline-.002-p.y);
  float shine = smoothstep(.12,.42,wave+chop*.5)*exp(-depth*3.)*smoothstep(0.,.06,depth);
  vec3 tone = textureGrad(open,p+shift,across,rise).rgb;
  float under = shore-at.y;
  vec2 up = vec2(at.x+shift.x*art.z*1.6,shore+under*1.12-shift.y*art.w+.001);
  vec4 mirrored = vec4(0.);
  float blur = under*size.y*.010;
  for (int i = -1; i <= 1; i++) mirrored += textureLod(scene,up+vec2(float(i)*blur/size.x,0.),0.)/3.;
  float fade = mix(.66,.84,exp(-under*40.))*exp(-under*5.2);
  tone = tone*(1.-mirrored.a*fade)+mirrored.rgb*waterTint_*fade;
  tone = sunUnder(tone*(1.+shine*.35),off,chop+wave*.5+(lean.y+lean.x*.35)*.12,min(1.,time*.6));
  tone = mix(tone,haze.rgb,haze.a);
  float dim = smoothstep(.87,.10,at.y/shore);
  tone = mix(tone,paper_,dim)+crestAt(lean,1.-dim);
  color = vec4(tone+(hash(gl_FragCoord.xy)-.5)*.008,1.);
}
