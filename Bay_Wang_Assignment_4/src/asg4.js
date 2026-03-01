console.log('asg4.js loaded');

// ===== Vertex Shader =====
const VSHADER_SOURCE = `
  attribute vec4 a_Position;
  attribute vec2 a_TexCoord;
  attribute vec3 a_Normal;

  uniform mat4 u_ModelMatrix;
  uniform mat4 u_ViewMatrix;
  uniform mat4 u_ProjectionMatrix;
  uniform mat4 u_NormalMatrix;

  varying vec2 v_TexCoord;
  varying vec3 v_Normal;
  varying vec3 v_WorldPos;

  void main() {
    vec4 worldPos = u_ModelMatrix * a_Position;
    gl_Position = u_ProjectionMatrix * u_ViewMatrix * worldPos;

    v_WorldPos = worldPos.xyz;
    v_Normal = normalize((u_NormalMatrix * vec4(a_Normal, 0.0)).xyz);
    v_TexCoord = a_TexCoord;
  }
`;
// ===== Fragment Shader =====
const FSHADER_SOURCE = `
  precision mediump float;

  uniform vec4 u_Color;
  uniform sampler2D u_Sampler;
  uniform float u_texColorWeight;

  uniform vec3 u_LightPos;
  uniform vec3 u_CameraPos;
  uniform vec3 u_LightColor;
  uniform bool u_LightOn;
  uniform bool u_ShowNormal;

  varying vec2 v_TexCoord;
  varying vec3 v_Normal;
  varying vec3 v_WorldPos;

  void main() {

    if(u_ShowNormal){
      gl_FragColor = vec4(v_Normal * 0.5 + 0.5, 1.0);
      return;
    }

    vec4 texColor = texture2D(u_Sampler, v_TexCoord);
    vec4 baseColor = mix(u_Color, texColor, u_texColorWeight);

    if(!u_LightOn){
      gl_FragColor = baseColor;
      return;
    }

    vec3 normal = normalize(v_Normal);
    vec3 lightDir = normalize(u_LightPos - v_WorldPos);

    float diff = max(dot(normal, lightDir), 0.0);

    vec3 viewDir = normalize(u_CameraPos - v_WorldPos);
    vec3 reflectDir = reflect(-lightDir, normal);
    float spec = pow(max(dot(viewDir, reflectDir), 0.0), 32.0);

    vec3 ambient = 0.2 * baseColor.rgb;
    vec3 diffuse = diff * baseColor.rgb * u_LightColor;
    vec3 specular = 0.5 * spec * u_LightColor;

    gl_FragColor = vec4(ambient + diffuse + specular, baseColor.a);
  }
`;

// ===== Cube Vertices with Texture Coordinates =====
const CUBE_VERTS = new Float32Array([
  // Front face (position + texCoord + normal)
  -0.5, -0.5,  0.5,   0.0, 0.0,0,0,1,
   0.5, -0.5,  0.5,   1.0, 0.0,0,0,1,
   0.5,  0.5,  0.5,   1.0, 1.0,0,0,1,
  -0.5, -0.5,  0.5,   0.0, 0.0,0,0,1,
   0.5,  0.5,  0.5,   1.0, 1.0,0,0,1,
  -0.5,  0.5,  0.5,   0.0, 1.0,0,0,1,
  
  // Back face
  -0.5, -0.5, -0.5,   1.0, 0.0,0 ,0,-1,
  -0.5,  0.5, -0.5,   1.0, 1.0,0 ,0,-1,
   0.5,  0.5, -0.5,   0.0, 1.0,0 ,0,-1,
  -0.5, -0.5, -0.5,   1.0, 0.0,0 ,0,-1,
   0.5,  0.5, -0.5,   0.0, 1.0,0 ,0,-1,
   0.5, -0.5, -0.5,   0.0, 0.0,0 ,0,-1,
  
  // Top face
  -0.5,  0.5, -0.5,   0.0, 1.0,0,1,0,
  -0.5,  0.5,  0.5,   0.0, 0.0,0,1,0,
   0.5,  0.5,  0.5,   1.0, 0.0,0,1,0,
  -0.5,  0.5, -0.5,   0.0, 1.0,0,1,0,
   0.5,  0.5,  0.5,   1.0, 0.0,0,1,0,
   0.5,  0.5, -0.5,   1.0, 1.0,0,1,0,
  // Bottom face
  -0.5, -0.5, -0.5,   0.0, 0.0,0,-1,0,
   0.5, -0.5, -0.5,   1.0, 0.0,0,-1,0,
   0.5, -0.5,  0.5,   1.0, 1.0,0,-1,0,
  -0.5, -0.5, -0.5,   0.0, 0.0,0,-1,0,
   0.5, -0.5,  0.5,   1.0, 1.0,0,-1,0,
  -0.5, -0.5,  0.5,   0.0, 1.0,0,-1,0,
  
  // Right face
   0.5, -0.5, -0.5,   1.0, 0.0,1,0,0,
   0.5,  0.5, -0.5,   1.0, 1.0,1,0,0,
   0.5,  0.5,  0.5,   0.0, 1.0,1,0,0,
   0.5, -0.5, -0.5,   1.0, 0.0,1,0,0,
   0.5,  0.5,  0.5,   0.0, 1.0,1,0,0,
   0.5, -0.5,  0.5,   0.0, 0.0,1,0,0,
  // Left face
  -0.5, -0.5, -0.5,   0.0, 0.0,-1,0,0,
  -0.5, -0.5,  0.5,   1.0, 0.0,-1,0,0,
  -0.5,  0.5,  0.5,   1.0, 1.0,-1,0,0,
  -0.5, -0.5, -0.5,   0.0, 0.0,-1,0,0,
  -0.5,  0.5,  0.5,   1.0, 1.0,-1,0,0,
  -0.5,  0.5, -0.5,   0.0, 1.0,-1,0,0
]);

