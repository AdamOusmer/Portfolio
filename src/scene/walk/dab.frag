in vec2 at;
in float height;
flat in vec4 tint;
flat in vec4 trait;
uniform sampler2D depths;
uniform vec2 size;
uniform float part;
out vec4 color;
const float near = .6, far = 90.;
float depthOf(float stored) { return 2.*far*near/(far+near-(stored*2.-1.)*(far-near)); }

void main() {
  float under = depthOf(textureLod(depths,gl_FragCoord.xy/size*part,0.).r);
  if (height < .02 || under < trait.w-.45) discard;
  float hair = noise(vec2(at.x*trait.z*.9+trait.x*50.,at.y*5.+trait.y*90.));
  float fine = noise(vec2(at.x*trait.z*1.5+trait.y*50.,at.y*12.+trait.x*70.));
  float ends = smoothstep(0.,.12,at.x+(hair-.5)*.16)*(1.-smoothstep(.62,1.,at.x+(hair-.5)*.5));
  float taper = mix(1.,.5,smoothstep(.45,1.,at.x));
  float sides = 1.-smoothstep(.66,.98,abs(at.y)/taper+(hair-.5)*.4);
  float load = mix(1.,smoothstep(.24,.55,hair*.6+fine*.4),smoothstep(.3,.95,at.x)*.85);
  float over = 1.-smoothstep(.25,1.2,under-trait.w);
  float cover = ends*sides*load*.95*tint.a*over;
  vec3 paint = soaked(tint.rgb,height,.62*trait.x*trait.x*trait.y+.10*(hair-.5));
  color = vec4(paint*(1.+(hair-.5)*.07+(fine-.5)*.05)*cover,cover);
}
