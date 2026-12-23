in vec3 place;
in vec3 facing;
out vec4 color;
void main() {
  if (place.y < 0.) discard;
  color = vec4(soaked(paintSlope(normalize(facing),place,-1.,.5),place.y,.05),1.);
}
