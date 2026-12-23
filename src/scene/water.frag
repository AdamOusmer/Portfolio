#version 300 es
precision highp float;

#pragma palette

out vec4 shown;
uniform vec2 size;
uniform float horizonLine;
uniform float time;
uniform float light;
uniform float rise;
uniform vec3 sun;
uniform sampler2D surface;
uniform float rippling;
uniform sampler2D title;
uniform sampler2D picture;
uniform vec3 painting;
uniform vec3 lamp;
uniform float flare;
uniform sampler2D figure;
uniform sampler2D mirrored;
uniform float folded;
uniform vec4 figureFrame;
uniform vec4 mirroredFrame;
uniform sampler2D halo;
uniform vec3 laid;
uniform float line;
uniform vec2 mood;
uniform float mist;
uniform float bagel;

float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(.1031, .1030, .0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
             mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y);
}

vec3 horizonAt(float x) {
  float dx = x-sun.x;
  vec3 dusk = mix(horizonFar_,horizonNear_,exp(-dx*dx*1.1));
  return mix(dusk,vec3(.065,.085,.165),mood.x);
}

vec3 tintAt(float x) {
  float dx = x-sun.x;
  return mix(mix(haloFar_,haloNear_,exp(-dx*dx*3.2)),vec3(1.,.80,.60),mood.x);
}

// The name shines: a tight edge, a wide halo, and streaks that leave the letters away from the sun (halo.frag).
vec3 radiance(vec2 q) {
  float scale = clamp(size.x/size.y,.4,1.);
  vec3 shed = texture(halo, vec2(q.x*horizonLine+size.x*.5, q.y*horizonLine+size.y-horizonLine-laid.z)/laid.xy).rgb;
  vec2 toLamp = (q-lamp.xy)*vec2(1.,1.3);
  float near = lamp.z*exp(-dot(toLamp,toLamp)*9.);
  float breath = .88+.24*noise(vec2(q.x*1.7-time*.10,time*.04));
  float power = (breath+near*.8)*(1.+flare);
  vec3 tint = tintAt(q.x);
  return mix(tint,vec3(1.),.45)*shed.r*.27*power + tint*(shed.g*.38+shed.b*.28)*power*scale;
}

vec3 brushed(vec2 q, vec2 drift, float blur) {
  vec2 at = vec2(1.-(size.x*.5/horizonLine-q.x+painting.z)*painting.y/painting.x, q.y*painting.y)+drift;
  at.y = min(at.y,.998);
  return texture(picture,at,blur).rgb;
}

// How much of a colour is cloud: bright, and neither blue like the open sky nor pink like the horizon.
float cloudy(vec3 color) {
  return smoothstep(.20,.05,color.b-color.r)*smoothstep(.20,.07,color.r-color.g)*smoothstep(.50,.80,dot(color,vec3(.3,.55,.15)));
}

// Paints the same sky at another time of day: night keeps its shapes in deep blue, dawn warms them.
vec3 graded(vec3 color, float y) {
  float value = dot(color,vec3(.3,.55,.15));
  float cloud = cloudy(color);
  vec3 dark = mix(vec3(.060,.068,.150),vec3(.014,.026,.066),smoothstep(0.,.75,y));
  dark *= smoothstep(.02,.42,value)*(.72+.42*value);
  dark = mix(dark,mix(vec3(.13,.18,.34),vec3(.33,.40,.60),smoothstep(.70,.99,value)),cloud*.88);
  vec3 pink = mix(color*vec3(1.,.90,.94),horizonNear_,.30*exp(-y*2.4)*(1.-cloud));
  vec3 day = mix(color,pink,mood.y)*mix(vec3(1.),vec3(.64,.50,.68),min(1.,mood.x*1.4));
  return mix(day,dark,smoothstep(.35,1.,mood.x));
}

float stars(vec2 q) {
  vec2 p = vec2(q.x-painting.z,q.y)*painting.y;
  float shine = 0.;
  for (int layer = 0; layer < 2; layer++) {
    float cells = layer == 0 ? 15. : 34.;
    vec2 cell = floor(p*cells), at = fract(p*cells)-.5;
    float chance = hash(cell+float(layer)*37.);
    vec2 off = at-(vec2(hash(cell+3.1),hash(cell+8.7))-.5)*.6;
    off = vec2(dot(off,vec2(.93,.37)),dot(off,vec2(-.37,.93))*1.5);
    float size = layer == 0 ? .055 : .085;
    float twinkle = .62+.38*sin(time*(.6+chance*1.7)+chance*90.);
    shine += step(layer == 0 ? .80 : .72,chance)*exp(-dot(off,off)/(size*size))*twinkle*(layer == 0 ? 1. : .45)*(.2+.8*pow(hash(cell+5.5),2.));
  }
  return shine;
}

