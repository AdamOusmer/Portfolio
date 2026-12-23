in vec2 at;
out vec4 color;
uniform sampler2D glow;

vec3 soft(float level) {
  vec2 texel = .5*exp2(level)/vec2(textureSize(glow,0));
  vec3 sum = vec3(0.);
  for (int i = 0; i < 4; i++) sum += textureLod(glow,at+texel*(vec2(float(i&1),float(i>>1))*2.-1.),level).rgb/4.;
  return sum;
}

/** Spreads the light on the lips into a halo that fades before the picture ends. */
void main() {
  vec2 rim = min(at,1.-at);
  color = vec4((soft(1.)*.15+soft(2.6)*.21+soft(4.)*.31)*smoothstep(0.,.10,min(rim.x,rim.y)),0.);
}
