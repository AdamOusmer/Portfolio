uniform float time;
uniform float yaws[3];
uniform float ajar;
uniform vec4 places[3];
uniform vec4 axes[3];
uniform vec4 leads[3];
uniform vec2 stands[3];

mat2 rotate(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }

vec3 turned(vec3 v, int id) { v.xz = rotate(yaws[id])*v.xz; return v; }

/** Opens the cup a little as it breathes, and sends slow waves around its lip. */
void unfurl(inout vec3 p, inout vec3 n, vec3 surface, int id) {
  vec3 axis = axes[id].xyz;
  float supple = axes[id].w, clock = time-leads[id].w;
  float height = dot(p,axis);
  vec3 outward = p-height*axis;
  float radius = max(length(outward),1.);
  outward /= radius;
  float loose = supple*mix(.4,1.,smoothstep(-.7,.5,dot(outward,leads[id].xyz)));
  float swell = .5+.5*sin(clock*.42);
  float open = ((.10*swell+.02*sin(.7*clock-.7*surface.z))*loose-.42*(1.-ajar))*smoothstep(40.,240.,surface.x);
  mat2 turn = rotate(-open);
  vec2 q = turn*vec2(radius,height);
  vec3 around = cross(axis,outward);
  vec3 tilt = vec3(dot(n,outward),dot(n,axis),dot(n,around));
  tilt.xy = turn*tilt.xy;
  float azimuth = atan(outward.z,outward.x);
  float free = loose*smoothstep(110.,270.,surface.x);
  float slow = 2.*azimuth-.8*clock+1.4*surface.z;
  tilt.z -= free*14.*cos(slow)/max(radius,60.);
  n = normalize(tilt.x*outward+tilt.y*axis+tilt.z*around);
  p = q.x*outward+q.y*axis+n*free*7.*sin(slow);
}

/** Each flower turns on its own stand. */
vec3 placed(vec3 p, int id) {
  vec3 stand = vec3(stands[id],0.).xzy;
  return turned(places[id].xyz+places[id].w*p-stand,id)+stand-foot;
}

/** Where a point lies around its cup, counted from the long tip. */
vec2 around(vec3 p, int id) { return vec2(dot(p,leads[id].xyz),dot(p,cross(axes[id].xyz,leads[id].xyz))); }

/** A light that runs around each lip, one petal after another, with a long tail. */
float runner(vec2 around, float part) {
  float behind = fract(time/8.5+.37*part-atan(around.y,around.x)/6.2832);
  return exp(-5.*behind)+smoothstep(.9,1.,behind);
}
