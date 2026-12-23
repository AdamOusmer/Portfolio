/** The middle of the picture, under the middle of the open flower. */
const vec3 foot = vec3(-92.,0.,85.);

vec4 project(vec3 p) {
  return vec4(p.xy*vec2(1./500.,-1./474.),-p.z/600.,1.-p.z/1450.);
}