// ===== Global Variables =====
let gl, canvas;
let a_Position, a_TexCoord, a_Normal;
let u_ModelMatrix, u_ViewMatrix, u_ProjectionMatrix;
let u_Color, u_Sampler, u_texColorWeight;
let u_NormalMatrix;
let u_LightPos;
let u_CameraPos;
let u_LightColor;
let u_LightOn;
let u_ShowNormal;
// ===== Lighting Globals =====
let g_lightPos = [16, 5, 16];
let g_lightOn = true;
let g_showNormal = false;

function toggleLight(){
  g_lightOn = !g_lightOn;
}

function toggleNormal(){
  g_showNormal = !g_showNormal;
}

function updateLightX(val){
  g_lightPos[0] = parseFloat(val);
}

function updateLightY(val){
  g_lightPos[1] = parseFloat(val);
}

function updateLightZ(val){
  g_lightPos[2] = parseFloat(val);
}
let cubeBuffer;
let camera;
let textures = [];
let worldMap = [];
const WORLD_SIZE = 32;
let gameWon =false;
// Keyboard state
let keys = {};

// FPS counter
let g_lastFpsTime = 0;
let g_frameCount = 0;

// ===== GAME MECHANICS =====
let collectedBlocks = 0;
const TOTAL_GOLDEN_BLOCKS = 5;
let goldenBlocks = []; // Positions of golden blocks


// ===== Camera Class =====
class Camera {
  constructor(canvasElement) {
    this.fov = 60;
    this.eye = new Vector3([16, 2, 16]);
    this.at = new Vector3([16, 2, 15]);
    this.up = new Vector3([0, 1, 0]);
    
    this.viewMatrix = new Matrix4();
    this.projectionMatrix = new Matrix4();
    
    this.speed = 0.2;
    this.rotationSpeed = 3.0;
    
    this.canvas = canvasElement;
    this.mouseControlEnabled = false;
    this.yaw = 0;
    this.pitch = 0;
    
    this.updateProjectionMatrix();
    this.updateViewMatrix();
    this.setupMouseControls();
  }
  
  updateProjectionMatrix() {
    this.projectionMatrix.setPerspective(
      this.fov,
      this.canvas.width / this.canvas.height,
      0.1,
      1000
    );
  }
  
  updateViewMatrix() {
    this.viewMatrix.setLookAt(
      this.eye.elements[0], this.eye.elements[1], this.eye.elements[2],
      this.at.elements[0], this.at.elements[1], this.at.elements[2],
      this.up.elements[0], this.up.elements[1], this.up.elements[2]
    );
  }
  