// A toasted ring with seeds, lit from the upper left. `off` is measured from its middle.
vec4 toasted(vec2 off, float radius) {
  float turn = time*.05;
  vec2 p = off/radius, way = p/max(length(p),.001);
  vec2 turned = mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p;
  float far = length(p)+.05*(noise(turned*2.3+4.)-.5);
  float soft = 1.3/(radius*horizonLine);
  float ring = smoothstep(1.,1.-soft*2.,far)*smoothstep(.27,.27+soft*2.,far);
  float across = clamp((far-.635)/.365,-1.,1.);
  float around = atan(turned.y,turned.x)/6.28319;
  float lit = dot(vec3(way*across,sqrt(1.-across*across)),vec3(-.43,.68,.60));
  float grain = noise(turned*vec2(5.,7.)+across*3.)-.5;
  vec3 color = mix(crust_,baked_,smoothstep(-.35,.80,lit+grain*.42));
  color = mix(color,sunHigh_,.55*smoothstep(.80,1.05,lit+grain*.16));
  color = mix(color,horizonNear_,.28*smoothstep(.25,-.45,lit));
  vec2 grid = vec2((around+.5)*17.,across*1.9+4.), cell = floor(grid);
  float chance = hash(vec2(mod(cell.x,17.),cell.y)+2.7);
  vec2 seat = fract(grid)-.5-(vec2(hash(cell+1.3),hash(cell+6.1))-.5)*.45;
  float lean = chance*19.;
  seat = mat2(cos(lean),sin(lean),-sin(lean),cos(lean))*seat;
  float seed = smoothstep(.27,.17,length(seat*vec2(1.,1.9)))*step(.34,chance)*smoothstep(.95,.70,abs(across));
  return vec4(mix(color,chance > .74 ? poppy_ : sesame_,seed*.92),ring);
}

vec3 sky(vec2 q, float blur) {
  float y = max(q.y,0.);
  float along = dot(q,vec2(.93,.37)), across = dot(q,vec2(-.37,.93));
  float gust = noise(vec2(along*2.2-time*.11,across*4.5))-.5;
  float curl = noise(vec2(along*5.5-time*.17,across*9.+7.))-.5;
  vec2 sway = (vec2(.93,.37)*gust*.016+vec2(-.37,.93)*curl*.0045)*smoothstep(0.,.16,y);
  vec3 color = brushed(vec2(q.x,y),sway,blur);

  float bright = smoothstep(.55,.95,color.r);
  color *= 1.+bright*.16*(noise(vec2(q.x*1.6-time*.10,y*2.2+time*.03))-.5);

  float body = cloudy(color);
  float open = (1.-smoothstep(.05,.35,body))*smoothstep(.25,.5,color.b);
  color = graded(color,y);
  color = mix(color,vec3(.885,.920,.985),mist*(1.-.45*body)*mix(.30,.62,smoothstep(0.,.35,y)));
  if (mood.x > .3) {
    color += vec3(1.,.92,.80)*stars(q)*open*smoothstep(.04,.22,y)*smoothstep(.3,1.,mood.x);
  }
  float day = 1.-smoothstep(.45,1.,mood.x);

  vec2 off = q-sun.xy;
  float d = length(off)+.0035*(noise(q*46.+floor(time*1.5))-.5);
  float disc = smoothstep(sun.z*1.05,sun.z*.93,d);
  color += sunlit_*light*day*(.16*exp(-d*14.)+.04*exp(-d*4.));
  if (bagel > 0.) {
    vec4 ring = toasted(off,sun.z);
    return mix(color,ring.rgb,ring.a*light*day);
  }
  return mix(color,mix(sunLow_,sunHigh_,smoothstep(-.8,.8,off.y/sun.z)),disc*light*day);
}

// Each wave fades once it is finer than a pixel, which keeps the far water calm and clean.
vec2 wave(vec2 p, vec2 direction, float k, float steepness, float footprint) {
  float visible = exp(-pow(k*footprint*direction.y,2.)*1.3);
  float phase = dot(p,direction)*k + time*sqrt(k)*.40;
  return direction*cos(phase)*steepness*visible;
}

vec2 swell(vec2 p, float footprint) {
  vec2 q = p + .22*vec2(noise(p*1.3+time*.05),noise(p*1.1+9.-time*.04));
  float gust = .55+.9*noise(p*vec2(.7,.5)+vec2(time*.05,time*.09));
  vec2 slope = wave(q,vec2(.28,.96),4.1,.30,footprint);
  slope += wave(q,vec2(-.47,.88),6.7,.26,footprint);
  slope += wave(q,vec2(.62,.78),10.3,.21,footprint);
  slope += wave(q,vec2(-.17,.985),15.1,.19,footprint)*gust;
  slope += wave(q,vec2(.41,.91),23.7,.15,footprint)*gust;
  slope += wave(q,vec2(-.71,.70),34.9,.11,footprint)*gust;
  return slope;
}

