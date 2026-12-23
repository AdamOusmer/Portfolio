precision highp float;
#pragma palette

in vec2 at;
uniform sampler2D edges;
uniform sampler2D flow;
uniform vec4 gleams[SPOTS];
uniform float tall;
uniform float shore;
out vec4 color;

const float folded = 1.25;

void main() {
  float mirrored = 1.-step(shore,at.y);
  vec2 p = vec2(at.x, mix(at.y,shore+(shore-at.y)*folded,mirrored));
  float power = 0.;
  for (int i = 0; i < SPOTS; i++) {
    vec2 away = (p-gleams[i].xy)*vec2(1.,tall)/gleams[i].z;
    power += gleams[i].w*exp(-dot(away,away));
  }
  if (power < .002) discard;
  vec3 brush = textureLod(flow,p,0.).rgb;
  vec3 seam = textureLod(edges,p,1.).rgb;
  vec3 soft = textureLod(edges,p,2.6).rgb;
  float inside = smoothstep(.06,.24,max(length(brush.rg*2.-1.),max(seam.g,seam.b)));
  power = min(1.,power)*inside*(1.-smoothstep(.35,.6,brush.b))*mix(1.,.3,mirrored);
  float rim = min(1.,smoothstep(.10,.60,seam.r)+smoothstep(.12,.55,soft.r)*.6)*(1.-mirrored);
  float fold = min(1.,max(seam.b*1.15+seam.g*.55,soft.b*1.5+soft.g*.6));
  float amount = max(rim*.96,fold*.78)*power;
  color = vec4(mix(mix(vec3(1.),haloFar_,.5),vec3(1.),rim),amount);
}