  setupMouseControls() {
    this.canvas.addEventListener('click', () => {
      this.canvas.requestPointerLock = this.canvas.requestPointerLock ||
                                       this.canvas.mozRequestPointerLock ||
                                       this.canvas.webkitRequestPointerLock;
      this.canvas.requestPointerLock();
    });
    
    document.addEventListener('pointerlockchange', () => {
      this.mouseControlEnabled = document.pointerLockElement === this.canvas;
    });
    
    document.addEventListener('mousemove', (e) => {
      if (!this.mouseControlEnabled) return;
      
      const movementX = e.movementX || e.mozMovementX || e.webkitMovementX || 0;
      const movementY = e.movementY || e.mozMovementY || e.webkitMovementY || 0;
      
      this.yaw -= movementX * 0.2;
      this.pitch -= movementY * 0.2;
      this.pitch = Math.max(-89, Math.min(89, this.pitch));
      
      this.updateCameraDirection();
    });
  }
  
  updateCameraDirection() {
    const yawRad = this.yaw * Math.PI / 180;
    const pitchRad = this.pitch * Math.PI / 180;
    
    const forward = new Vector3([
      Math.sin(yawRad) * Math.cos(pitchRad),
      Math.sin(pitchRad),
      -Math.cos(yawRad) * Math.cos(pitchRad)
    ]);
    
    this.at.elements[0] = this.eye.elements[0] + forward.elements[0];
    this.at.elements[1] = this.eye.elements[1] + forward.elements[1];
    this.at.elements[2] = this.eye.elements[2] + forward.elements[2];
    
    this.updateViewMatrix();
  }
  
  moveForward() {
    // Calculate forward vector
    let fx = this.at.elements[0] - this.eye.elements[0];
    let fy = this.at.elements[1] - this.eye.elements[1];
    let fz = this.at.elements[2] - this.eye.elements[2];
    fy = 0; // Don't move up/down
    
    // Normalize
    let len = Math.sqrt(fx*fx + fy*fy + fz*fz);
    if (len > 0) {
      fx /= len;
      fy /= len;
      fz /= len;
    }
    
    // Scale by speed
    fx *= this.speed;
    fy *= this.speed;
    fz *= this.speed;
    
    // Add to eye and at
    this.eye.elements[0] += fx;
    this.eye.elements[1] += fy;
    this.eye.elements[2] += fz;
    this.at.elements[0] += fx;
    this.at.elements[1] += fy;
    this.at.elements[2] += fz;
    
    this.updateViewMatrix();
  }
  
  moveBackward() {
    // Calculate backward vector (eye - at)
    let bx = this.eye.elements[0] - this.at.elements[0];
    let by = this.eye.elements[1] - this.at.elements[1];
    let bz = this.eye.elements[2] - this.at.elements[2];
    by = 0; // Don't move up/down
    
    // Normalize
    let len = Math.sqrt(bx*bx + by*by + bz*bz);
    if (len > 0) {
      bx /= len;
      by /= len;
      bz /= len;
    }
    
    // Scale by speed
    bx *= this.speed;
    by *= this.speed;
    bz *= this.speed;
    
    // Add to eye and at
    this.eye.elements[0] += bx;
    this.eye.elements[1] += by;
    this.eye.elements[2] += bz;
    this.at.elements[0] += bx;
    this.at.elements[1] += by;
    this.at.elements[2] += bz;
    
    this.updateViewMatrix();
  }
  
  moveLeft() {
    // Calculate forward vector
    let fx = this.at.elements[0] - this.eye.elements[0];
    let fy = this.at.elements[1] - this.eye.elements[1];
    let fz = this.at.elements[2] - this.eye.elements[2];
    fy = 0;
    
    // Calculate left (cross product: up x forward)
    let ux = this.up.elements[0];
    let uy = this.up.elements[1];
    let uz = this.up.elements[2];
    
    let sx = uy * fz - uz * fy;
    let sy = uz * fx - ux * fz;
    let sz = ux * fy - uy * fx;
    
    // Normalize
    let len = Math.sqrt(sx*sx + sy*sy + sz*sz);
    if (len > 0) {
      sx /= len;
      sy /= len;
      sz /= len;
    }
    
    // Scale by speed
    sx *= this.speed;
    sy *= this.speed;
    sz *= this.speed;
    
    // Add to eye and at
    this.eye.elements[0] += sx;
    this.eye.elements[1] += sy;
    this.eye.elements[2] += sz;
    this.at.elements[0] += sx;
    this.at.elements[1] += sy;
    this.at.elements[2] += sz;
    
    this.updateViewMatrix();
  }
  
