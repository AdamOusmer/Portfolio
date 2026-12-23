uniform sampler2D surface;
/** How the stirred water leans. `spot` runs from the horizon, 0, to the foot of the screen, 1. */
vec2 leanAt(vec2 spot) {
  vec2 across = vec2(1.5/384.,0.), down = vec2(0.,1.5/160.);
  vec2 lean = vec2(textureLod(surface,spot+across,0.).r-textureLod(surface,spot-across,0.).r,
                   textureLod(surface,spot+down,0.).r-textureLod(surface,spot-down,0.).r);
  return lean*16./(1.+length(lean)*12.);
}
/** The light on the crests. It stays faintly visible where the water darkens. */
vec3 crestAt(vec2 lean, float lit) {
  return mix(crestTone_,sunlit_,.45)*(lean.y+lean.x*.35)*.27*mix(.45,1.,lit);
}
