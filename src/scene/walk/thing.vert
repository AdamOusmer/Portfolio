layout(location=0) in vec3 position;
layout(location=1) in vec4 fold;
uniform vec4 stand;
uniform vec2 pose;
out vec3 surface;
out vec3 facing;
flat out float tint;
void main() {
  float s = sin(pose.x), c = cos(pose.x);
  mat3 turn = mat3(c,0.,-s,0.,1.,0.,s,0.,c);
  float across = sin(pose.x-yaw), ahead = cos(pose.x-yaw);
  surface = turn*position;
  facing = mat3(ahead,0.,-across,0.,1.,0.,across,0.,ahead)*fold.xyz;
  tint = fold.w;
  gl_Position = project(stand.xyz+vec3(0.,pose.y,0.)+surface*stand.w);
}