  moveRight() {
    // Calculate forward vector
    let fx = this.at.elements[0] - this.eye.elements[0];
    let fy = this.at.elements[1] - this.eye.elements[1];
    let fz = this.at.elements[2] - this.eye.elements[2];
    fy = 0;
    
    // Calculate right (cross product: forward x up)
    let ux = this.up.elements[0];
    let uy = this.up.elements[1];
    let uz = this.up.elements[2];
    
    let sx = fy * uz - fz * uy;
    let sy = fz * ux - fx * uz;
    let sz = fx * uy - fy * ux;
    
    // Normalize
    let len = Math.sqrt(sx*sx + sy*sy + sz*sz);
    if (len > 0) {
      sx /= len;
      sy /= len;
      sz /= len;
    }
    
    // Scale by speed
    sx *= this.speed;
    sy *= this.speed;
    sz *= this.speed;
    
    // Add to eye and at
    this.eye.elements[0] += sx;
    this.eye.elements[1] += sy;
    this.eye.elements[2] += sz;
    this.at.elements[0] += sx;
    this.at.elements[1] += sy;
    this.at.elements[2] += sz;
    
    this.updateViewMatrix();
  }
  
  panLeft() {
    this.yaw += this.rotationSpeed;
    this.updateCameraDirection();
  }
  
  panRight() {
    this.yaw -= this.rotationSpeed;
    this.updateCameraDirection();
  }
  
  cross(a, b) {
    let result = new Vector3();
    result.elements[0] = a.elements[1] * b.elements[2] - a.elements[2] * b.elements[1];
    result.elements[1] = a.elements[2] * b.elements[0] - a.elements[0] * b.elements[2];
    result.elements[2] = a.elements[0] * b.elements[1] - a.elements[1] * b.elements[0];
    return result;
  }
  
  getBlockInFront() {
    // Calculate forward direction
    let fx = this.at.elements[0] - this.eye.elements[0];
    let fy = this.at.elements[1] - this.eye.elements[1];
    let fz = this.at.elements[2] - this.eye.elements[2];
    
    // Normalize
    let len = Math.sqrt(fx*fx + fy*fy + fz*fz);
    if (len > 0) {
      fx /= len;
      fy /= len;
      fz /= len;
    }
    
    // Scale by distance (2 units ahead)
    fx *= 2;
    fy *= 2;
    fz *= 2;
    
    // Calculate target position
    let targetX = this.eye.elements[0] + fx;
    let targetY = this.eye.elements[1] + fy;
    let targetZ = this.eye.elements[2] + fz;
    
    let x = Math.floor(targetX);
    let y = Math.floor(targetY);
    let z = Math.floor(targetZ);
    
    return {x: x, y: y, z: z};
  }
}

// ===== Cube Class =====
class Cube {
  constructor() {
    this.color = [1.0, 1.0, 1.0, 1.0];
    this.matrix = new Matrix4();
    this.textureNum = 0;
  }
  
  setColor(r, g, b, a) {
    this.color = [r, g, b, a];
  }
  
  setTexture(num) {
    this.textureNum = num;
  }
  
  render() {
    gl.uniformMatrix4fv(u_ModelMatrix, false, this.matrix.elements);
    let normalMatrix = new Matrix4();
    normalMatrix.setInverseOf(this.matrix);
    normalMatrix.transpose();
    gl.uniformMatrix4fv(u_NormalMatrix, false, normalMatrix.elements);
    gl.uniform4f(u_Color, this.color[0], this.color[1], this.color[2], this.color[3]);
    
    if (this.textureNum >= 0 && textures[this.textureNum]) {
      gl.uniform1f(u_texColorWeight, 1.0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures[this.textureNum]);
      gl.uniform1i(u_Sampler, 0);
    } else {
      gl.uniform1f(u_texColorWeight, 0.0);
    }
    
    gl.drawArrays(gl.TRIANGLES, 0, 36);
  }
}

// ===== Main Function =====
function main() {
  console.log('=== Starting main() ===');
  
  setupWebGL();
  console.log('WebGL setup complete, gl:', gl);
  
  connectVariablesToGLSL();
  console.log('GLSL variables connected');
  
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0.53, 0.81, 0.92, 1.0);
  
  initCubeBuffer();
  console.log('Cube buffer initialized');
  
  camera = new Camera(canvas);
  console.log('Camera created at:', camera.eye.elements);
  
  initTextures();
  console.log('Textures initialized, count:', textures.length);
  
  generateWorld();
  console.log('World generated, map size:', worldMap.length, 'x', worldMap[0].length);
  console.log('Golden blocks placed:', goldenBlocks.length);
  
  setupKeyboardControls();
  setupMouseBlockControls();
  console.log('Controls setup complete');
  
  console.log('=== Starting tick() ===');
  tick();
}

