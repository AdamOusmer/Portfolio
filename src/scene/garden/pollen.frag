in float strength;
in vec3 where;
out vec4 color;
uniform float shore;
uniform sampler2D depths;

void main() {
  if (gl_FragCoord.y < shore || textureLod(depths,where.xy,0.).r < where.z-.012) discard;
  float there = smoothstep(1.,.2,length(gl_PointCoord*2.-1.))*strength*.5;
  color = vec4(sunHigh_*there,there);
}
