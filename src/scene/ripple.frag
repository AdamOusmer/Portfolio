precision highp float;

uniform sampler2D surface;
uniform vec2 cell;
uniform vec4 stroke;
uniform vec2 span;
uniform float force;
uniform vec3 splash;
varying vec2 at;

void main() {
  vec2 state = texture2D(surface, at).rg;
  float left = texture2D(surface, at-vec2(cell.x,0.)).r;
  float right = texture2D(surface, at+vec2(cell.x,0.)).r;
  float above = texture2D(surface, at-vec2(0.,cell.y)).r;
  float below = texture2D(surface, at+vec2(0.,cell.y)).r;

  float near = .3+.7*at.y;
  vec2 speed = vec2(.30,.24)*near;
  vec2 pull = speed*speed;
  float change = (state.r-state.g)*.986
    + pull.x*(left+right-2.*state.r) + pull.y*(above+below-2.*state.r);

  vec2 p = (at-stroke.xy)*span, line = (stroke.zw-stroke.xy)*span;
  float along = clamp(dot(p,line)/max(dot(line,line),1e-6),0.,1.);
  vec2 away = (p-line*along)/vec2(1.,.45)/(near*.030);
  change -= force*exp(-dot(away,away));
  vec2 fallen = (at-splash.xy)*span/vec2(1.,.45)/(near*.030);
  change -= splash.z*exp(-dot(fallen,fallen));

  float edge = smoothstep(0.,.08,at.y)*smoothstep(1.,.94,at.y)*smoothstep(0.,.03,at.x)*smoothstep(1.,.97,at.x);
  gl_FragColor = vec4((state.r+change)*mix(.9,.9985,edge), state.r, 0., 1.);
}