// ===== Setup Functions =====
function setupWebGL() {
  canvas = document.getElementById('webgl');
  gl = getWebGLContext(canvas);
  if (!gl) {
    console.log('Failed to get WebGL context');
    return;
  }
}

function connectVariablesToGLSL() {

  if (!initShaders(gl, VSHADER_SOURCE, FSHADER_SOURCE)) {
    console.log('Failed to initialize shaders');
    return;
  }
  a_Position = gl.getAttribLocation(gl.program, 'a_Position');
  a_TexCoord = gl.getAttribLocation(gl.program, 'a_TexCoord');
  a_Normal = gl.getAttribLocation(gl.program, 'a_Normal');
  u_ModelMatrix = gl.getUniformLocation(gl.program, 'u_ModelMatrix');
  u_ViewMatrix = gl.getUniformLocation(gl.program, 'u_ViewMatrix');
  u_ProjectionMatrix = gl.getUniformLocation(gl.program, 'u_ProjectionMatrix');
  u_Color = gl.getUniformLocation(gl.program, 'u_Color');
  u_Sampler = gl.getUniformLocation(gl.program, 'u_Sampler');
  u_texColorWeight = gl.getUniformLocation(gl.program, 'u_texColorWeight');

  u_NormalMatrix = gl.getUniformLocation(gl.program, 'u_NormalMatrix');
  u_LightPos = gl.getUniformLocation(gl.program, 'u_LightPos');
  u_CameraPos = gl.getUniformLocation(gl.program, 'u_CameraPos');
  u_LightColor = gl.getUniformLocation(gl.program, 'u_LightColor');
  u_LightOn = gl.getUniformLocation(gl.program, 'u_LightOn');
  u_ShowNormal = gl.getUniformLocation(gl.program, 'u_ShowNormal');
}

function initCubeBuffer() {
  cubeBuffer = gl.createBuffer();
  if (!cubeBuffer) {
    console.log('Failed to create buffer');
    return;
  }
  
  gl.bindBuffer(gl.ARRAY_BUFFER, cubeBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, CUBE_VERTS, gl.STATIC_DRAW);
  
  const FSIZE = CUBE_VERTS.BYTES_PER_ELEMENT;

  gl.vertexAttribPointer(a_Position, 3, gl.FLOAT, false, FSIZE * 8, 0);
  gl.enableVertexAttribArray(a_Position);

  gl.vertexAttribPointer(a_TexCoord, 2, gl.FLOAT, false, FSIZE * 8, FSIZE * 3);
  gl.enableVertexAttribArray(a_TexCoord);

  gl.vertexAttribPointer(a_Normal, 3, gl.FLOAT, false, FSIZE * 8, FSIZE * 5);
  gl.enableVertexAttribArray(a_Normal);
}

// ===== Texture Functions =====
function initTextures() {
  const textureConfigs = [
    { color: [139, 69, 19, 255] },    // Brown brick
    { color: [34, 139, 34, 255] },    // Green grass
    { color: [169, 169, 169, 255] },  // Gray stone
    { color: [210, 180, 140, 255] },  // Tan sandstone
    { color: [255, 215, 0, 255] }     // GOLDEN BLOCK (collectible)
  ];
  
  textureConfigs.forEach((config, index) => {
    textures[index] = createColorTexture(config.color);
  });
}

function createColorTexture(color) {
  const texture = gl.createTexture();
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      const idx = (i * size + j) * 4;
      const variation = (Math.random() * 30 - 15);
      data[idx] = Math.max(0, Math.min(255, color[0] + variation));
      data[idx + 1] = Math.max(0, Math.min(255, color[1] + variation));
      data[idx + 2] = Math.max(0, Math.min(255, color[2] + variation));
      data[idx + 3] = color[3];
    }
  }
  
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  
  return texture;
}

