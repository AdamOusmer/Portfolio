in vec2 at;
out vec4 color;
uniform float shore;
/** Height over the water, in pixels, at which the stems are lost in the cloud. */
uniform float ground;
uniform sampler2D picture;
void main() {
  if (gl_FragCoord.y < shore) discard;
  vec2 soft = .5/vec2(textureSize(picture,0));
  color = vec4(0.);
  for (int i = 0; i < 4; i++) color += texture(picture,at+soft*(vec2(float(i&1),float(i>>1))*2.-1.))/4.;
  color *= smoothstep(ground,ground*2.,gl_FragCoord.y-shore);
}
