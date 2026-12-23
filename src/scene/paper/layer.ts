/** A part of the scene, in pixels of the scene drawn at `width` by `height`. */
export interface Room { width: number; height: number; left: number; bottom: number; right: number; top: number }

const spare = 128;
const roomy = (needed: number, most: number) => Math.min(most, Math.ceil(needed / spare) * spare);

/** A transparent, smoothed picture of the paper that the water shader lays over the scene. It only covers the part where paper stands. */
export function createLayer(gl: WebGL2RenderingContext, unit: number) {
  const [smooth, plain] = [gl.createFramebuffer(), gl.createFramebuffer()];
  const [tone, depth] = [gl.createRenderbuffer(), gl.createRenderbuffer()];
  const texture = gl.createTexture();
  let [width, height] = [0, 0];
  let [wholeWidth, wholeHeight] = [0, 0];
  let [left, bottom] = [0, 0];

  function hold(wide: number, tall: number) {
    if (wide === width && tall === height) return;
    [width, height] = [wide, tall];
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, plain);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, smooth);
    gl.bindRenderbuffer(gl.RENDERBUFFER, tone);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.RGBA8, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, tone);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.DEPTH_COMPONENT24, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  return {
    unit,
    /** Turns a place on screen, from 0 to 1, into a place on this layer: a scale, then a shift. */
    get frame() { return [wholeWidth / width, wholeHeight / height, -left / width, -bottom / height]; },
    /** Gives back what it no longer needs once the paper is `still`. */
    fit(room: Room, still: boolean) {
      const fresh = still || room.width !== wholeWidth || room.height !== wholeHeight;
      [wholeWidth, wholeHeight] = [room.width, room.height];
      const [wide, tall] = [roomy(room.right - room.left, wholeWidth), roomy(room.top - room.bottom, wholeHeight)];
      if (fresh) hold(wide, tall);
      else hold(Math.max(width, wide), Math.max(height, tall));
      left = Math.min(room.left, wholeWidth - width);
      bottom = Math.min(room.bottom, wholeHeight - height);
    },
    fill(draw: () => void) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, smooth);
      gl.viewport(-left, -bottom, wholeWidth, wholeHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      draw();
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, plain);
      gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
  };
}