// ===== World Generation =====
function generateWorld() {
  worldMap = [];
  goldenBlocks = [];
  
  for (let i = 0; i < WORLD_SIZE; i++) {
    worldMap[i] = [];
    for (let j = 0; j < WORLD_SIZE; j++) {
      if (i === 0 || i === WORLD_SIZE - 1 || j === 0 || j === WORLD_SIZE - 1) {
        worldMap[i][j] = 3;
      }
      else if ((i % 4 === 0 || j % 4 === 0) && Math.random() > 0.3) {
        worldMap[i][j] = Math.floor(Math.random() * 3) + 1;
      }
      else if (Math.random() > 0.85) {
        worldMap[i][j] = Math.floor(Math.random() * 2) + 1;
      }
      else {
        worldMap[i][j] = 0;
      }
    }
  }
  
  // Clear starting area
  for (let i = 14; i < 18; i++) {
    for (let j = 14; j < 18; j++) {
      worldMap[i][j] = 0;
    }
  }
  
  // Place golden blocks in random locations
  while (goldenBlocks.length < TOTAL_GOLDEN_BLOCKS) {
    let x = Math.floor(Math.random() * (WORLD_SIZE - 4)) + 2;
    let z = Math.floor(Math.random() * (WORLD_SIZE - 4)) + 2;
    
    // Don't place in starting area
    if (x >= 14 && x < 18 && z >= 14 && z < 18) continue;
    
    // Check if already placed here
    let alreadyPlaced = goldenBlocks.some(block => block.x === x && block.z === z);
    if (!alreadyPlaced) {
      goldenBlocks.push({x: x, z: z, collected: false});
      console.log('Golden block placed at:', x, z);
    }
  }
}

// ===== Input Controls =====
function setupKeyboardControls() {
  // Use window instead of document for better capture
  window.addEventListener('keydown', (ev) => {
    const key = ev.key.toLowerCase();
    keys[key] = true;
    
    // Direct movement on key press for better responsiveness
    if (key === 'w') camera.moveForward();
    if (key === 's') camera.moveBackward();
    if (key === 'a') camera.moveLeft();
    if (key === 'd') camera.moveRight();
    if (key === 'q') camera.panLeft();
    if (key === 'e') camera.panRight();
    
    // Prevent default browser behavior
    if (['w','a','s','d','q','e'].includes(key)) {
      ev.preventDefault();
    }
  }, false);
  
  window.addEventListener('keyup', (ev) => {
    keys[ev.key.toLowerCase()] = false;
  }, false);
  
  // Make canvas focusable
  canvas.setAttribute('tabindex', '0');
  canvas.focus();
  
  // Focus canvas on click
  canvas.addEventListener('click', () => {
    canvas.focus();
  });
}

function setupMouseBlockControls() {
  canvas.addEventListener('mousedown', (ev) => {
    ev.preventDefault();
    
    const block = camera.getBlockInFront();
    
    if (ev.button === 0) {
      addBlock(block.x, block.y, block.z);
    } else if (ev.button === 2) {
      removeBlock(block.x, block.y, block.z);
    }
  });
  
  canvas.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
  });
}

function handleKeyboard() {
  // Continuous movement while keys are held
  if (keys['w']) camera.moveForward();
  if (keys['s']) camera.moveBackward();
  if (keys['a']) camera.moveLeft();
  if (keys['d']) camera.moveRight();
  if (keys['q']) camera.panLeft();
  if (keys['e']) camera.panRight();
}

function addBlock(x, y, z) {
  if (x >= 0 && x < WORLD_SIZE && z >= 0 && z < WORLD_SIZE) {
    if (worldMap[x][z] < 4) {
      worldMap[x][z]++;
    }
  }
}

function removeBlock(x, y, z) {
  if (x >= 0 && x < WORLD_SIZE && z >= 0 && z < WORLD_SIZE) {
    if (worldMap[x][z] > 0) {
      worldMap[x][z]--;
    }
  }
}

// ===== Rendering Functions =====
function drawGround() {
  const ground = new Cube();
  // First translate to center, then scale
  ground.matrix.setTranslate(WORLD_SIZE / 2, -0.5, WORLD_SIZE / 2);
  ground.matrix.scale(WORLD_SIZE, 0.1, WORLD_SIZE);
  ground.setTexture(1);
  ground.render();
}

function drawSkybox() {
  const sky = new Cube();
  // First translate to center, then scale
  sky.matrix.setTranslate(WORLD_SIZE / 2, 0, WORLD_SIZE / 2);
  sky.matrix.scale(500, 500, 500);
  sky.setColor(0.53, 0.81, 0.92, 1.0);
  sky.setTexture(-1);
  sky.render();
}

