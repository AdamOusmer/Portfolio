in vec2 at;
flat in vec4 tint;
flat in vec4 trait;
uniform sampler2D depths;
uniform vec2 size;
out vec4 color;

/** How much of the flower the stroke lies on is under this pixel: strokes stop where their petal ends. */
float held() {
  vec2 p = gl_FragCoord.xy+sin(gl_FragCoord.yx*.071+2.3*sin(gl_FragCoord.xy*.043))*1.7;
  float sum = 0.;
  for (int i = 0; i < 4; i++) sum += smoothstep(.040,.030,textureLod(depths,(p+vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*.75)/size,0.).r-trait.w);
  return sum/4.;
}

void main() {
  float clear = smoothstep(-.024,-.012,textureLod(depths,gl_FragCoord.xy/size,0.).r-trait.w);
  if (clear <= 0.) discard;
  float hair = noise(vec2(at.x*trait.z*.9+trait.x*50.,at.y*5.+trait.y*90.));
  float fine = noise(vec2(at.x*trait.z*1.5+trait.y*50.,at.y*12.+trait.x*70.));
  float ends = smoothstep(0.,.12,at.x+(hair-.5)*.16)*(1.-smoothstep(.62,1.,at.x+(hair-.5)*.5));
  float taper = mix(1.,.5,smoothstep(.45,1.,at.x));
  float sides = 1.-smoothstep(.66,.98,abs(at.y)/taper+(hair-.5)*.4);
  float load = mix(1.,smoothstep(.24,.55,hair*.6+fine*.4),smoothstep(.3,.95,at.x)*.85);
  float cover = ends*sides*load*.95*tint.a*clear*held();
  color = vec4(tint.rgb*(1.+(hair-.5)*.07+(fine-.5)*.05)*cover,cover);
}
