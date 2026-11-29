import React, { useMemo, useEffect, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useFBX } from '@react-three/drei';
import * as THREE from 'three';

const MODEL_URL = '/models/pc/CUSTOM%20GAMING%20PC.fbx';

// Pre-encoded texture paths in /models/pc/textures/
const TEXTURE_PATHS = [
  '/models/pc/textures/Backsidertx2060.jpg',
  '/models/pc/textures/PCB-Front.jpg',
  '/models/pc/textures/spinning%20fan.png',
  '/models/pc/textures/RGB_TEXTURE.png',
  '/models/pc/textures/GamerStorm_logo.png',
  '/models/pc/textures/hdd.jpg',
  '/models/pc/textures/ROG_maximus_xiii.jpg',
  '/models/pc/textures/ROGTRANSPARENT.PNG',
  '/models/pc/textures/CORSAIR_PSUSIDE.png',
  '/models/pc/textures/CORSAIR_PSUBACK.png',
  '/models/pc/textures/mobo_pcb.jpg',
  '/models/pc/textures/case%20fan.png',
  '/models/pc/textures/casefanrear.jpg',
  '/models/pc/textures/gskill%20tridentz%20rgb.jpg',
  '/models/pc/textures/deepcool%20aio.png',
];

const TEXTURE_KEYS = [
  'gpuBack',
  'gpuPcb',
  'spinningFan',
  'rgbTexture',
  'gamerStorm',
  'hdd',
  'rogMaximus',
  'rogTransparent',
  'psuSide',
  'psuBack',
  'moboPcb',
  'caseFan',
  'caseFanRear',
  'ram',
  'aio',
];

// Material to texture lookup map
const MAT_TEXTURE_MAP = {
  'Material.071': { key: 'gpuBack', metalness: 0.8, roughness: 0.25 },
  'Material.067': { key: 'gpuPcb', metalness: 0.2, roughness: 0.6 },
  'Material.095': { key: 'spinningFan', metalness: 0.3, roughness: 0.4 },
  'Material.005': { key: 'rgbTexture', isEmissive: true, intensity: 1.2 },
  'GamerStorm_logo': { key: 'gamerStorm', isEmissive: true, transparent: true, alphaTest: 0.1, intensity: 0.9 },
  'Material.007': { key: 'hdd', metalness: 0.6, roughness: 0.35 },
  'Material.001': { key: 'rogMaximus', metalness: 0.65, roughness: 0.3 },
  'Material.027': { key: 'rogMaximus', metalness: 0.65, roughness: 0.3 },
  'ROGTRANSPARENT': { key: 'rogTransparent', isEmissive: true, transparent: true, alphaTest: 0.1, intensity: 1.0 },
  'Material.028': { key: 'psuSide', metalness: 0.3, roughness: 0.5 },
  'Material.029': { key: 'psuBack', metalness: 0.4, roughness: 0.45 },
  'Material.032': { key: 'moboPcb', metalness: 0.15, roughness: 0.65 },
  'Material.040': { key: 'caseFan', isEmissive: true, intensity: 0.8 },
  'Material.043': { key: 'caseFanRear', metalness: 0.25, roughness: 0.45 },
  'Material.044': { key: 'rgbTexture', isEmissive: true, intensity: 1.2 },
  'Material.046': { key: 'ram', metalness: 0.75, roughness: 0.25 },
  'Material.054': { key: 'aio', isEmissive: true, intensity: 0.9 },
};

// Component mesh classifications
const GPU_MESHES = new Set(['Cube101', 'Cube131']);
const RAM_MESHES = new Set(['Cube086', 'Cube074', 'Cube088', 'Cube081', 'Cube072', 'Cube067', 'Cube079', 'Cube065']);
const MOBO_MESHES = new Set([
  'Cube046', 'Cube031', 'Cube024', 'Cube027', 'Cube029', 'Cube023',
  'Cube054', 'Cube025', 'Cube022', 'Cube026', 'Cube028', 'Cube020',
  'Cube042', 'Cube045', 'Cube019', 'Cube030', 'Cube009'
]);
const PSU_MESHES = new Set(['Cube041', 'Cube040']);
const SSD_MESHES = new Set(['Cube008', 'Cube001']);
const CPU_COOLER_CORE = new Set(['GamerStorm_logo', 'ROGTRANSPARENT', 'Cylinder106', 'Cylinder118', 'Cube098']);

function getComponentCategory(meshName) {
  if (GPU_MESHES.has(meshName)) return 'gpu';
  if (RAM_MESHES.has(meshName)) return 'ram';
  if (MOBO_MESHES.has(meshName)) return 'motherboard';
  if (PSU_MESHES.has(meshName)) return 'psu';
  if (SSD_MESHES.has(meshName)) return 'ssd';
  if (CPU_COOLER_CORE.has(meshName) || meshName.startsWith('BezierCurve')) return 'cooler';
  if (meshName === 'Cube154') return 'case';
  return 'case';
}