function drawWalls() {
  for (let x = 0; x < WORLD_SIZE; x++) {
    for (let z = 0; z < WORLD_SIZE; z++) {
      const height = worldMap[x][z];
      
      for (let y = 0; y < height; y++) {
        const wall = new Cube();
        wall.matrix.setTranslate(x, y, z);
        
        const textureIndex = (x + z + y) % 3;
        wall.setTexture(textureIndex);
        
        wall.render();
      }
    }
  }
  
  // Draw golden blocks
  goldenBlocks.forEach(block => {
    if (!block.collected) {
      const golden = new Cube();
      golden.matrix.setTranslate(block.x, worldMap[block.x][block.z], block.z);
      golden.setTexture(4); // Golden texture
      golden.render();
    }
  });
}

// Check if player is near golden blocks
function checkGoldenBlockCollection() {
  const playerX = Math.floor(camera.eye.elements[0]);
  const playerZ = Math.floor(camera.eye.elements[2]);
  
  goldenBlocks.forEach(block => {
    if (!block.collected) {
      const dx = playerX - block.x;
      const dz = playerZ - block.z;
      const distance = Math.sqrt(dx*dx + dz*dz);
      
      if (distance < 1.5) {
        block.collected = true;
        collectedBlocks++;
        console.log('Golden block collected! Total:', collectedBlocks);
        
        if (collectedBlocks >= TOTAL_GOLDEN_BLOCKS && !gameWon) {
          gameWon = true;
          alert('🎉 YOU WIN! You collected all ' + TOTAL_GOLDEN_BLOCKS + ' golden blocks!');
        }
      }
    }
  });
}

function renderScene() {
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  
  gl.uniformMatrix4fv(u_ViewMatrix, false, camera.viewMatrix.elements);
  gl.uniformMatrix4fv(u_ProjectionMatrix, false, camera.projectionMatrix.elements);
  gl.uniform3f(u_LightPos, g_lightPos[0], g_lightPos[1], g_lightPos[2]);

  gl.uniform3f(u_CameraPos,
    camera.eye.elements[0],
    camera.eye.elements[1],
    camera.eye.elements[2]
  );

  gl.uniform3f(u_LightColor, 1.0, 1.0, 1.0);

  gl.uniform1i(u_LightOn, g_lightOn ? 1 : 0);
  gl.uniform1i(u_ShowNormal, g_showNormal ? 1 : 0);
  // Debug: log first frame
  if (g_frameCount === 0) {
    console.log('First render - drawing ground, skybox, walls');
    console.log('World map[16][16]:', worldMap[16] ? worldMap[16][16] : 'undefined');
  }
  
  drawGround();
  drawSkybox();
  drawWalls();
}
function checkWinCondition() {
  if (gameWon) return;

  const playerX = Math.floor(camera.eye.elements[0]);
  const playerZ = Math.floor(camera.eye.elements[2]);

  if (playerX >= WORLD_SIZE - 2 && playerZ >= WORLD_SIZE - 2) {
    gameWon = true;
    alert("You Escaped the Maze!");
  }
}

// ===== Animation Loop =====
function tick() {
  handleKeyboard();
  checkWinCondition();  
  checkGoldenBlockCollection(); // Check for golden block collection
  renderScene();
  updateFPS();
  updateGameUI();
  requestAnimationFrame(tick);
}

function updateFPS() {
  const now = performance.now();
  g_frameCount++;
  
  if (now - g_lastFpsTime >= 1000) {
    const fps = Math.round((g_frameCount * 1000) / (now - g_lastFpsTime));
    document.getElementById('fps').innerHTML = 'FPS: ' + fps;
    g_frameCount = 0;
    g_lastFpsTime = now;
  }
}

function updateGameUI() {
  const gameStatus = document.getElementById('gameStatus');
  if (gameStatus) {
    if (gameWon) {
      gameStatus.innerHTML = '🎉 <strong>YOU WIN!</strong> All golden blocks collected!';
      gameStatus.style.color = '#FFD700';
    } else {
      gameStatus.innerHTML = '🎯 Golden Blocks: ' + collectedBlocks + '/' + TOTAL_GOLDEN_BLOCKS;
    }
  }
}

// Start the application when page loads
window.onload = main;