import type { Shot } from './motion';

const VERTEX = `
attribute vec2 corner;
varying vec2 uv;
void main() {
    uv = vec2(corner.x, -corner.y) * 0.5 + 0.5;
    gl_Position = vec4(corner, 0.0, 1.0);
}`;

// Near pixels move more than far ones. The source pixel is searched in a few steps, as the depth that counts
// is the depth where the pixel comes from.
const FRAGMENT = `
precision mediump float;
uniform sampler2D photo;
uniform sampler2D depth;
uniform vec2 shift;
uniform float zoom;
varying vec2 uv;
void main() {
    vec2 base = (uv - 0.5) / zoom + 0.5;
    vec2 from = base;
    for (int i = 0; i < 4; i++) from = base + shift * (texture2D(depth, from).r - 0.5);
    gl_FragColor = texture2D(photo, from);
}`;

/** Draws the photo on the canvas as seen by a camera that has moved, using its depth. */
export function createRenderer(canvas: HTMLCanvasElement, photo: TexImageSource, depth: TexImageSource) {
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true });
    if (!gl) throw new Error('This browser cannot draw the moving picture (WebGL is off).');

    const program = gl.createProgram();
    for (const [type, source] of [
        [gl.VERTEX_SHADER, VERTEX],
        [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
        const shader = gl.createShader(type);
        if (!shader) throw new Error('The picture could not be drawn.');
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('The picture could not be drawn.');
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'corner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

    const textures = [photo, depth].map((source, unit) => {
        const texture = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        // Neither side need be a power of two
        for (const [name, value] of [
            [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
            [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
            [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
            [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        ]) {
            gl.texParameteri(gl.TEXTURE_2D, name, value);
        }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        return texture;
    });
    gl.uniform1i(gl.getUniformLocation(program, 'photo'), 0);
    gl.uniform1i(gl.getUniformLocation(program, 'depth'), 1);
    const shift = gl.getUniformLocation(program, 'shift');
    const zoom = gl.getUniformLocation(program, 'zoom');

    return {
        draw(shot: Shot) {
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(shift, shot.x, (shot.y * canvas.width) / canvas.height);
            gl.uniform1f(zoom, shot.zoom);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        },
        // The context itself stays with the canvas, which may be drawn on again
        dispose() {
            textures.forEach((texture) => gl.deleteTexture(texture));
            gl.deleteBuffer(buffer);
            gl.deleteProgram(program);
        },
    };
}
