layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
uniform float mirror;
out vec3 place;
out vec3 facing;
void main() {
  place = position;
  facing = normal;
  gl_Position = project(position*vec3(1.,mirror,1.));
}