// Z-axis rotating fans: 3 front intake fans + 1 rear exhaust fan
const Z_FANS = new Set(['Cylinder046', 'Cylinder056', 'Cylinder066', 'Cylinder076']);
// Y-axis rotating fans: 2 top radiator fans
const Y_FANS = new Set(['Cylinder086', 'Cylinder096']);

export default function PCCabinetModel({
  selectedComponents = {},
  rgbColor = '#D71920',
  openCaseMode = false,
  fanAnimation = true,
  fanSpeed = 'normal',
  highlightedPart = null,
  onComponentClick
}) {
  const groupRef = useRef();
  const zFansRef = useRef([]);
  const yFansRef = useRef([]);
  const emissiveMaterialsRef = useRef([]);
  const meshesByCategoryRef = useRef({});
  const materialsBackupRef = useRef(new Map());

  // Load the FBX model through React Three Fiber loader cache
  const rawFbx = useFBX(MODEL_URL);

  // Synchronously load all 15 textures via useLoader so Suspense holds until textures are 100% ready
  const loadedTexturesList = useLoader(THREE.TextureLoader, TEXTURE_PATHS);

  // Map loaded textures to keys
  const textures = useMemo(() => {
    const map = {};
    TEXTURE_KEYS.forEach((key, index) => {
      const tex = loadedTexturesList[index];
      if (tex) {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        map[key] = tex;
      }
    });
    return map;
  }, [loadedTexturesList]);

  // Process and prepare the cloned scene ONCE (never re-clone on glass toggle)
  const scene = useMemo(() => {
    const cloned = rawFbx.clone(true);
    const zFans = [];
    const yFans = [];
    const emissiveMats = [];
    const byCategory = {
      gpu: [],
      motherboard: [],
      ram: [],
      cooler: [],
      psu: [],
      ssd: [],
      case: [],
      cpu: []
    };

    // Remove the huge 1-meter floor slab Cube if present
    const floorCube = cloned.getObjectByName('Cube');
    if (floorCube) {
      floorCube.visible = false;
      floorCube.removeFromParent?.();
    }

    cloned.traverse((child) => {
      if (!child.isMesh) return;

      child.castShadow = true;
      child.receiveShadow = true;

      // Group mesh by component category
      const cat = getComponentCategory(child.name);
      if (byCategory[cat]) byCategory[cat].push(child);
      if (cat === 'cooler' && (child.name === 'GamerStorm_logo' || child.name === 'Cylinder106')) {
        byCategory.cpu.push(child);
      }

      // Track rotating fan blade meshes
      if (Z_FANS.has(child.name)) {
        zFans.push(child);
      } else if (Y_FANS.has(child.name)) {
        yFans.push(child);
      }

      // Convert material(s) to high quality MeshStandardMaterial / MeshPhysicalMaterial
      const oldMaterials = Array.isArray(child.material) ? child.material : [child.material];
      const newMaterials = oldMaterials.map((oldMat) => {
        if (!oldMat) return new THREE.MeshStandardMaterial({ color: '#161616', roughness: 0.4, metalness: 0.8 });

        const matName = oldMat.name || '';
        const texConfig = MAT_TEXTURE_MAP[matName];

        // Tempered glass side panel (Cube154 / Material.003)
        // High-clarity smoked glass: transparent, low opacity, depthWrite=false so internals are NEVER blocked!
        if (child.name === 'Cube154' || matName === 'Material.003') {
          return new THREE.MeshPhysicalMaterial({
            color: new THREE.Color('#222831'),
            roughness: 0.02,
            metalness: 0.05,
            transparent: true,
            opacity: 0.12,
            transmission: 0.90,
            ior: 1.52,
            depthWrite: false, // CRITICAL: Never block internal hardware behind glass!
          });
        }

        // Texture-mapped materials
        if (texConfig && textures[texConfig.key]) {
          const tex = textures[texConfig.key];
          const standardMat = new THREE.MeshStandardMaterial({
            map: tex,
            roughness: texConfig.roughness ?? 0.4,
            metalness: texConfig.metalness ?? 0.5,
            transparent: !!texConfig.transparent,
            alphaTest: texConfig.alphaTest ?? 0.0,
          });

          if (texConfig.isEmissive) {
            standardMat.emissive = new THREE.Color(rgbColor);
            standardMat.emissiveMap = tex;
            standardMat.emissiveIntensity = texConfig.intensity ?? 0.8;
            emissiveMats.push(standardMat);
          }

          return standardMat;
        }

        // Structural materials without textures: realistic dark metals & plastics
        const baseColor = oldMat.color ? oldMat.color.clone() : new THREE.Color('#1a1a1c');
        if (baseColor.r > 0.8 && baseColor.g > 0.8 && baseColor.b > 0.8) {
          baseColor.set('#c8c8cc'); // brushed chrome / silver accent
        } else if (baseColor.r < 0.2 && baseColor.g < 0.2 && baseColor.b < 0.2) {
          baseColor.set('#141416'); // deep anodized charcoal/black
        }

        return new THREE.MeshStandardMaterial({
          color: baseColor,
          roughness: 0.38,
          metalness: 0.82,
        });
      });

      child.material = Array.isArray(child.material) ? newMaterials : newMaterials[0];
    });

    zFansRef.current = zFans;
    yFansRef.current = yFans;
    emissiveMaterialsRef.current = emissiveMats;
    meshesByCategoryRef.current = byCategory;

    return cloned;
  }, [rawFbx, textures]);

  // Smoothly toggle side glass panel visibility:
  // In Open Case View: Cube154 is hidden completely.
  // In Glass View: Cube154 is visible with crystal-clear tempered glass!
  useEffect(() => {
    if (!scene) return;
    const glass = scene.getObjectByName('Cube154');
    if (glass) {
      glass.visible = !openCaseMode;
    }
  }, [scene, openCaseMode]);

  // Update dynamic RGB emissive lighting when user switches palette color
  useEffect(() => {
    const col = new THREE.Color(rgbColor);
    emissiveMaterialsRef.current.forEach((mat) => {
      if (mat && mat.emissive) {
        mat.emissive.copy(col);
      }
    });
  }, [rgbColor]);

  // REAL COMPONENT SELECTION & HIGHLIGHTING
  // Distinct red outline & emissive pulse on selected component meshes
  useEffect(() => {
    const byCategory = meshesByCategoryRef.current;
    if (!byCategory) return;

    const backup = materialsBackupRef.current;

    // Reset previous highlights
    Object.values(byCategory).flat().forEach((mesh) => {
      if (!mesh?.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (backup.has(m)) {
          const original = backup.get(m);
          m.emissive.copy(original.emissive);
          m.emissiveIntensity = original.emissiveIntensity;
          backup.delete(m);
        }
      });
    });

    // Apply bright highlight to currently selected component
    if (highlightedPart && byCategory[highlightedPart]) {
      const highlightColor = new THREE.Color('#D71920');
      byCategory[highlightedPart].forEach((mesh) => {
        if (!mesh?.material) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (!backup.has(m) && m.emissive) {
            backup.set(m, {
              emissive: m.emissive.clone(),
              emissiveIntensity: m.emissiveIntensity || 0,
            });
            m.emissive.copy(highlightColor);
            m.emissiveIntensity = 1.8;
          }
        });
      });
    }
  }, [highlightedPart]);

  // Dispose Three.js resources on unmount
  useEffect(() => {
    return () => {
      Object.values(textures).forEach((tex) => tex?.dispose?.());
      if (scene) {
        scene.traverse((child) => {
          if (child.isMesh) {
            child.geometry?.dispose?.();
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach((m) => m?.dispose?.());
          }
        });
      }
    };
  }, [textures, scene]);

  // REAL ROTATING FANS ANIMATION:
  // - Z-axis fans: Front intake and rear exhaust fan blades rotate around Z
  // - Y-axis fans: Top radiator fan blades rotate around Y
  // - Frame rate clamped to prevent lag spikes
  useFrame((_, dt) => {
    if (!fanAnimation) return;
    const clampedDt = Math.min(dt, 0.05);
    const speedMap = { slow: 4.0, normal: 12.0, fast: 28.0 };
    const speed = speedMap[fanSpeed] ?? 12.0;
    const angle = speed * clampedDt;

    if (zFansRef.current && zFansRef.current.length > 0) {
      zFansRef.current.forEach((fan) => {
        fan.rotation.z += angle;
      });
    }

    if (yFansRef.current && yFansRef.current.length > 0) {
      yFansRef.current.forEach((fan) => {
        fan.rotation.y += angle;
      });
    }
  });

  // Handle pointer clicks directly on 3D hardware components
  const handleClick = (e) => {
    e.stopPropagation();
    let current = e.object;
    while (current && current !== groupRef.current) {
      const category = getComponentCategory(current.name);
      if (category && onComponentClick) {
        onComponentClick(category);
        return;
      }
      current = current.parent;
    }
  };

  const handlePointerOver = (e) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'default';
  };

  // TRUE PC CASE DIMENSIONS & CENTERING (WITHOUT BLENDER FLOOR CUBE):
  // True case size: 225.4mm W, 520.5mm H, 487.2mm D
  // Target height: 1.8 units -> scale = 1.8 / 520.49 = 0.003458
  // Center: X = -854.44, Min Y = -284.14 (grounded at 0), Z = -79.86
  const SCALE = 0.003458;
  const CENTER_X = -854.44;
  const CENTER_Y = 284.14;
  const CENTER_Z = -79.86;

  return (
    <group
      ref={groupRef}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      <group scale={[SCALE, SCALE, SCALE]}>
        <primitive
          object={scene}
          position={[CENTER_X, CENTER_Y, CENTER_Z]}
        />
      </group>
    </group>
  );
}

// Preload the FBX model and textures early
useFBX.preload(MODEL_URL);
TEXTURE_PATHS.forEach((path) => useLoader.preload(THREE.TextureLoader, path));
