async function loadGameConfig() {
  const response = await fetch('./config.json', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Could not load config.json (HTTP ${response.status}).`);
  }

  const config = await response.json();
  const settings = [
    ['movement.walkSpeed', 0.001, 10],
    ['movement.groundAcceleration', 0, 10],
    ['movement.friction', 0, 1],
    ['movement.stepLength', 0.001, 100],
    ['movement.airSpeedRatio', 0, 1],
    ['movement.airAcceleration', 0, 10],
    ['movement.airFriction', 0, 1],
    ['jump.jumpPower', 0.001, 500],
    ['jump.gravity', 0.001, 500],
    ['geography.latitudeDegrees', -90, 90],
    ['geography.solarTimeHours', 0, 24],
    ['geography.solarDeclinationDegrees', -90, 90],
    ['geography.sunDistance', 1, 100000],
    ['camera.distance', 0.1, 1000],
    ['camera.minimumDistance', 0.1, 1000],
    ['camera.maximumDistance', 0.1, 1000],
    ['camera.mouseSensitivity', 0, 1],
    ['camera.collisionPadding', 0, 100],
    ['lighting.environmentDiffuseScale', 0, 10],
    ['lighting.ambientColor.0', 0, 1],
    ['lighting.ambientColor.1', 0, 1],
    ['lighting.ambientColor.2', 0, 1],
    ['lighting.hemisphericIntensity', 0, 10],
    ['lighting.hemisphericDirection.0', -1, 1],
    ['lighting.hemisphericDirection.1', -1, 1],
    ['lighting.hemisphericDirection.2', -1, 1],
    ['lighting.hemisphericDiffuse.0', 0, 1],
    ['lighting.hemisphericDiffuse.1', 0, 1],
    ['lighting.hemisphericDiffuse.2', 0, 1],
    ['lighting.hemisphericGroundColor.0', 0, 1],
    ['lighting.hemisphericGroundColor.1', 0, 1],
    ['lighting.hemisphericGroundColor.2', 0, 1],
    ['lighting.sunIntensity', 0, 10],
    ['lighting.sunDiscDiameter', 1, 1000],
    ['lighting.sunDiffuse.0', 0, 1],
    ['lighting.sunDiffuse.1', 0, 1],
    ['lighting.sunDiffuse.2', 0, 1],
    ['lighting.sunSpecular.0', 0, 1],
    ['lighting.sunSpecular.1', 0, 1],
    ['lighting.sunSpecular.2', 0, 1],
    ['lighting.shadowMapSize', 256, 8192],
    ['lighting.shadowFrustumSize', 1, 1000],
    ['lighting.shadowBias', 0, 0.1],
    ['lighting.shadowNormalBias', 0, 1],
    ['lighting.shadowMinZ', 0, 1000],
    ['lighting.shadowMaxZ', 0.1, 10000],
    ['lighting.sunGlowIntensity', 0, 10],
    ['lighting.sunGlowKernelSize', 16, 512],
    ['lighting.groundDiffuseColor.0', 0, 1],
    ['lighting.groundDiffuseColor.1', 0, 1],
    ['lighting.groundDiffuseColor.2', 0, 1],
    ['lighting.groundSpecularColor.0', 0, 1],
    ['lighting.groundSpecularColor.1', 0, 1],
    ['lighting.groundSpecularColor.2', 0, 1],
    ['lighting.groundSpecularPower', 1, 256],
    ['lighting.groundTextureOpacity', 0, 1],
    ['lighting.groundTextureScale', 0.1, 100],
    ['skybox.size', 100, 10000],
    ['skybox.rotationDegrees', -360, 360],
    ['fpsCap', 0, 240]
  ];

  for (const [path, minimum, maximum] of settings) {
    const value = path.split('.').reduce((current, key) => current?.[key], config);
    if (typeof value !== 'number' || !Number.isFinite(value) ||
        value < minimum || value > maximum) {
      throw new Error(
        `Invalid config.json setting "${path}": expected a number from ${minimum} to ${maximum}.`
      );
    }
  }
  if (!Number.isInteger(config.fpsCap) ||
      (config.fpsCap > 0 && config.fpsCap < 10)) {
    throw new Error('Invalid config.json setting "fpsCap": use 0 for uncapped or a whole number from 10 to 240.');
  }
  if (config.geography.solarTimeHours === 24) {
    throw new Error('Invalid config.json setting "geography.solarTimeHours": use a value below 24.');
  }
  if (config.camera.minimumDistance > config.camera.maximumDistance ||
      config.camera.distance < config.camera.minimumDistance ||
      config.camera.distance > config.camera.maximumDistance) {
    throw new Error('Camera distance settings must satisfy minimumDistance <= distance <= maximumDistance.');
  }
  if (!['equirectangular', 'cubemap'].includes(config.skybox.mode)) {
    throw new Error('Invalid config.json setting "skybox.mode": use "equirectangular" or "cubemap".');
  }
  if (config.skybox.mode === 'equirectangular' &&
      (typeof config.skybox.texture !== 'string' || !config.skybox.texture.trim())) {
    throw new Error('Set "skybox.texture" to the path of an equirectangular sky image.');
  }
  if (typeof config.lighting.sunTexture !== 'string' ||
      !config.lighting.sunTexture.trim()) {
    throw new Error('Set "lighting.sunTexture" to the path of the sun image.');
  }
  if (typeof config.lighting.groundTexture !== 'string' ||
      !config.lighting.groundTexture.trim()) {
    throw new Error('Set "lighting.groundTexture" to the path of the baseplate texture.');
  }
  if (!['repeat', 'stretch'].includes(config.lighting.groundTextureMode)) {
    throw new Error('Invalid config.json setting "lighting.groundTextureMode": use "repeat" or "stretch".');
  }
  if (config.skybox.mode === 'cubemap' &&
      !['right', 'left', 'up', 'down', 'front', 'back'].every((face) =>
        typeof config.skybox.faces?.[face] === 'string' &&
        config.skybox.faces[face].trim()
      )) {
    throw new Error('Set "skybox.faces" to image paths for right, left, up, down, front, and back.');
  }
  if (!Number.isInteger(config.lighting.shadowMapSize) ||
      !Number.isInteger(config.lighting.sunGlowKernelSize)) {
    throw new Error('Shadow map size and sun glow kernel size must be whole numbers.');
  }
  return config;
}

async function loadWorldObjects() {
  const response = await fetch('./objects.json', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Could not load objects.json (HTTP ${response.status}).`);
  }

  const objectData = await response.json();
  if (!objectData || !Array.isArray(objectData.objects)) {
    throw new Error('Invalid objects.json: expected an "objects" array.');
  }

  const names = new Set();
  function validateObject(object, parentPath = 'objects') {
    if (!object || typeof object !== 'object' || Array.isArray(object)) {
      throw new Error(`Invalid object in ${parentPath}: expected an object.`);
    }
    if (typeof object.name !== 'string' || !object.name.trim()) {
      throw new Error(`Invalid object in ${parentPath}: every object needs a name.`);
    }
    if (names.has(object.name)) {
      throw new Error(`Duplicate object name "${object.name}" in objects.json.`);
    }
    names.add(object.name);
    if (typeof object.isGroup !== 'boolean') {
      throw new Error(`Invalid "${object.name}": isGroup must be true or false.`);
    }
    if (!Array.isArray(object.position) || object.position.length !== 3 ||
        object.position.some((value) => typeof value !== 'number' || !Number.isFinite(value))) {
      throw new Error(`Invalid "${object.name}": position must be three finite coordinates.`);
    }
    if (object.rotation !== undefined &&
        (!Array.isArray(object.rotation) || object.rotation.length !== 3 ||
         object.rotation.some((value) => typeof value !== 'number' || !Number.isFinite(value)))) {
      throw new Error(`Invalid "${object.name}": rotation must be three finite degree values.`);
    }
    if (object.isGroup) {
      if (object.type !== 'group' || !Array.isArray(object.children)) {
        throw new Error(`Invalid group "${object.name}": type must be "group" and children must be an array.`);
      }
      object.children.forEach((child) => validateObject(child, `${parentPath}.${object.name}.children`));
      return;
    }
    if (!['block', 'sphere', 'cylinder'].includes(object.type)) {
      throw new Error(`Invalid "${object.name}": type must be "block", "sphere", "cylinder", or "group".`);
    }
    if (object.children !== undefined) {
      throw new Error(`Invalid "${object.name}": only groups can contain children.`);
    }
    if (!Array.isArray(object.size) || object.size.length !== 3 ||
        object.size.some((value) => typeof value !== 'number' || !Number.isFinite(value) || value <= 0)) {
      throw new Error(`Invalid "${object.name}": size must be three positive dimensions.`);
    }
    if (object.color !== undefined &&
        (typeof object.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(object.color))) {
      throw new Error(`Invalid "${object.name}": color must be a hex color such as "#44aaff".`);
    }
    if (object.castShadow !== undefined && typeof object.castShadow !== 'boolean') {
      throw new Error(`Invalid "${object.name}": castShadow must be true or false.`);
    }
    if (object.castShadows !== undefined && typeof object.castShadows !== 'boolean') {
      throw new Error(`Invalid "${object.name}": castShadows must be true or false.`);
    }
    if (object.castShadow !== undefined && object.castShadows !== undefined) {
      throw new Error(`Invalid "${object.name}": use castShadow, not both castShadow and castShadows.`);
    }
    if (object.collision !== undefined && typeof object.collision !== 'boolean') {
      throw new Error(`Invalid "${object.name}": collision must be true or false.`);
    }
    if (object.receiveShadows !== undefined && typeof object.receiveShadows !== 'boolean') {
      throw new Error(`Invalid "${object.name}": receiveShadows must be true or false.`);
    }
  }

  objectData.objects.forEach((object) => validateObject(object));
  return objectData.objects;
}

