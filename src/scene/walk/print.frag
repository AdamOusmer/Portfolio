in vec2 at;
out vec4 color;
uniform sampler2D picture;
uniform float share;
void main() { color = texture(picture,at*share); }
