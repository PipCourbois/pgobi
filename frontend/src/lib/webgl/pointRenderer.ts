/**
 * WebGL point renderer
 *
 * Draws scatterplot points on a canvas with one GPU call per frame. Each point is a sprite;
 * the fragment shader keeps only the pixels inside its shape (circle, square, triangle or
 * diamond) and, for hollow points, drops the pixels inside a ring-width inset.
 */

import type { PointBuffers } from './pointBuffers'

/** Extra sprite room, in CSS pixels, so the outline of a hollow point is never clipped */
const SPRITE_MARGIN = 2

/** Width of a hollow point's outline, in CSS pixels */
const RING_WIDTH = 1.5

const VERTEX_SHADER = `#version 300 es
in vec2 a_position;
in vec4 a_colour;
in float a_radius;
in float a_shape;
in float a_filled;
uniform vec2 u_size;
uniform float u_scale;
uniform float u_margin;
out vec4 v_colour;
out float v_radius;
out float v_shape;
out float v_filled;
out float v_sprite;
void main() {
  vec2 clip = (a_position / u_size) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  float sprite = (a_radius * 2.0 + u_margin) * u_scale;
  gl_PointSize = sprite;
  v_colour = a_colour;
  v_radius = a_radius * u_scale;
  v_shape = a_shape;
  v_filled = a_filled;
  v_sprite = sprite;
}`

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec4 v_colour;
in float v_radius;
in float v_shape;
in float v_filled;
in float v_sprite;
uniform float u_scale;
out vec4 out_colour;

bool insideShape(vec2 q, float r, float shape) {
  if (shape < 0.5) return length(q) <= r;
  if (shape < 1.5) return abs(q.x) <= r && abs(q.y) <= r;
  if (shape < 2.5) return q.y >= -r && q.y <= 0.8 * r && abs(q.x) <= (q.y + r) * 0.5;
  return abs(q.x) + abs(q.y) <= r * 1.4142;
}

void main() {
  vec2 q = (gl_PointCoord - 0.5) * v_sprite;
  if (!insideShape(q, v_radius, v_shape)) discard;
  if (v_filled < 0.5 && insideShape(q, v_radius - ${RING_WIDTH.toFixed(1)} * u_scale, v_shape)) discard;
  out_colour = v_colour;
}`

/** Drawing surface for scatterplot points */
export interface PointRenderer {
  /** Draw the points into the canvas at the given CSS size and device pixel ratio */
  draw(buffers: PointBuffers, size: { width: number; height: number }, devicePixelRatio: number): void
  /** Release the WebGL context */
  dispose(): void
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Could not create a WebGL shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? 'unknown error'
    gl.deleteShader(shader)
    throw new Error(`WebGL shader failed to compile: ${log}`)
  }
  return shader
}

function linkProgram(gl: WebGL2RenderingContext): WebGLProgram {
  const program = gl.createProgram()
  if (!program) throw new Error('Could not create a WebGL program')
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) ?? 'unknown error'
    gl.deleteProgram(program)
    throw new Error(`WebGL program failed to link: ${log}`)
  }
  return program
}

/** Upload one attribute array and bind it to a shader input */
function bindAttribute(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  name: string,
  data: Float32Array,
  size: number
): WebGLBuffer {
  const location = gl.getAttribLocation(program, name)
  const buffer = gl.createBuffer()
  if (!buffer) throw new Error(`Could not create a buffer for ${name}`)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW)
  gl.enableVertexAttribArray(location)
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0)
  return buffer
}

/**
 * Create a point renderer on a canvas.
 * Returns null when the browser has no WebGL 2, so the caller can fall back to SVG.
 */
export function createPointRenderer(canvas: HTMLCanvasElement): PointRenderer | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false })
  if (!gl) return null

  const program = linkProgram(gl)
  const vao = gl.createVertexArray()
  if (!vao) throw new Error('Could not create a WebGL vertex array')
  gl.bindVertexArray(vao)
  gl.useProgram(program)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

  const uniforms = {
    size: gl.getUniformLocation(program, 'u_size'),
    scale: gl.getUniformLocation(program, 'u_scale'),
    margin: gl.getUniformLocation(program, 'u_margin'),
  }
  const buffers: WebGLBuffer[] = []

  return {
    draw(points, size, devicePixelRatio) {
      canvas.width = Math.round(size.width * devicePixelRatio)
      canvas.height = Math.round(size.height * devicePixelRatio)
      canvas.style.width = `${size.width}px`
      canvas.style.height = `${size.height}px`
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)

      gl.useProgram(program)
      gl.bindVertexArray(vao)
      gl.uniform2f(uniforms.size, size.width, size.height)
      gl.uniform1f(uniforms.scale, devicePixelRatio)
      gl.uniform1f(uniforms.margin, SPRITE_MARGIN)

      buffers.forEach((buffer) => gl.deleteBuffer(buffer))
      buffers.length = 0
      buffers.push(
        bindAttribute(gl, program, 'a_position', points.positions, 2),
        bindAttribute(gl, program, 'a_colour', points.colours, 4),
        bindAttribute(gl, program, 'a_radius', points.radii, 1),
        bindAttribute(gl, program, 'a_shape', points.shapes, 1),
        bindAttribute(gl, program, 'a_filled', points.filled, 1)
      )

      gl.drawArrays(gl.POINTS, 0, points.count)
    },
    dispose() {
      buffers.forEach((buffer) => gl.deleteBuffer(buffer))
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