async function startGame() {
  const gameConfig = await loadGameConfig();
  const worldObjects = await loadWorldObjects();

  window.addEventListener('contextmenu', (event) => event.preventDefault());

  const canvas = document.getElementById('renderCanvas');
  const engine = new BABYLON.Engine(canvas, true, {
    preserveDrawingBuffer: true,
    stencil: true,
    premultipliedAlpha: false
  }, true);
  const scene = new BABYLON.Scene(engine);
  scene.collisionsEnabled = true;
  scene.clearColor = new BABYLON.Color4(0.22, 0.47, 0.75, 1);
  const lightingConfig = gameConfig.lighting;
  const environmentDiffuseScale = lightingConfig.environmentDiffuseScale;
  scene.ambientColor = new BABYLON.Color3(
    lightingConfig.ambientColor[0] * environmentDiffuseScale,
    lightingConfig.ambientColor[1] * environmentDiffuseScale,
    lightingConfig.ambientColor[2] * environmentDiffuseScale
  );

  const camera = new BABYLON.FreeCamera(
    'orbitCamera',
    new BABYLON.Vector3(0, 7, 14),
    scene
  );
  camera.minZ = 0.1;
  camera.maxZ = 5000;
  camera.fov = Math.PI / 3;
  camera.inputs.clear();

  const hemisphericLight = new BABYLON.HemisphericLight(
    'skyFill',
    new BABYLON.Vector3(...lightingConfig.hemisphericDirection),
    scene
  );
  hemisphericLight.intensity = lightingConfig.hemisphericIntensity * environmentDiffuseScale;
  hemisphericLight.diffuse = new BABYLON.Color3(...lightingConfig.hemisphericDiffuse);
  hemisphericLight.groundColor = new BABYLON.Color3(...lightingConfig.hemisphericGroundColor);

  const latitude = BABYLON.Tools.ToRadians(gameConfig.geography.latitudeDegrees);
  const declination = BABYLON.Tools.ToRadians(
    gameConfig.geography.solarDeclinationDegrees
  );
  const hourAngle = BABYLON.Tools.ToRadians(
    (gameConfig.geography.solarTimeHours - 12) * 15
  );
  const sunDirection = new BABYLON.Vector3(
    -Math.cos(declination) * Math.sin(hourAngle),
    Math.sin(latitude) * Math.sin(declination) +
      Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle),
    Math.sin(declination) * Math.cos(latitude) -
      Math.cos(declination) * Math.sin(latitude) * Math.cos(hourAngle)
  ).normalize();
  const sunPosition = sunDirection.scale(gameConfig.geography.sunDistance);
  const directionalLight = new BABYLON.DirectionalLight(
    'sun',
    sunDirection.scale(-1),
    scene
  );
  directionalLight.position.copyFrom(sunPosition);
  directionalLight.intensity = lightingConfig.sunIntensity;
  directionalLight.diffuse = new BABYLON.Color3(...lightingConfig.sunDiffuse);
  directionalLight.specular = new BABYLON.Color3(...lightingConfig.sunSpecular);
  directionalLight.shadowFrustumSize = lightingConfig.shadowFrustumSize;

  const shadowGenerator = new BABYLON.ShadowGenerator(
    lightingConfig.shadowMapSize,
    directionalLight
  );
  shadowGenerator.usePercentageCloserFiltering = true;
  shadowGenerator.filteringQuality = BABYLON.ShadowGenerator.QUALITY_HIGH;
  shadowGenerator.bias = lightingConfig.shadowBias;
  shadowGenerator.normalBias = lightingConfig.shadowNormalBias;
  shadowGenerator.shadowMinZ = lightingConfig.shadowMinZ;
  shadowGenerator.shadowMaxZ = lightingConfig.shadowMaxZ;

  const baseplateSize = 50;
  const ground = BABYLON.MeshBuilder.CreateBox('baseplate', {
    width: baseplateSize,
    height: 1,
    depth: baseplateSize
  }, scene);
  ground.position.y = -0.5;
  ground.receiveShadows = true;
  ground.checkCollisions = true;
  const groundMaterial = new BABYLON.StandardMaterial('baseplateMaterial', scene);
  groundMaterial.diffuseColor = new BABYLON.Color3(...lightingConfig.groundDiffuseColor);
  groundMaterial.specularColor = new BABYLON.Color3(...lightingConfig.groundSpecularColor);
  groundMaterial.specularPower = lightingConfig.groundSpecularPower;
  const groundTexture = new BABYLON.DynamicTexture(
    'baseplateTexture',
    { width: 128, height: 128 },
    scene,
    false
  );
  await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const context = groundTexture.getContext();
      context.drawImage(image, 0, 0, 128, 128);
      const imageData = context.getImageData(0, 0, 128, 128);
      const opacity = lightingConfig.groundTextureOpacity;
      for (let index = 0; index < imageData.data.length; index += 4) {
        for (let channel = 0; channel < 3; channel++) {
          imageData.data[index + channel] = Math.round(
            255 + (imageData.data[index + channel] - 255) * opacity
          );
        }
      }
      context.putImageData(imageData, 0, 0);
      groundTexture.update(false);
      resolve();
    };
    image.onerror = () => reject(new Error(
      `Could not load baseplate texture "${lightingConfig.groundTexture}".`
    ));
    image.src = lightingConfig.groundTexture;
  });
  const repeatGroundTexture = lightingConfig.groundTextureMode === 'repeat';
  groundTexture.uScale = repeatGroundTexture ? lightingConfig.groundTextureScale : 1;
  groundTexture.vScale = repeatGroundTexture ? lightingConfig.groundTextureScale : 1;
  groundTexture.wrapU = repeatGroundTexture
    ? BABYLON.Texture.WRAP_ADDRESSMODE
    : BABYLON.Texture.CLAMP_ADDRESSMODE;
  groundTexture.wrapV = repeatGroundTexture
    ? BABYLON.Texture.WRAP_ADDRESSMODE
    : BABYLON.Texture.CLAMP_ADDRESSMODE;
  groundMaterial.diffuseTexture = groundTexture;
  ground.material = groundMaterial;

  const collidableWorldMeshes = [];

  function createWorldObject(object, parent = null) {
    const rotation = object.rotation || [0, 0, 0];
    if (object.isGroup) {
      const group = new BABYLON.TransformNode(object.name, scene);
      group.position.set(...object.position);
      group.rotation.set(...rotation.map((degrees) => BABYLON.Tools.ToRadians(degrees)));
      group.parent = parent;
      object.children.forEach((child) => createWorldObject(child, group));
      return group;
    }

    let mesh;
    if (object.type === 'block') {
      mesh = BABYLON.MeshBuilder.CreateBox(object.name, {
        width: object.size[0],
        height: object.size[1],
        depth: object.size[2]
      }, scene);
    } else if (object.type === 'sphere') {
      mesh = BABYLON.MeshBuilder.CreateSphere(object.name, { diameter: 1 }, scene);
      mesh.scaling.set(...object.size);
    } else {
      mesh = BABYLON.MeshBuilder.CreateCylinder(object.name, {
        diameter: 1,
        height: 1
      }, scene);
      mesh.scaling.set(...object.size);
    }
    mesh.position.set(...object.position);
    mesh.rotation.set(...rotation.map((degrees) => BABYLON.Tools.ToRadians(degrees)));
    mesh.parent = parent;
    mesh.checkCollisions = object.collision !== false;
    if (mesh.checkCollisions) {
      collidableWorldMeshes.push(mesh);
    }
    mesh.receiveShadows = object.receiveShadows !== false;
    const castsShadow = object.castShadow ?? object.castShadows ?? true;
    if (castsShadow) {
      shadowGenerator.addShadowCaster(mesh);
    }
    const material = new BABYLON.StandardMaterial(`${object.name}Material`, scene);
    material.diffuseColor = object.color
      ? BABYLON.Color3.FromHexString(object.color)
      : new BABYLON.Color3(0.55, 0.58, 0.64);
    material.specularColor = BABYLON.Color3.Black();
    mesh.material = material;
    return mesh;
  }

  worldObjects.forEach((object) => createWorldObject(object));

  const isCubeSkybox = gameConfig.skybox.mode === 'cubemap';
  const sky = isCubeSkybox
    ? BABYLON.MeshBuilder.CreateBox('sky', { size: gameConfig.skybox.size }, scene)
    : BABYLON.MeshBuilder.CreateSphere('sky', {
      diameter: gameConfig.skybox.size,
      segments: 48
    }, scene);
  sky.isPickable = false;
  sky.infiniteDistance = true;
  sky.applyFog = false;
  sky.rotation.y = BABYLON.Tools.ToRadians(gameConfig.skybox.rotationDegrees);
  const skyMaterial = new BABYLON.StandardMaterial('skyMaterial', scene);
  skyMaterial.specularColor = BABYLON.Color3.Black();
  skyMaterial.disableLighting = true;
  skyMaterial.backFaceCulling = false;
  skyMaterial.disableDepthWrite = true;
  if (isCubeSkybox) {
    const skyTexture = new BABYLON.CubeTexture(
      '',
      scene,
      null,
      false,
      [
        gameConfig.skybox.faces.right,
        gameConfig.skybox.faces.left,
        gameConfig.skybox.faces.up,
        gameConfig.skybox.faces.down,
        gameConfig.skybox.faces.front,
        gameConfig.skybox.faces.back
      ]
    );
    skyTexture.coordinatesMode = BABYLON.Texture.SKYBOX_MODE;
    skyMaterial.reflectionTexture = skyTexture;
    skyMaterial.diffuseColor = BABYLON.Color3.Black();
  } else {
    const skyTexture = new BABYLON.Texture(
      gameConfig.skybox.texture,
      scene,
      false,
      false,
      BABYLON.Texture.TRILINEAR_SAMPLINGMODE
    );
    skyTexture.coordinatesMode = BABYLON.Texture.SPHERICAL_MODE;
    skyMaterial.diffuseTexture = skyTexture;
    skyMaterial.emissiveTexture = skyTexture;
  }
  sky.material = skyMaterial;

  const sunTexture = new BABYLON.DynamicTexture(
    'sunImageTexture',
    { width: 256, height: 256 },
    scene,
    true
  );
  sunTexture.hasAlpha = true;
  const sunImage = new Image();
  await new Promise((resolve, reject) => {
    sunImage.onload = () => {
      const context = sunTexture.getContext();
      context.clearRect(0, 0, 256, 256);
      context.drawImage(sunImage, 0, 0, 256, 256);
      const imageData = context.getImageData(0, 0, 256, 256);
      for (let index = 0; index < imageData.data.length; index += 4) {
        const luminance = (
          imageData.data[index] +
          imageData.data[index + 1] +
          imageData.data[index + 2]
        ) / 3;
        imageData.data[index] = 255;
        imageData.data[index + 1] = 255;
        imageData.data[index + 2] = 255;
        imageData.data[index + 3] = Math.max(0, luminance - 8);
      }
      context.putImageData(imageData, 0, 0);
      sunTexture.update(false);
      resolve();
    };
    sunImage.onerror = () => reject(new Error(
      `Could not load sun image "${lightingConfig.sunTexture}".`
    ));
    sunImage.src = lightingConfig.sunTexture;
  });
  const sun = BABYLON.MeshBuilder.CreatePlane('sunDisc', { size: 1 }, scene);
  sun.position.copyFrom(sunPosition);
  sun.scaling.setAll(lightingConfig.sunDiscDiameter);
  sun.infiniteDistance = true;
  sun.isPickable = false;
  sun.applyFog = false;
  sun.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
  const sunMaterial = new BABYLON.StandardMaterial('sunMaterial', scene);
  sunMaterial.diffuseTexture = sunTexture;
  sunMaterial.opacityTexture = sunTexture;
  sunMaterial.useAlphaFromDiffuseTexture = true;
  sunMaterial.emissiveColor = BABYLON.Color3.White();
  sunMaterial.specularColor = BABYLON.Color3.Black();
  sunMaterial.disableLighting = true;
  sun.material = sunMaterial;

  const sunGlow = new BABYLON.GlowLayer('sunGlow', scene, {
    blurKernelSize: lightingConfig.sunGlowKernelSize
  });
  sunGlow.intensity = lightingConfig.sunGlowIntensity;
  sunGlow.addIncludedOnlyMesh(sun);

  const sunRaysTexture = new BABYLON.DynamicTexture(
    'sunRaysTexture',
    { width: 512, height: 512 },
    scene,
    false
  );
  const sunRaysContext = sunRaysTexture.getContext();
  const rayCenter = 256;
  const rayHalo = sunRaysContext.createRadialGradient(
    rayCenter,
    rayCenter,
    35,
    rayCenter,
    rayCenter,
    250
  );
  rayHalo.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
  rayHalo.addColorStop(0.28, 'rgba(255, 255, 255, 0.2)');
  rayHalo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  sunRaysContext.fillStyle = rayHalo;
  sunRaysContext.fillRect(0, 0, 512, 512);

  sunRaysContext.save();
  sunRaysContext.translate(rayCenter, rayCenter);
  sunRaysContext.filter = 'blur(5px)';
  for (let rayIndex = 0; rayIndex < 28; rayIndex++) {
    const angle = rayIndex * Math.PI * 2 / 28;
    const rayLength = 95 + (rayIndex % 4) * 24;
    const rayWidth = rayIndex % 3 === 0 ? 5 : 2;
    const rayGradient = sunRaysContext.createLinearGradient(0, 0, rayLength, 0);
    rayGradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
    rayGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    sunRaysContext.save();
    sunRaysContext.rotate(angle);
    sunRaysContext.strokeStyle = rayGradient;
    sunRaysContext.lineWidth = rayWidth;
    sunRaysContext.beginPath();
    sunRaysContext.moveTo(42, 0);
    sunRaysContext.lineTo(rayLength, 0);
    sunRaysContext.stroke();
    sunRaysContext.restore();
  }
  sunRaysContext.restore();
  sunRaysTexture.hasAlpha = true;
  sunRaysTexture.update(false);

  const sunRays = BABYLON.MeshBuilder.CreatePlane('sunRays', { size: 1 }, scene);
  sunRays.position.copyFrom(sunPosition.add(sunDirection.scale(3)));
  sunRays.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
  sunRays.scaling.set(360, 360, 1);
  sunRays.isPickable = false;
  sunRays.applyFog = false;
  const sunRaysMaterial = new BABYLON.StandardMaterial('sunRaysMaterial', scene);
  sunRaysMaterial.diffuseTexture = sunRaysTexture;
  sunRaysMaterial.opacityTexture = sunRaysTexture;
  sunRaysMaterial.useAlphaFromDiffuseTexture = true;
  sunRaysMaterial.emissiveColor = BABYLON.Color3.White();
  sunRaysMaterial.disableLighting = true;
  sunRaysMaterial.backFaceCulling = false;
  sunRaysMaterial.disableDepthWrite = true;
  sunRays.material = sunRaysMaterial;

  const player = new BABYLON.TransformNode('player', scene);
  const playerScale = 1;
  player.scaling.setAll(playerScale);
  const headHeightOffset = 4.625;
  const materials = {
    skin: new BABYLON.StandardMaterial('skin', scene),
    torso: new BABYLON.StandardMaterial('torso', scene),
    legs: new BABYLON.StandardMaterial('legs', scene),
    face: new BABYLON.StandardMaterial('face', scene)
  };
  materials.skin.diffuseColor = BABYLON.Color3.FromHexString('#f4ca53');
  materials.skin.specularColor = BABYLON.Color3.Black();
  materials.torso.diffuseColor = BABYLON.Color3.FromHexString('#00a2ff');
  materials.torso.specularColor = BABYLON.Color3.Black();
  materials.legs.diffuseColor = BABYLON.Color3.FromHexString('#287f46');
  materials.legs.specularColor = BABYLON.Color3.Black();

  materials.face.diffuseColor = BABYLON.Color3.White();
  materials.face.emissiveColor = new BABYLON.Color3(0.08, 0.08, 0.08);
  materials.face.backFaceCulling = false;

  function addAvatarBox(name, size, position, material, collidable = false, parent = player) {
    const mesh = BABYLON.MeshBuilder.CreateBox(name, {
      width: size[0],
      height: size[1],
      depth: size[2]
    }, scene);
    mesh.position.set(position[0], position[1], position[2]);
    mesh.material = material;
    mesh.parent = parent;
    mesh.checkCollisions = collidable;
    mesh.receiveShadows = true;
    shadowGenerator.addShadowCaster(mesh);
    return mesh;
  }

  addAvatarBox('torso', [2, 2, 1], [0, 3, 0], materials.torso, true);
  addAvatarBox('head', [1.25, 1.25, 1.25], [0, headHeightOffset, 0], materials.skin, true);

  const faceTexture = new BABYLON.DynamicTexture(
    'classicFace',
    { width: 256, height: 256 },
    scene,
    true
  );
  const faceContext = faceTexture.getContext();
  faceContext.clearRect(0, 0, 256, 256);
  faceContext.fillStyle = '#000000';
  faceContext.beginPath();
  faceContext.arc(80, 100, 16, 0, Math.PI * 2);
  faceContext.arc(176, 100, 16, 0, Math.PI * 2);
  faceContext.fill();
  faceContext.strokeStyle = '#000000';
  faceContext.lineWidth = 12;
  faceContext.lineCap = 'round';
  faceContext.beginPath();
  faceContext.arc(128, 130, 50, 0.25 * Math.PI, 0.75 * Math.PI, false);
  faceContext.stroke();
  faceTexture.update(false);
  faceTexture.hasAlpha = true;
  materials.face.diffuseTexture = faceTexture;
  materials.face.opacityTexture = faceTexture;
  materials.face.useAlphaFromDiffuseTexture = true;

  const face = BABYLON.MeshBuilder.CreatePlane('face', { size: 1.2 }, scene);
  face.position.set(0, headHeightOffset, 0.631);
  face.rotation.z = Math.PI;
  face.parent = player;
  face.material = materials.face;
  face.isPickable = false;

  function createLimb(name, x, y, material, collidable) {
    const pivot = new BABYLON.TransformNode(`${name}Pivot`, scene);
    pivot.position.set(x, y, 0);
    pivot.parent = player;
    const limb = BABYLON.MeshBuilder.CreateBox(name, {
      width: 1,
      height: 2,
      depth: 1
    }, scene);
    limb.position.y = -1;
    limb.parent = pivot;
    limb.material = material;
    limb.checkCollisions = collidable;
    limb.receiveShadows = true;
    shadowGenerator.addShadowCaster(limb);
    return pivot;
  }

  const leftArm = createLimb('leftArm', -1.5, 4, materials.skin, false);
  const rightArm = createLimb('rightArm', 1.5, 4, materials.skin, false);
  const leftLeg = createLimb('leftLeg', -0.5, 2, materials.legs, true);
  const rightLeg = createLimb('rightLeg', 0.5, 2, materials.legs, true);

  const groundY = 0;
  player.position.set(0, groundY, 0);
  const playerLocalHalfWidth = 1;
  const playerLocalHalfDepth = 1.5;
  const playerHeight = headHeightOffset + 0.625;
  const collisionEpsilon = 0.0001;

  function getPlayerHalfExtents() {
    const yawCos = Math.abs(Math.cos(player.rotation.y));
    const yawSin = Math.abs(Math.sin(player.rotation.y));
    return {
      halfWidth: yawCos * playerLocalHalfWidth + yawSin * playerLocalHalfDepth,
      halfDepth: yawSin * playerLocalHalfWidth + yawCos * playerLocalHalfDepth
    };
  }

  function getWorldBounds(mesh) {
    mesh.computeWorldMatrix(true);
    const bounds = mesh.getBoundingInfo().boundingBox;
    return {
      minX: bounds.minimumWorld.x,
      maxX: bounds.maximumWorld.x,
      minY: bounds.minimumWorld.y,
      maxY: bounds.maximumWorld.y,
      minZ: bounds.minimumWorld.z,
      maxZ: bounds.maximumWorld.z
    };
  }

  function overlapsPlayerHeight(bounds, y) {
    return y < bounds.maxY - collisionEpsilon &&
      y + playerHeight > bounds.minY + collisionEpsilon;
  }

  function movePlayerHorizontally(deltaX, deltaZ) {
    const { halfWidth, halfDepth } = getPlayerHalfExtents();
    const startX = player.position.x;
    const startZ = player.position.z;
    let nextX = startX + deltaX;
    for (const mesh of collidableWorldMeshes) {
      const bounds = getWorldBounds(mesh);
      if (!overlapsPlayerHeight(bounds, player.position.y) ||
          player.position.z + halfDepth <= bounds.minZ ||
          player.position.z - halfDepth >= bounds.maxZ) {
        continue;
      }
      if (deltaX > 0 &&
          startX + halfWidth <= bounds.minX + collisionEpsilon &&
          nextX + halfWidth > bounds.minX) {
        nextX = Math.min(nextX, bounds.minX - halfWidth);
      } else if (deltaX < 0 &&
          startX - halfWidth >= bounds.maxX - collisionEpsilon &&
          nextX - halfWidth < bounds.maxX) {
        nextX = Math.max(nextX, bounds.maxX + halfWidth);
      }
    }
    player.position.x = nextX;

    let nextZ = startZ + deltaZ;
    for (const mesh of collidableWorldMeshes) {
      const bounds = getWorldBounds(mesh);
      if (!overlapsPlayerHeight(bounds, player.position.y) ||
          player.position.x + halfWidth <= bounds.minX ||
          player.position.x - halfWidth >= bounds.maxX) {
        continue;
      }
      if (deltaZ > 0 &&
          startZ + halfDepth <= bounds.minZ + collisionEpsilon &&
          nextZ + halfDepth > bounds.minZ) {
        nextZ = Math.min(nextZ, bounds.minZ - halfDepth);
      } else if (deltaZ < 0 &&
          startZ - halfDepth >= bounds.maxZ - collisionEpsilon &&
          nextZ - halfDepth < bounds.maxZ) {
        nextZ = Math.max(nextZ, bounds.maxZ + halfDepth);
      }
    }
    player.position.z = nextZ;

    return {
      movedX: nextX - startX,
      movedZ: nextZ - startZ
    };
  }

  function hasSupportAt(x, y, z) {
    const { halfWidth, halfDepth } = getPlayerHalfExtents();
    const halfPlatform = baseplateSize / 2;
    if (Math.abs(x) <= halfPlatform && Math.abs(z) <= halfPlatform &&
        Math.abs(y - groundY) <= 0.05) {
      return true;
    }
    return collidableWorldMeshes.some((mesh) => {
      const bounds = getWorldBounds(mesh);
      return Math.abs(y - bounds.maxY) <= 0.05 &&
        x + halfWidth > bounds.minX &&
        x - halfWidth < bounds.maxX &&
        z + halfDepth > bounds.minZ &&
        z - halfDepth < bounds.maxZ;
    });
  }

  function resolvePlayerVerticalMotion(previousY, nextY) {
    const { halfWidth, halfDepth } = getPlayerHalfExtents();
    const halfPlatform = baseplateSize / 2;
    const isOverPlatform =
      Math.abs(player.position.x) <= halfPlatform &&
      Math.abs(player.position.z) <= halfPlatform;
    let resolvedY = nextY;
    let landed = false;

    if (nextY < previousY && isOverPlatform &&
        previousY >= groundY - collisionEpsilon && nextY <= groundY) {
      resolvedY = groundY;
      landed = true;
    }

    for (const mesh of collidableWorldMeshes) {
      const bounds = getWorldBounds(mesh);
      const overlapsHorizontally =
        player.position.x + halfWidth > bounds.minX &&
        player.position.x - halfWidth < bounds.maxX &&
        player.position.z + halfDepth > bounds.minZ &&
        player.position.z - halfDepth < bounds.maxZ;
      if (!overlapsHorizontally) {
        continue;
      }

      if (nextY < previousY &&
          previousY >= bounds.maxY - collisionEpsilon &&
          nextY <= bounds.maxY) {
        if (!landed || bounds.maxY > resolvedY) {
          resolvedY = bounds.maxY;
          landed = true;
        }
      } else if (nextY > previousY &&
          previousY + playerHeight <= bounds.minY + collisionEpsilon &&
          nextY + playerHeight > bounds.minY) {
        resolvedY = bounds.minY - playerHeight;
        landed = false;
        velocityY = 0;
      }
    }

    return { y: resolvedY, landed };
  }

  const keys = Object.create(null);
  window.addEventListener('keydown', (event) => {
    keys[event.key.toLowerCase()] = true;
    if (event.key.startsWith('Arrow') || event.code === 'Space') {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys[event.key.toLowerCase()] = false;
  });
  window.addEventListener('blur', () => {
    Object.keys(keys).forEach((key) => { keys[key] = false; });
  });

  let velocityX = 0;
  let velocityZ = 0;
  let velocityY = 0;
  const jumpLaunchSpeed = gameConfig.jump.jumpPower;
  let isJumping = false;
  let isGrounded = true;
  let animTime = 0;

  function respawnPlayer() {
    player.position.set(0, groundY, 0);
    velocityX = 0;
    velocityZ = 0;
    velocityY = 0;
    isJumping = false;
    isGrounded = true;
    player.rotation.y = 0;
    player.rotation.z = 0;
  }

  let isDragging = false;
  let previousMousePosition = { x: 0, y: 0 };
  let cameraAngleX = 0;
  let cameraAngleY = Math.PI / 8;
  let cameraDistance = gameConfig.camera.distance;

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 2) return;
    isDragging = true;
    previousMousePosition = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', () => { isDragging = false; });
  canvas.addEventListener('pointercancel', () => { isDragging = false; });
  canvas.addEventListener('pointermove', (event) => {
    if (!isDragging) return;
    const deltaX = event.clientX - previousMousePosition.x;
    const deltaY = event.clientY - previousMousePosition.y;
    cameraAngleX += deltaX * gameConfig.camera.mouseSensitivity;
    cameraAngleY += deltaY * gameConfig.camera.mouseSensitivity;
    cameraAngleY = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, cameraAngleY));
    previousMousePosition = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('wheel', (event) => {
    cameraDistance = Math.max(
      gameConfig.camera.minimumDistance,
      Math.min(
        gameConfig.camera.maximumDistance,
        cameraDistance + event.deltaY * 0.01
      )
    );
  }, { passive: true });

  const fpsElement = document.getElementById('fps-counter');
  let frameCount = 0;
  let fpsLastTime = performance.now();
  function updateFPS() {
    frameCount++;
    const now = performance.now();
    if (now - fpsLastTime >= 1000) {
      fpsElement.textContent = `FPS: ${frameCount}`;
      frameCount = 0;
      fpsLastTime = now;
    }
  }

  function updateCamera() {
    const target = new BABYLON.Vector3(
      player.position.x,
      player.position.y + headHeightOffset * playerScale,
      player.position.z
    );
    const offset = new BABYLON.Vector3(
      cameraDistance * Math.sin(cameraAngleX) * Math.cos(cameraAngleY),
      cameraDistance * Math.sin(cameraAngleY),
      cameraDistance * Math.cos(cameraAngleX) * Math.cos(cameraAngleY)
    );
    const desiredDistance = offset.length();
    offset.normalize();

    const ray = new BABYLON.Ray(target, offset, desiredDistance);
    const hit = scene.pickWithRay(ray, (mesh) => mesh === ground, false);
    const safeDistance = hit && hit.hit
      ? Math.max(hit.distance - gameConfig.camera.collisionPadding, 0.5)
      : desiredDistance;
    camera.position.copyFrom(target.add(offset.scale(safeDistance)));
    camera.setTarget(new BABYLON.Vector3(
      player.position.x,
      player.position.y + headHeightOffset * playerScale,
      player.position.z
    ));
  }

  updateCamera();
  let previousFrameTime = performance.now();
  engine.runRenderLoop(() => {
    const now = performance.now();
    if (gameConfig.fpsCap > 0 &&
        now - previousFrameTime < 1000 / gameConfig.fpsCap) return;
    const deltaSeconds = Math.min((now - previousFrameTime) / 1000, 0.1);
    const frameScale = deltaSeconds * 60;
    previousFrameTime = now;
    updateFPS();
    updateCamera();

    const forwardX = player.position.x - camera.position.x;
    const forwardZ = player.position.z - camera.position.z;
    const forwardLength = Math.hypot(forwardX, forwardZ) || 1;
    const normalizedForwardX = forwardX / forwardLength;
    const normalizedForwardZ = forwardZ / forwardLength;
    const rightX = normalizedForwardZ;
    const rightZ = -normalizedForwardX;
    let moveDirX = 0;
    let moveDirZ = 0;

    if (keys.w || keys.arrowup) {
      moveDirX += normalizedForwardX;
      moveDirZ += normalizedForwardZ;
    }
    if (keys.s || keys.arrowdown) {
      moveDirX -= normalizedForwardX;
      moveDirZ -= normalizedForwardZ;
    }
    if (keys.a || keys.arrowleft) {
      moveDirX -= rightX;
      moveDirZ -= rightZ;
    }
    if (keys.d || keys.arrowright) {
      moveDirX += rightX;
      moveDirZ += rightZ;
    }

    const inputLength = Math.hypot(moveDirX, moveDirZ);
    if (inputLength > 0) {
      moveDirX /= inputLength;
      moveDirZ /= inputLength;
      if (isGrounded) {
        const targetVelocityX = moveDirX * gameConfig.movement.walkSpeed;
        const targetVelocityZ = moveDirZ * gameConfig.movement.walkSpeed;
        const differenceX = targetVelocityX - velocityX;
        const differenceZ = targetVelocityZ - velocityZ;
        const difference = Math.hypot(differenceX, differenceZ);
        const maxChange = gameConfig.movement.groundAcceleration * frameScale;
        if (difference <= maxChange) {
          velocityX = targetVelocityX;
          velocityZ = targetVelocityZ;
        } else {
          velocityX += differenceX / difference * maxChange;
          velocityZ += differenceZ / difference * maxChange;
        }
      } else {
        const airSpeed = gameConfig.movement.walkSpeed *
          gameConfig.movement.airSpeedRatio;
        const targetVelocityX = moveDirX * airSpeed;
        const targetVelocityZ = moveDirZ * airSpeed;
        const differenceX = targetVelocityX - velocityX;
        const differenceZ = targetVelocityZ - velocityZ;
        const difference = Math.hypot(differenceX, differenceZ);
        const maxChange = gameConfig.movement.airAcceleration * frameScale;
        if (difference <= maxChange) {
          velocityX = targetVelocityX;
          velocityZ = targetVelocityZ;
        } else {
          velocityX += differenceX / difference * maxChange;
          velocityZ += differenceZ / difference * maxChange;
        }
      }
    }

    let currentSpeed = Math.hypot(velocityX, velocityZ);
    const speedLimit = gameConfig.movement.walkSpeed *
      (isGrounded ? 1 : gameConfig.movement.airSpeedRatio);
    if (currentSpeed > speedLimit) {
      velocityX = velocityX / currentSpeed * speedLimit;
      velocityZ = velocityZ / currentSpeed * speedLimit;
      currentSpeed = speedLimit;
    }

    const requestedDeltaX = velocityX * frameScale;
    const requestedDeltaZ = velocityZ * frameScale;
    const actualMovement = movePlayerHorizontally(requestedDeltaX, requestedDeltaZ);
    if (Math.abs(actualMovement.movedX - requestedDeltaX) > collisionEpsilon) {
      velocityX = 0;
    }
    if (Math.abs(actualMovement.movedZ - requestedDeltaZ) > collisionEpsilon) {
      velocityZ = 0;
    }
    currentSpeed = Math.hypot(velocityX, velocityZ);
    const distanceMoved = Math.hypot(actualMovement.movedX, actualMovement.movedZ);

    if (currentSpeed > 0.01) {
      player.rotation.y = Math.atan2(velocityX, velocityZ);
    }

    if (inputLength === 0) {
      const friction = isGrounded
        ? gameConfig.movement.friction
        : gameConfig.movement.airFriction;
      const frictionFactor = friction ** frameScale;
      velocityX *= frictionFactor;
      velocityZ *= frictionFactor;
    }

    const hasSupport = hasSupportAt(
      player.position.x,
      player.position.y,
      player.position.z
    );
    const jumpPressed = keys[' '] || keys.spacebar;

    if (isGrounded && !hasSupport) {
      isGrounded = false;
      isJumping = false;
    }
    if (jumpPressed && isGrounded && !isJumping) {
      isJumping = true;
      isGrounded = false;
      velocityY = jumpLaunchSpeed;
      const airSpeed = gameConfig.movement.walkSpeed *
        gameConfig.movement.airSpeedRatio;
      const takeoffSpeed = Math.hypot(velocityX, velocityZ);
      if (takeoffSpeed > airSpeed) {
        velocityX = velocityX / takeoffSpeed * airSpeed;
        velocityZ = velocityZ / takeoffSpeed * airSpeed;
      }
    }
    if (!isGrounded) {
      const previousY = player.position.y;
      const nextY = previousY + velocityY * deltaSeconds -
        0.5 * gameConfig.jump.gravity * deltaSeconds * deltaSeconds;
      velocityY -= gameConfig.jump.gravity * deltaSeconds;
      const verticalResult = resolvePlayerVerticalMotion(previousY, nextY);
      player.position.y = verticalResult.y;
      if (verticalResult.landed && velocityY < 0) {
        velocityY = 0;
        isGrounded = true;
        isJumping = false;
      }
    }

    if (isGrounded) {
      player.rotation.z = 0;
      leftArm.rotation.z = 0;
      rightArm.rotation.z = 0;
      if (distanceMoved > 0.001) {
        animTime += distanceMoved * Math.PI / gameConfig.movement.stepLength;
        const gaitStrength = Math.min(1, currentSpeed / gameConfig.movement.walkSpeed);
        const swing = Math.sin(animTime) * 0.55 * gaitStrength;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing;
        rightArm.rotation.x = swing;
      } else {
        leftLeg.rotation.x *= 0.92;
        rightLeg.rotation.x *= 0.92;
        leftArm.rotation.x *= 0.92;
        rightArm.rotation.x *= 0.92;
      }
    } else {
      player.rotation.z = 0;
      leftLeg.rotation.x = -0.35;
      rightLeg.rotation.x = 0.55;
      leftArm.rotation.x = -0.45;
      rightArm.rotation.x = -0.45;
      leftArm.rotation.z = -Math.PI;
      rightArm.rotation.z = Math.PI;
    }

    if (player.position.y < -30) {
      respawnPlayer();
    }

    updateCamera();
    scene.render();
  });

  window.addEventListener('resize', () => engine.resize());
}

startGame().catch((error) => {
  console.error('Game startup failed:', error);
  const errorElement = document.getElementById('startup-error');
  const reason = error instanceof Error ? error.message : String(error);
  errorElement.textContent =
    `Game could not start: ${reason}\nServe this folder over HTTP and check config.json and objects.json.`;
  errorElement.hidden = false;
});
