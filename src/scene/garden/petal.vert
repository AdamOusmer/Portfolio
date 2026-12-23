layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=3) in vec3 surface;
layout(location=4) in float plant;
out vec3 facing;
out vec3 part;
out vec2 lap;

void main() {
  int id = int(plant+.5);
  vec3 p = position, n = normal;
  if (surface.z < 2.5) unfurl(p,n,surface,id);
  facing = turned(n,id);
  part = surface;
  lap = around(position,id);
  gl_Position = project(placed(p,id));
}
