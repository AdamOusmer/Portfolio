in vec2 at;
out vec4 color;
uniform vec4 pose;
uniform float shore;
uniform float corner;
uniform float far;
uniform float lively;
uniform float glint;
uniform vec2 lamp;
uniform sampler2D picture;
uniform sampler2D stage;

void main() {
  vec2 q = abs(at-.5)*pose.zw, past = max(q-pose.zw*.5+corner,0.);
  float beyond = pow(pow(past.x,3.)+pow(past.y,3.),1./3.)-corner;
  float edge = max(beyond,max(q.x-pose.z*.5,q.y-pose.w*.5));
  float cover = smoothstep(.5,-.9,edge)*step(shore,gl_FragCoord.y);
  if (cover <= 0.) discard;
  vec2 uv = vec2(at.x,at.y);
  vec3 tone = texture(picture,uv).rgb;
  if (lively > 0.) tone = mix(tone,texture(stage,uv).rgb,lively);
  tone = mix(tone,horizonFar_*.55+haloFar_*.45,far*.42);
  tone += glint*.10*exp(-pow((at.x*.8+at.y*.5-.62)*3.2,2.));
  tone = mix(tone,vec3(1.),.30*smoothstep(-2.2,-.6,edge)*(1.-far));
  float facing = smoothstep(-.1,1.1,dot(normalize((at-.5)*pose.zw+1e-3),lamp)), reach = pose.z*.022;
  tone += mix(horizonNear_,sunHigh_,exp(edge/(reach*.3)))*(exp(edge/reach)*.26+exp(edge/(reach*.16))*.5)*facing*(1.-tone*.75)*(1.-.45*far);
  color = vec4(min(tone,1.)*cover,cover);
}
