/** The low sun of the home page, for the other lakes. `off` runs from the spot on the waterline below it, in heights of the painted sky. Needs breeze.glsl. */
const float sunUp = .06, sunWide = .03;

vec3 lightUp(vec3 color, vec3 shine) { return color+shine*(1.-color*.72); }

vec3 sunOver(vec3 color, vec2 off, float light) {
  vec2 p = off-vec2(0.,sunUp);
  float d = length(p)+.0035*(noise(off*46.)-.5);
  color = lightUp(color,sunlit_*light*(.20*exp(-d*14.)+.20*exp(-d*3.6)));
  return mix(color,mix(sunLow_,sunHigh_,smoothstep(-.8,.8,p.y/sunWide)),light*smoothstep(sunWide*1.05,sunWide*.93,d));
}

/** The column of light below it. `wave` is how much the water leans there, about -.5 to .5. */
vec3 sunUnder(vec3 color, vec2 off, float wave, float light) {
  float s = -off.y;
  float column = (off.x+wave*.05)/(sunWide*.9+.20*s), spill = off.x/(.25+.6*s);
  float glint = smoothstep(.05,.34,wave);
  return lightUp(color,sunlit_*light*(exp(-column*column)*(.16+.74*glint)*exp(-s*1.35)+exp(-spill*spill)*.16*exp(-s*2.4)));
}
