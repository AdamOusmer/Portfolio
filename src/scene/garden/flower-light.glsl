vec3 ramp(float t) {
  vec3 c = mix(petalFold_,strokeShade_,smoothstep(0.,.25,t));
  c = mix(c,petalTurn_,smoothstep(.22,.46,t));
  c = mix(c,strokeCloud_,smoothstep(.44,.62,t));
  c = mix(c,petalLit_,smoothstep(.60,.78,t));
  return mix(c,strokeLight_,smoothstep(.80,.97,t));
}

/** Pearl petals in the clouds' own whites and blues, blushing towards the throat and the inner cups. */
vec3 paintFlower(vec3 n, vec3 surface, float inside, float chance) {
  vec3 light = normalize(vec3(.52,-.62,.58));
  float diffuse = dot(n,light);
  if (surface.z > 3.5) return mix(mix(petalDeep_,horizonNear_,smoothstep(-.4,.4,diffuse)),sunHigh_,smoothstep(.2,.95,diffuse+surface.x*.5-.2));
  if (surface.z > 2.5) {
    vec3 c = mix(stemDark_,petalFold_,smoothstep(-.55,.45,diffuse+(chance-.5)*.18));
    c = mix(c,petalTurn_,smoothstep(.45,1.,diffuse+(chance-.5)*.15)*.8);
    return mix(c,petalDeep_,.30*smoothstep(.12,0.,surface.x));
  }
  float open = smoothstep(20.,230.,surface.x), lip = exp(-surface.y/26.);
  float t = .34+.38*diffuse+.18*(open-.5)-.34*inside*(1.-open)-.10*(1.-inside)+.34*lip+(chance-.5)*.14;
  vec3 c = ramp(clamp(t,0.,1.));
  vec3 rose = mix(petalDeep_,mix(petalDeep_,horizonNear_,.75),smoothstep(.05,.40,t));
  rose = mix(rose,horizonNear_,smoothstep(.36,.62,t));
  rose = mix(rose,mix(horizonNear_,sunHigh_,.5),smoothstep(.66,1.02,t));
  float blush = surface.z < .5 ? .86*(1.-smoothstep(80.,290.,surface.x))*(.30+.70*inside) : surface.z < 1.5 ? .92*(1.-.80*lip) : .62*(1.-.7*lip);
  return mix(c,rose,clamp(blush+(chance-.5)*.22,0.,1.));
}

/** The low sun behind the flower: it catches whatever turns away from us, and the light on the lips. */
vec3 edgeLit(vec3 c, vec3 n, vec3 surface, float run) {
  float away = pow(1.-n.z,2.5), petal = step(surface.z,2.5);
  c = mix(c,mix(horizonNear_,sunHigh_,.55),away*mix(.55,.42,petal)*smoothstep(-.5,.5,n.x-n.y*.6));
  float lip = petal*exp(-surface.y/18.)*smoothstep(40.,190.,surface.x);
  return mix(c,mix(sunHigh_,strokeLight_,.6),clamp(lip*(.34+.85*run),0.,1.));
}
