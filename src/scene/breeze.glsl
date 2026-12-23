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

/** How far the clouds sway. With a subject, only those at the sides do. */
vec2 breeze(vec2 at, float shore, float time, float subject) {
  float open = mix(1.,smoothstep(.25,.36,abs(at.x-.5)),subject)*smoothstep(shore,shore+.14,at.y);
  float gust = noise(vec2(at.x*4.-time*.09,at.y*5.))-.5;
  float curl = noise(vec2(at.x*9.-time*.13,at.y*10.+7.))-.5;
  return vec2(gust*.011+curl*.003,gust*.004+curl*.005)*open;
}
