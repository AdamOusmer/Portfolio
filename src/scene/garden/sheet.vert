#version 300 es
in vec2 position;
uniform vec4 box;
out vec2 at;
void main() { at = position; gl_Position = vec4(box.xy+position*box.zw,0.,1.); }
