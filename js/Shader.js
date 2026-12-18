export const portalShader = {
  uniforms: {
    tPortal: { value: null },
    portalMatrix: { value: null }
  },
  vertexShader: `
    varying vec4 vWorldPosition;

    void main() {
      vWorldPosition = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      gl_Position = vWorldPosition;
    }
  `,
  fragmentShader: `
    uniform sampler2D tPortal;
    uniform mat4 portalMatrix;

    varying vec4 vWorldPosition;

    void main() {
      // Project world position into the portal camera's clip space
      // vec4 clipSpace = portalMatrix * vWorldPosition;
      vec4 clipSpace = vWorldPosition;

      // Prevent division by zero
      if (clipSpace.w == 0.0) discard;

      // Perspective divide to get NDC
      vec3 ndc = clipSpace.xyz / clipSpace.w;

      // Convert NDC [-1,1] to UV [0,1]
      vec2 uv = ndc.xy * 0.5 + 0.5;

      // Cull fragments outside the portal view
      // if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;

      // Sample the rendered portal texture
      gl_FragColor = texture2D(tPortal, uv);
      // gl_FragColor = vec4(uv, 0.0, 1.0);
    }
  `
};