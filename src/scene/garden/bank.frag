in vec2 at;
out vec4 color;
uniform float time;
uniform sampler2D clouds;
uniform sampler2D matte;
/** 0 for the clouds behind the stems, 1 for those in front of them. */
uniform float front;
/** How far the turning ring pushes the clouds along. */
uniform float stir;
/** Where the stems come out of the clouds. */
uniform vec4 stems;
const float waterline = .3111;
/** How much light each flower gives. */
const vec3 lamps = vec3(1.,.55,.45);

vec3 near(float width) { vec3 d = (stems.xyz-at.x)/width; return exp(-d*d); }

void main() {
  if (at.y < waterline) discard;
  float up = at.y-waterline, phase = front*2.6;
  vec2 p = at+breeze(at+front*vec2(.37,.21),waterline,time,0.);
  p.y -= up*.022*sin(time*.24+phase)+.007*(noise(vec2(at.x*15.+phase*3.,time*.11))-.5)*smoothstep(.02,.10,up);
  p.x += .0035*sin(time*.13+phase)+stir*(front*2.-1.)*(.4+3.*up);
  if (front > .5) {
    p = vec2(.5-(p.x-.5)*1.06,p.y+.062);
    vec3 hug = near(.030)*vec3(.018,.015,.013);
    p.y -= max(hug.x,max(hug.y,hug.z))*smoothstep(.0,.05,up);
  } else p.y -= near(.07).y*.031*smoothstep(.0,.08,up);
  p.y = max(p.y,waterline+.001);
  float there = smoothstep(.25,.75,textureLod(matte,p,0.).r);
  vec3 tone = textureLod(clouds,p,0.).rgb;
  float open = smoothstep(.1,.95,1.-textureLod(matte,p+vec2(.002,.010),3.4).r)*(.55+.45*smoothstep(.75,1.,tone.r))*.9;
  float warm = min(1.,dot(near(.075),lamps))*smoothstep(.02,.16,up);
  tone = mix(tone,mix(horizonNear_,sunHigh_,.78),clamp(open*.75*smoothstep(.02,.06,up)+warm*.34,0.,.9));
  if (front < .5) {
    tone = mix(tone,strokeShade_,.30*dot(near(.013),vec3(1.,.8,.7)));
    tone = mix(tone,horizonNear_,.16);
  }
  tone = mix(tone,mix(strokeShade_,horizonNear_,.35),.62*smoothstep(.075,.0,up));
  if (up < .06) there *= smoothstep(.0,.012+.042*(noise(vec2(at.x*26.-time*.05,3.))*.6+noise(vec2(at.x*70.+time*.04,9.))*.4),up);
  color = vec4(tone*there,there);
}
