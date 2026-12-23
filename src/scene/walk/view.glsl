uniform vec3 eye;
uniform float yaw;
/** Focal length across and up, then the middle of the lens, in clip space. */
uniform vec4 lens;
const float near = .6, far = 90.;

vec4 project(vec3 p) {
  vec3 v = p-eye;
  float s = sin(yaw), c = cos(yaw);
  v = vec3(c*v.x-s*v.z,v.y,s*v.x+c*v.z);
  float depth = -v.z;
  return vec4(v.xy*lens.xy+lens.zw*depth,(depth*(far+near)-2.*far*near)/(far-near),depth);
}
