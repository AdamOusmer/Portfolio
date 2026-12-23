layout(location=0) in vec3 position;
layout(location=1) in vec2 grain;
uniform vec4 box;
uniform float unit;
out float strength;
out vec3 where;

void main() {
  vec4 p = project(position);
  strength = grain.x;
  where = p.xyz/p.w*.5+.5;
  gl_Position = vec4(box.xy+where.xy*box.zw,0.,1.);
  gl_PointSize = max(2.,unit*grain.y/p.w);
}
