in vec3 part;
in vec2 lap;
uniform sampler2D depths;
uniform vec2 size;
out vec4 color;

/** Only the light that leaves the lips, to be blurred into a halo. */
void main() {
  if (part.z > 2.5 || textureLod(depths,gl_FragCoord.xy/size,0.).r < gl_FragCoord.z-.012) discard;
  float run = runner(lap,part.z), open = smoothstep(40.,190.,part.x);
  float light = open*(exp(-part.y/10.)*(.55+1.5*run)+exp(-part.y/40.)*.16);
  color = vec4(mix(horizonNear_,sunHigh_,.45+.4*run)*light,1.);
}
