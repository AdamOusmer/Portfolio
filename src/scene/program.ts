import { glsl } from '../palettes';
import { rested } from './gliding';

function assemble(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()!;
  const shaders = ([[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const).map(([type, source]) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source.replace('#pragma palette', glsl));
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.bindAttribLocation(program, 0, 'position');
  gl.linkProgram(program);

  function finish() {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const reasons = [...shaders.map(shader => gl.getShaderInfoLog(shader)), gl.getProgramInfoLog(program)];
      throw new Error(reasons.filter(Boolean).join('\n') || 'Shader failed to compile');
    }
    const locations = new Map<string, WebGLUniformLocation | null>();
    const uniform = (name: string) => {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
      return locations.get(name)!;
    };
    return { program, uniform };
  }
  return { program, finish };
}

export function link(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  return assemble(gl, vertex, fragment).finish();
}

/** Starts linking now, and waits for the result only when the program is first used. */
export function linkEarly(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const { finish } = assemble(gl, vertex, fragment);
  let linked: ReturnType<typeof finish> | undefined;
  return () => linked ??= finish();
}

/** Links without blocking the page, for scenes that start while the visitor is scrolling. */
export async function linkAside(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const { program, finish } = assemble(gl, vertex, fragment);
  const pending = () => !gl.isContextLost() && !gl.getProgramParameter(program, parallel!.COMPLETION_STATUS_KHR);
  while (parallel && pending()) await new Promise(resolve => setTimeout(resolve, 16));
  await rested();
  return finish();
}
