const vec2 middle = vec2(.5, waterline);

varying vec2 at;
uniform sampler2D picture;
uniform float time;
uniform float strength;
uniform sampler2D stand;
uniform vec4 berth;
uniform float foot;
uniform float rise;
uniform float near;
uniform float sun;
uniform float light;

void main() {
  vec2 p = at;
  float shine = 0., crest = 0., swell = 0.;
  if (at.y < waterline) {
    float depth = (waterline-at.y)/waterline;
    float far = 1./(depth+.09);
    vec2 water = vec2((at.x-.5)*far*5., far*3.4);
    float wave = noise(water+vec2(time*.10,time*.34))-.5;
    float chop = noise(water*vec2(2.3,2.9)+vec2(-time*.16,time*.52))-.5;
    vec2 lean = washAt(at.x,depth);
    crest = crestOf(lean);
    p.x += ((wave*.012+chop*.006)*(.15+depth)+lean.x*.012)*strength;
    p.y = min(waterline-.002, p.y+((wave*.03+chop*.014)*depth+lean.y*.02)*strength);
    swell = chop+wave*.5;
    shine = smoothstep(.12,.42,wave+chop*.5)*exp(-depth*3.)*smoothstep(0.,.06,depth);
  } else {
    p += breeze(at,waterline,time,1.)*strength;
  }
  vec3 color = texture2D(picture,middle+(p-middle)/near).rgb;
  color += mix(crestTone_,sunlit_,.45)*crest*.16*strength;
  vec2 off = vec2((at.x-.5)/near+.5-sun,(at.y-waterline)/near)*vec2(16./9.,1.)/(1.-waterline);
  color = at.y < waterline ? sunUnder(color,off,swell+crest*.12,light) : sunOver(color,off,light);
  float under = berth.y-at.y;
  if (berth.w > 0. && under > 0.) {
    vec2 bend = (p-at)*vec2(1.6,1.);
    vec2 uv = vec2((at.x+bend.x-berth.x)/berth.z, foot+(1.-rise)+(under*1.15-bend.y)/berth.w);
    vec2 inside = step(vec2(0.,foot),uv)*step(uv,vec2(1.));
    vec4 mirrored = texture2D(stand,uv)*inside.x*inside.y;
    float fade = .62*exp(-under*4.5);
    color = color*(1.-mirrored.a*fade)+mirrored.rgb*waterTint_*fade;
  }
  gl_FragColor = vec4(color*(1.+shine*.35*strength),1.);
}
