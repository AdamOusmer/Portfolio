in vec2 at;
out vec4 color;
const float waterline = .3111;
uniform vec2 size;
uniform vec4 art;
uniform float time;
uniform float sun;
uniform float light;
uniform sampler2D open;
uniform sampler2D mirrored;
uniform sampler2D picture;
uniform float share;

/** The shadow at the foot of the mountain. The sun is behind it and to the right, so the shadow falls forwards and to the left. */
float shadeAt(vec2 spot, float sway) {
  float shade = 0.;
  for (int i = 0; i < 9; i++) {
    float far = (float(i)+.5)/9.;
    vec2 above = spot+vec2(far*.05+sway,far*.075)*vec2(size.y/size.x,1.);
    shade += texture(picture,above*share).a*(1.-far)*2./9.;
  }
  return shade;
}

/** The lake under the mountain, up to the far shore, with the sky over it. */
void main() {
  vec2 p = (at-art.xy)/art.zw, across = dFdx(p), rise = dFdy(p);
  vec2 off = vec2(1.-abs(mod(p.x,2.)-1.)-sun,p.y-waterline)*vec2(16./9.,1.)/(1.-waterline);
  if (p.y >= waterline) {
    vec3 sky = textureGrad(open,p,across,rise).rgb;
    sky = mix(sky,mix(sunHigh_,strokeLight_,.5),.41*smoothstep(waterline+.01,waterline+.08,p.y));
    sky = sunOver(sky,off,light);
    color = vec4(sky+(hash(gl_FragCoord.xy)-.5)*.008,1.);
    return;
  }
  float depth = (waterline-p.y)/waterline, away = 1./(depth+.09);
  vec2 water = vec2((p.x-.5)*away*5.,away*3.4);
  float wave = noise(water+vec2(time*.10,time*.34))-.5;
  float chop = noise(water*vec2(2.3,2.9)+vec2(-time*.16,time*.52))-.5;
  vec2 shift = vec2((wave*.012+chop*.006)*(.15+depth),(wave*.03+chop*.014)*depth);
  vec2 lean = leanAt(vec2(at.x,1.-at.y/max(.001,art.y+waterline*art.w)));
  shift += lean*vec2(.012,.02);
  shift.y = min(shift.y,waterline-.002-p.y);
  float shine = smoothstep(.12,.42,wave+chop*.5)*exp(-depth*3.)*smoothstep(0.,.06,depth);
  vec3 tone = textureGrad(open,p+shift,across,rise).rgb;
  vec4 image = vec4(0.);
  float veer = shift.x*2.6+chop*.010*smoothstep(0.,.25,depth);
  for (int i = -2; i <= 2; i++) image += textureLod(mirrored,at+vec2(veer+float(i)*(.0004+depth*.009),shift.y+abs(float(i))*depth*.004)*art.zw,0.)/5.;
  float fade = .92*exp(-depth*1.5);
  tone = tone*(1.-image.a*fade)+image.rgb*waterTint_*1.22*fade;
  float shade = shadeAt(at,shift.x*2.);
  tone = mix(tone,mix(deep_,stemDark_,.45),.66*smoothstep(0.,1.,shade));
  tone = sunUnder(tone*(1.+shine*.35),off,chop+wave*.5+(lean.y+lean.x*.35)*.12,light*(1.-image.a));
  float lapping = texture(picture,(at+vec2(0.,(2.+3.*(wave+.5))/900.))*share).a*smoothstep(.02,.22,chop+wave*.6);
  tone = mix(tone,mix(crestTone_,strokeShade_,.35),.55*lapping);
  float dim = smoothstep(.74,.06,at.y/max(.001,art.y+waterline*art.w));
  tone = mix(tone,paper_,dim)+crestAt(lean,1.-dim);
  color = vec4(tone+(hash(gl_FragCoord.xy)-.5)*.008,1.);
}
