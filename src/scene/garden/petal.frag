in vec3 facing;
in vec3 part;
out vec4 color;

void main() {
  vec3 n = normalize(facing);
  float inside = part.z < 2.5 ? step(n.z,0.) : 0.;
  if (part.z < 2.5 && part.y < 2.5) discard;
  if (n.z < 0.) n = -n;
  color = vec4(paintFlower(n,part,inside,.5),1.);
}
