#version 300 es
in vec2 position;
uniform vec2 size;
uniform vec4 pose;
uniform float yaw;
out vec2 at;

/** `pose` is the middle of the bottom edge, then width and height, in pixels. */
void main() {
  at = position;
  float x = (position.x-.5)*pose.z;
  float near = 1.+x*sin(yaw)/(pose.z*2.6);
  vec2 q = pose.xy+vec2(x*cos(yaw)*near,(.5+(position.y-.5)*near)*pose.w);
  gl_Position = vec4((q/size*2.-1.)/near,0.,1./near);
}
