varying vec2 at;
uniform sampler2D picture;
uniform float time;
uniform float strength;
uniform sampler2D boat;
uniform vec4 berth;
uniform float roll;
uniform float unrest;
uniform float sun;

// The berth holds where the keel meets the water, then the boat's length and opacity.
vec4 boatAt(vec2 p) {
  vec2 q = (p-berth.xy)*vec2(16./9.,1.)/berth.z;
  q = mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*q;
  vec2 uv = vec2(q.x+.5,q.y*1.5+.30);
  vec2 inside = step(0.,uv)*step(uv,vec2(1.));
  return texture2D(boat,uv)*inside.x*inside.y*berth.w;
}

void main() {
  vec2 p = at;
  float shine = 0., crest = 0., depth = 0., swell = 0.;
  if (at.y < waterline) {
    depth = (waterline-at.y)/waterline;
    float far = 1./(depth+.09);
    vec2 water = vec2((at.x-.5)*far*5., far*3.4);
    float wave = noise(water+vec2(time*.14,time*.46))-.5;
    float chop = noise(water*vec2(2.3,2.9)+vec2(-time*.22,time*.70))-.5;

    float ring = ringAround(at,berth.xyz,time)*berth.w*(1.+unrest*2.2);
    vec2 lean = washAt(at.x,depth);
    crest = crestOf(lean);

    p.x += ((wave*.016+chop*.008)*(.15+depth)+lean.x*.012)*strength;
    p.y = min(waterline-.002, p.y+((wave*.038+chop*.018)*depth+ring*.007+lean.y*.02)*strength);
    shine = smoothstep(.12,.42,wave+chop*.5)*exp(-depth*3.)*smoothstep(0.,.06,depth)+ring*.22;
    swell = chop+wave*.5;
  } else {
    p += breeze(at,waterline,time*1.45,0.)*strength*1.25;
  }
  vec3 color = texture2D(picture,p).rgb;
  color *= 1.+shine*.35*strength;
  color += mix(crestTone_,sunlit_,.45)*crest*.16*strength;
  vec2 off = vec2(at.x-sun,at.y-waterline)*vec2(16./9.,1.)/(1.-waterline);
  color = at.y < waterline ? sunUnder(color,off,swell+crest*.12,strength) : sunOver(color,off,strength);

  float under = max(0.,berth.y-at.y)/berth.z;
  vec2 bend = (p-at)*vec2(1.2,.5)*smoothstep(0.,.12,under);
  vec4 hull = boatAt(vec2(at.x+bend.x,max(at.y,berth.y+under*berth.z*1.15+abs(bend.y))));
  if (under > 0.) {
    color *= 1.-.35*berth.w*exp(-under*22.)*smoothstep(.36,.16,abs(at.x-berth.x)*16./9./berth.z);
    hull = vec4(hull.rgb*waterTint_*mix(.75,1.,waterTint_.r),hull.a)*.72*exp(-under*2.6);
  }
  gl_FragColor = vec4(color*(1.-hull.a)+hull.rgb,1.);
}
