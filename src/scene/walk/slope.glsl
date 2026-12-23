uniform float walked;
uniform vec3 light;

vec3 ramp(float t) {
  vec3 c = mix(stemDark_,petalFold_,smoothstep(0.,.26,t));
  c = mix(c,strokeShade_,smoothstep(.22,.42,t));
  c = mix(c,petalTurn_,smoothstep(.38,.56,t));
  c = mix(c,strokeCloud_,smoothstep(.54,.70,t));
  return mix(c,strokeLight_,smoothstep(.70,.92,t));
}

/** The foot of the rock is wet: it darkens towards the lake, `lap` higher or lower along the shore. */
vec3 soaked(vec3 c, float y, float lap) {
  vec3 wet = mix(c*mix(horizonFar_,petalDeep_,.45),stemDark_,.30);
  return mix(c,wet,.90*smoothstep(.14+lap,.02+lap*.5,y));
}

/** Pearl snow above, blue rock below, and rose wherever the low sun reaches. */
vec3 paintSlope(vec3 n, vec3 p, float way, float chance) {
  float sun = dot(n,light), sky = n.y;
  float high = clamp(p.y/10.,0.,1.);
  if (way >= 0.) {
    float t = .5+.4*sun+(chance-.5)*.5;
    vec3 ahead = mix(strokeCloud_,strokeLight_,smoothstep(.3,.8,t));
    vec3 walkedOn = mix(accentPale_,accentLit_,smoothstep(.45,1.1,t));
    return mix(ahead,walkedOn,smoothstep(.006,-.006,way-walked));
  }
  float snow = smoothstep(.10,.44,high+(chance-.5)*.16+(sky-.6)*.5);
  float t = mix(.10,.40,snow)+.56*sun+.08*sky+(chance-.5)*.12;
  vec3 c = ramp(clamp(t,0.,1.));
  float turning = smoothstep(.34,.02,abs(sun-.26));
  c = mix(c,petalDeep_,turning*mix(.50,.24,snow));
  c = mix(c,mix(petalDeep_,petalTurn_,.55),.55*smoothstep(.7,0.,p.y));
  return mix(c,horizonNear_,smoothstep(.40,.95,sun+(chance-.5)*.2)*mix(.52,.24,snow));
}