vec3 water(vec2 q, vec2 screen) {
  float s = -q.y;
  float distance = .34/(s+.006);
  float footprint = distance*distance/(.34*horizonLine);
  vec2 world = vec2(q.x*distance, distance);
  vec2 slope = swell(world,footprint);

  float crest = 0.;
  if (rippling > 0.) {
    vec2 at = vec2(screen.x/size.x, (screen.y-line)/(size.y-line));
    vec2 texel = vec2(1.5/384., 1.5/160.);
    vec2 lean = vec2(texture(surface,at+vec2(texel.x,0.)).r-texture(surface,at-vec2(texel.x,0.)).r,
                     texture(surface,at+vec2(0.,texel.y)).r-texture(surface,at-vec2(0.,texel.y)).r);
    lean *= 16./(1.+length(lean)*12.);
    slope += lean;
    crest = lean.y+lean.x*.35;
  }

  vec2 bend = slope*vec2(.05,.12)*(s+.035);
  vec2 mirror = vec2(q.x+bend.x, abs(s*1.03+bend.y));
  vec3 color = sky(mirror, 1.6);

  float fresnel = mix(.26,.97,exp(-s*2.3));
  vec3 deep = mix(deep_,deep_*.42,mood.x);
  float day = 1.-smoothstep(.45,1.,mood.x);
  color = mix(deep,color,fresnel);
  color = mix(color,deep,.68*smoothstep(.24,.46,s));
  if (s < .5) color += radiance(vec2(mirror.x,mirror.y+.01))*.50*exp(-s*3.);
  float mask = 0., weight = 0.;
  for (int i = 0; i < 9; i++) {
    float k = (float(i)-4.)/4.;
    float w = exp(-k*k*2.);
    vec2 at = vec2(q.x+bend.x, s+bend.y+k*(.004+s*.11));
    at.y += (1.-rise)*size.y/horizonLine*.34;
    vec2 pixel = vec2(at.x*horizonLine+size.x*.5, horizonLine-at.y*horizonLine);
    mask += w*texture(title, pixel/size, .6+s*3.).r*step(0.,at.y);
    weight += w;
  }
  mask /= weight;
  vec3 face = mix(nameMirrored_,nameMirrored_*tintAt(q.x),.45);
  color = mix(color, face, mask*.70*exp(-s*3.2));

  if (folded > 0.) {
    vec2 at = vec2(screen.x,size.y-screen.y)/size+vec2(bend.x*horizonLine/size.x,-bend.y*horizonLine/size.y);
    vec4 under = texture(mirrored,at*mirroredFrame.xy+mirroredFrame.zw);
    float fade = .72*exp(-s*2.6);
    color = color*(1.-under.a*fade)+under.rgb*vec3(.74,.78,.92)*fade;
  }

  float column = (q.x-sun.x+slope.x*.09)/(sun.z*.9+.20*s);
  float glint = smoothstep(.05,.70,slope.y);
  color += sunlit_*light*day*exp(-column*column)*(.12+.70*glint)*exp(-s*1.35)*(1.-.7*mask);
  float spill = (q.x-sun.x)/(.25+.6*s);
  color += sunlit_*light*day*exp(-spill*spill)*.10*exp(-s*2.4);
  color += mix(horizonAt(q.x),sunlit_,.25)*crest*.12;
  color += mix(horizonAt(q.x),sunlit_,.35)*exp(-s*70.)*.10;
  return color;
}

vec3 stood(vec3 color) {
  vec4 paper = texture(figure,gl_FragCoord.xy/size*figureFrame.xy+figureFrame.zw);
  return color*(1.-paper.a)+paper.rgb;
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, size.y-gl_FragCoord.y);
  vec2 q = vec2((pixel.x-size.x*.5)/horizonLine, (line-pixel.y)/horizonLine);
  vec3 color = q.y >= 0. ? sky(q, 0.) : water(q,pixel);
  if (q.y >= 0. && q.y < .8) {
    vec3 shine = radiance(q)*light*smoothstep(.8,.66,q.y);
    // The sunset is already bright, so the name glows less there and keeps its outline.
    color += shine*(1.-.95*smoothstep(.15,.85,dot(color,vec3(.3,.55,.15))));
    if (folded > 0.) color = stood(color);
    // Mist lies on the lake in front of the hills and gathers at the feet of the letters.
    float bank = noise(vec2(q.x*2.6-time*.05,q.y*9.))*.6+noise(vec2(q.x*7.+time*.04,q.y*26.))*.4;
    float mist = smoothstep(.13,0.,q.y+.09*(.5-bank))*(.30+.45*bank);
    color = mix(color,horizonAt(q.x)*1.12+shine*.5,mist*.45*light);
  }
  if (folded > 0. && (q.y < 0. || q.y >= .8)) color = stood(color);
  vec2 uv = pixel/size-.5;
  color *= 1.-.26*dot(uv,uv);
  color += (hash(gl_FragCoord.xy)-.5)*.012;
  shown = vec4(color,1.);
}
