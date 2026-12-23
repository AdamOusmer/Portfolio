in vec2 at;
out vec4 color;
uniform float shore;
uniform sampler2D halo;
void main() {
  if (gl_FragCoord.y < shore) discard;
  color = vec4(texture(halo,at).rgb,0.);
}
