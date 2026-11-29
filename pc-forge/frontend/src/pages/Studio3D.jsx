import React, { useState, useRef, Suspense, useCallback, Component } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  OrbitControls,
  PerspectiveCamera,
  ContactShadows,
  useProgress
} from '@react-three/drei';
import * as THREE from 'three';
import PCCabinetModel from '../components/PCCabinetModel';
import { FileDown, RotateCw, AlertTriangle, RefreshCw, Eye, Sparkles } from 'lucide-react';

/*
  Smooth camera fly-to controller:
  Smoothly lerps to destination, then releases control to OrbitControls once arrived.
*/
function CameraRig({ target, controlsRef, onArrived }) {
  const { camera } = useThree();
  useFrame(() => {
    if (!target) return;
    
    camera.position.lerp(target.position, 0.08);
    if (controlsRef?.current) {
      controlsRef.current.target.lerp(target.lookAt, 0.08);
      controlsRef.current.update();
    } else {
      camera.lookAt(target.lookAt);
    }

    // When camera is close enough to target, finish fly-to so user can freely orbit without tug-of-war
    if (camera.position.distanceTo(target.position) < 0.02) {
      if (onArrived) onArrived();
    }
  });
  return null;
}

/*
  Error Boundary for 3D Viewport
*/
class ViewportErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('3D Viewport Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          backgroundColor: '#0c0c0e',
          color: '#fff',
          padding: 24,
          textAlign: 'center'
        }}>
          <AlertTriangle size={38} color="#D71920" style={{ marginBottom: 12 }} />
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>3D Model Loading Error</h3>
          <p style={{ fontSize: 13, color: '#888', maxWidth: 420, marginBottom: 16 }}>
            {this.state.error?.message || 'Failed to render the FBX model or hardware textures.'}
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null });
              if (this.props.onRetry) this.props.onRetry();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 18px',
              backgroundColor: '#D71920',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={14} /> Retry Loading
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/*
  High-Tech PC FORGE Loading HUD
*/
function StudioLoaderOverlay() {
  const { active, progress, item } = useProgress();

  if (!active && progress === 100) return null;

  const currentFilename = item ? item.split('/').pop() : 'CUSTOM GAMING PC.fbx';

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      backgroundColor: '#070709',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 50,
      padding: 20,
      backdropFilter: 'blur(10px)'
    }}>
      {/* Brand Badge */}
      <div style={{
        fontSize: 11,
        fontWeight: 900,
        letterSpacing: 3,
        color: '#D71920',
        textTransform: 'uppercase',
        marginBottom: 14
      }}>
        PC FORGE 3D STUDIO
      </div>

      <div style={{
        fontSize: 22,
        fontWeight: 900,
        color: '#ffffff',
        letterSpacing: '-0.3px',
        marginBottom: 8
      }}>
        Loading Custom Gaming Rig
      </div>

      <p style={{
        fontSize: 12.5,
        color: '#777',
        marginBottom: 24,
        textAlign: 'center',
        maxWidth: 380
      }}>
        Initializing FBX geometry & 4K hardware textures...
      </p>

      {/* Progress Bar Container */}
      <div style={{
        width: 'min(360px, 85vw)',
        height: 8,
        backgroundColor: '#18181b',
        borderRadius: 999,
        overflow: 'hidden',
        border: '1px solid #27272a',
        marginBottom: 12
      }}>
        <div style={{
          width: `${Math.min(Math.max(progress, 8), 100)}%`,
          height: '100%',
          backgroundColor: '#D71920',
          boxShadow: '0 0 14px rgba(215, 25, 32, 0.75)',
          borderRadius: 999,
          transition: 'width 0.2s ease-out'
        }} />
      </div>

      {/* Progress Details */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        width: 'min(360px, 85vw)',
        fontSize: 11.5,
        color: '#888',
        fontWeight: 600
      }}>
        <span style={{ maxWidth: '75%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {currentFilename}
        </span>
        <span style={{ color: '#D71920', fontWeight: 800 }}>
          {Math.round(progress)}%
        </span>
      </div>
    </div>
  );
}

export default function Studio3D({
  selectedComponents = {},
  onSelectComponent,
  allComponents = [],
  onExportPdf
}) {
  const [rgbColor, setRgbColor] = useState('#D71920');
  const [openCaseMode, setOpenCaseMode] = useState(false);
  const [fanAnimation, setFanAnimation] = useState(true);
  const [fanSpeed, setFanSpeed] = useState('normal'); // 'slow' | 'normal' | 'fast'
  const [activeKey, setActiveKey] = useState('gpu');
  const [cameraTarget, setCameraTarget] = useState(null);
  const [retryKey, setRetryKey] = useState(0);
  const [isSwapping, setIsSwapping] = useState(false);
  const controlsRef = useRef();

  /*
    Component explorer definitions matching the true case coordinates:
    Glass Window is at negative X (-0.38) and front fans are at +Z (+0.70).
    Therefore, the primary glass viewing camera angle is at negative X and positive Z!
    Looking directly at the components from the glass side ensures the case back/tray never blocks the view.
  */
  const components = [
    {
      num: 1, id: 'gpu', name: 'Graphics Card (GPU)',
      what: 'NVIDIA GeForce RTX 2060 dual-slot GPU accelerating raytracing and 3D shader rendering.',
      how: 'Secured into primary PCIe 16x reinforced slot with rear I/O bracket and dedicated PCIe power.',
      pos: new THREE.Vector3(-1.35, 0.95, -0.25),
      look: new THREE.Vector3(0.09, 0.80, -0.43)
    },
    {
      num: 2, id: 'ram', name: 'Memory (RAM)',
      what: 'Ultra-fast volatile system memory holding active game assets and working buffers.',
      how: 'Dual-channel G.Skill Trident Z DDR4/DDR5 modules installed in primary memory slots.',
      pos: new THREE.Vector3(-1.25, 1.35, 0.15),
      look: new THREE.Vector3(0.21, 1.19, -0.10)
    },
    {
      num: 3, id: 'motherboard', name: 'Motherboard',
      what: 'ASUS ROG Maximus XIII ATX motherboard supplying VRM clean power delivery, PCIe bus, and audio logic.',
      how: 'Mounted directly onto chassis standoffs and powered via 24-pin ATX and dual 8-pin CPU headers.',
      pos: new THREE.Vector3(-1.45, 1.15, -0.20),
      look: new THREE.Vector3(0.21, 0.99, -0.37)
    },
    {
      num: 4, id: 'cooler', name: 'CPU Cooler (AIO Liquid)',
      what: 'Deepcool GamerStorm Castle liquid AIO with infinity-mirror pump head and top 240/360mm radiator.',
      how: 'Pump block clamped over the CPU heat-spreader with dual braided EPDM liquid coolant tubing.',
      pos: new THREE.Vector3(-1.35, 1.45, 0.35),
      look: new THREE.Vector3(0.02, 1.38, 0.14)
    },
    {
      num: 5, id: 'cpu', name: 'Processor (CPU)',
      what: 'Central processing unit handling physics, logic, and draw calls seated beneath the AIO waterblock.',
      how: 'Installed in motherboard socket LGA1700/AM5 with direct high-speed interconnects to RAM and primary PCIe slots.',
      pos: new THREE.Vector3(-1.25, 1.40, 0.25),
      look: new THREE.Vector3(0.02, 1.38, 0.14)
    },
    {
      num: 6, id: 'psu', name: 'Power Supply (PSU)',
      what: 'Corsair CX750M modular power supply transforming mains AC into clean +12V/+5V DC rail voltages.',
      how: 'Housed in the lower isolated basement chamber routing sleeved cables behind the motherboard tray.',
      pos: new THREE.Vector3(-1.35, 0.45, -0.40),
      look: new THREE.Vector3(-0.04, 0.25, -0.52)
    },
    {
      num: 7, id: 'ssd', name: 'Storage (Storage Drive)',
      what: 'Mechanical HDD & high-throughput flash drive for system storage and game libraries.',
      how: 'Fastened inside front chassis drive bays with SATA power and 6Gbps data cables.',
      pos: new THREE.Vector3(-1.25, 0.45, 0.60),
      look: new THREE.Vector3(0.02, 0.25, 0.39)
    },
    {
      num: 8, id: 'case', name: 'Chassis & Fans',
      what: 'Custom dual-chamber tempered glass chassis with positive airflow PWM RGB cooling fans.',
      how: 'Structural steel chassis housing front intake, rear exhaust, and top exhaust fan arrays.',
      pos: new THREE.Vector3(-2.8, 1.6, 2.5),
      look: new THREE.Vector3(0.0, 0.87, 0.0)
    }
  ];

  const activeDef = components.find(c => c.id === activeKey) || components[0];
  const activeProduct = selectedComponents[activeKey];

  const selectComponent = useCallback((key) => {
    setActiveKey(key);
    const def = components.find(c => c.id === key);
    if (def) {
      setCameraTarget({ position: def.pos, lookAt: def.look });
    }
  }, [components]);

  const clearSelection = () => {
    setActiveKey(null);
    setCameraTarget({
      position: new THREE.Vector3(-2.8, 1.6, 2.5),
      lookAt: new THREE.Vector3(0.0, 0.87, 0.0)
    });
  };

  const resetCamera = () => {
    setCameraTarget({
      position: new THREE.Vector3(-2.8, 1.6, 2.5),
      lookAt: new THREE.Vector3(0.0, 0.87, 0.0)
    });
    if (controlsRef.current) {
      controlsRef.current.target.set(0.0, 0.87, 0.0);
    }
  };

  const setCameraPreset = (preset) => {
    const presets = {
      front:    { position: new THREE.Vector3(0, 0.87, 3.5), lookAt: new THREE.Vector3(0, 0.87, 0) },
      side:     { position: new THREE.Vector3(-3.2, 0.87, 0), lookAt: new THREE.Vector3(0, 0.87, 0) },
      interior: { position: new THREE.Vector3(-1.4, 1.1, 0.4), lookAt: new THREE.Vector3(0.1, 0.95, -0.2) },
      angle:    { position: new THREE.Vector3(-2.8, 1.6, 2.5), lookAt: new THREE.Vector3(0, 0.87, 0) },
      top:      { position: new THREE.Vector3(-0.05, 4.0, 0.05), lookAt: new THREE.Vector3(0, 0.87, 0) },
      rear:     { position: new THREE.Vector3(0, 0.87, -3.5), lookAt: new THREE.Vector3(0, 0.87, 0) },
    };
    if (presets[preset]) setCameraTarget(presets[preset]);
  };

  const totalPrice = Object.values(selectedComponents).filter(Boolean).reduce((s, c) => s + Number(c.price || 0), 0);

  return (
    <div style={{
      minHeight: 'calc(100vh - 68px)',
      backgroundColor: '#0a0a0a',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* ─── MAIN BODY (Responsive grid: ~65% canvas, ~35% panel on desktop, stacked on mobile) ─── */}
      <div className="studio-layout">

        {/* ═══════════════════════════════════════════════════════════
            LEFT — 3D VIEWPORT (~65% width on desktop, centered & fully framed)
        ═══════════════════════════════════════════════════════════ */}
        <div className="studio-viewport-col">

          {/* Loading HUD overlay */}
          <StudioLoaderOverlay />

          {/* ─── Instruction pill (top-left) ─── */}
          <div className="studio-pill-instructions">
            <RotateCw size={12} color="#D71920" />
            <span>Click part: Select & Highlight</span>
            <span style={{ color: '#3a3a3a' }}>·</span>
            <span>Orbit: Left-drag</span>
            <span style={{ color: '#3a3a3a' }}>·</span>
            <span>Pan: Right-drag</span>
            <span style={{ color: '#3a3a3a' }}>·</span>
            <span>Zoom: Scroll</span>
          </div>

          {/* ─── Top-right camera controls & Case Mode toggle ─── */}
          <div className="studio-pill-camera">
            {[
              { label: '↺ Reset', action: resetCamera, special: true },
              { label: 'Interior', action: () => setCameraPreset('interior') },
              { label: 'Front', action: () => setCameraPreset('front') },
              { label: 'Side', action: () => setCameraPreset('side') },
              { label: 'Top', action: () => setCameraPreset('top') },
              { label: 'Rear', action: () => setCameraPreset('rear') },
              {
                label: openCaseMode ? '🔲 Glass View' : '🔳 Open Case View',
                action: () => setOpenCaseMode(m => !m),
                special: true
              },
              {
                label: fanAnimation ? '🌀 Fans: ON' : '⏸ Fans: OFF',
                action: () => setFanAnimation(f => !f),
                special: true
              },
            ].map((btn, i) => (
              <button
                key={i}
                onClick={btn.action}
                style={{
                  background: 'transparent',
                  color: btn.special ? '#D71920' : '#aaa',
                  fontSize: 11,
                  fontWeight: btn.special ? 700 : 500,
                  padding: '2px 6px',
                  border: 'none',
                  cursor: 'pointer',
                  borderRight: i < 7 ? '1px solid #333' : 'none',
                  paddingRight: i < 7 ? 8 : 0
                }}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* ─── Bottom-left RGB palette ─── */}
          <div className="studio-pill-rgb">
            <span style={{ fontSize: 10, color: '#666', fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase' }}>RGB</span>
            {[
              '#D71920', '#FF5722', '#FF9800',
              '#00E5FF', '#00E676', '#E040FB', '#FFFFFF'
            ].map(c => (
              <button
                key={c}
                onClick={() => setRgbColor(c)}
                title={c}
                style={{
                  width: 17,
                  height: 17,
                  borderRadius: '50%',
                  backgroundColor: c,
                  border: rgbColor === c ? '2.5px solid #fff' : '1.5px solid #333',
                  transform: rgbColor === c ? 'scale(1.3)' : 'none',
                  cursor: 'pointer',
                  transition: 'transform .15s'
                }}
              />
            ))}
          </div>

          {/* ─── Bottom-left Fan speed pills ─── */}
          {fanAnimation && (
            <div style={{
              position: 'absolute', bottom: 44, left: 12, zIndex: 20,
              display: 'flex', alignItems: 'center', gap: 4,
              backgroundColor: 'rgba(10,10,10,0.72)', borderRadius: 6,
              padding: '4px 8px', border: '1px solid #2a2a2a', backdropFilter: 'blur(6px)'
            }}>
              <span style={{ fontSize: 9.5, color: '#555', fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginRight: 4 }}>Speed</span>
              {[{ label: 'Slow', val: 'slow' }, { label: 'Normal', val: 'normal' }, { label: 'Fast', val: 'fast' }].map(s => (
                <button key={s.val} onClick={() => setFanSpeed(s.val)} style={{
                  padding: '2px 8px', borderRadius: 4, border: 'none', cursor: 'pointer', fontSize: 10.5, fontWeight: 700,
                  backgroundColor: fanSpeed === s.val ? '#D71920' : '#1f1f1f',
                  color: fanSpeed === s.val ? '#fff' : '#888',
                  transition: 'background-color 0.15s'
                }}>{s.label}</button>
              ))}
            </div>
          )}

          {/* ─── THE CANVAS (Proper camera framing to avoid cropping/oversizing) ─── */}
          <ViewportErrorBoundary key={retryKey} onRetry={() => setRetryKey(k => k + 1)}>
            <Canvas
              shadows
              gl={{
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance'
              }}
              style={{ width: '100%', height: '100%', background: '#080808' }}
              onPointerMissed={() => {
                // Clicking empty 3D space clears component selection and restores full view
                clearSelection();
              }}
            >
              {/* Camera: positioned for cinematic three-quarter angle with realistic 44° FOV */}
              <PerspectiveCamera makeDefault position={[-2.8, 1.6, 2.5]} fov={44} near={0.1} far={60} />
              <CameraRig
                target={cameraTarget}
                controlsRef={controlsRef}
                onArrived={() => setCameraTarget(null)}
              />

              {/* ─── PROFESSIONAL STUDIO LIGHTING ─── */}
              {/* Glass side primary key light: illuminates GPU, Motherboard, RAM with crisp highlights */}
              <directionalLight
                position={[-4.5, 4.0, 3.0]}
                intensity={2.8}
                castShadow
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
                shadow-camera-near={0.5}
                shadow-camera-far={16}
                shadow-camera-left={-2.0}
                shadow-camera-right={2.0}
                shadow-camera-top={2.5}
                shadow-camera-bottom={-1.5}
                shadow-bias={-0.0002}
              />
              {/* Top soft overhead light */}
              <directionalLight position={[0, 6.0, 1.0]} intensity={1.6} color="#ffffff" />
              {/* Front intake illumination */}
              <directionalLight position={[-1.5, 2.5, 5.0]} intensity={1.5} color="#dbe5f0" />
              {/* Back rim light to outline chassis edges */}
              <directionalLight position={[3.5, 4.0, -3.0]} intensity={1.2} color="#ffffff" />
              {/* Studio ambient fill */}
              <ambientLight intensity={0.95} color="#e2e8f0" />
              {/* Dynamic RGB glow from inside the case and under chassis */}
              <pointLight position={[0.0, 1.0, -0.1]} intensity={3.5} color={rgbColor} distance={3.8} />
              <pointLight position={[-0.4, 0.4, 0.2]} intensity={2.0} color={rgbColor} distance={2.5} />

              <Suspense fallback={null}>
                <PCCabinetModel
                  selectedComponents={selectedComponents}
                  rgbColor={rgbColor}
                  openCaseMode={openCaseMode}
                  fanAnimation={fanAnimation}
                  fanSpeed={fanSpeed}
                  highlightedPart={activeKey}
                  onComponentClick={(key) => selectComponent(key)}
                />

                {/* Studio floor shadow directly grounded under case feet */}
                <ContactShadows
                  position={[0, 0, 0]}
                  opacity={0.88}
                  scale={4.8}
                  blur={2.2}
                  far={3.0}
                  color="#000000"
                />
              </Suspense>

              {/* Mouse Orbit Controls: Left=Rotate, Right=Pan, Wheel=Zoom */}
              <OrbitControls
                ref={controlsRef}
                enableDamping
                dampingFactor={0.08}
                enablePan={true}
                panSpeed={0.8}
                enableZoom={true}
                minDistance={1.0}
                maxDistance={4.8}
                minPolarAngle={0.05}
                maxPolarAngle={Math.PI / 2 + 0.01}
                target={[0.0, 0.87, 0.0]}
                onStart={() => {
                  // User interacted manually: clear camera fly-to immediately to prevent tug-of-war
                  setCameraTarget(null);
                }}
                mouseButtons={{
                  LEFT: THREE.MOUSE.ROTATE,
                  MIDDLE: THREE.MOUSE.DOLLY,
                  RIGHT: THREE.MOUSE.PAN
                }}
              />
            </Canvas>
          </ViewportErrorBoundary>
        </div>

        {/* ═══════════════════════════════════════════════════════════
            RIGHT — COMPONENT EXPLORER PANEL (~35% width, responsive scrollable)
        ═══════════════════════════════════════════════════════════ */}
        <div className="studio-panel-col">
          {/* ── Section label ── */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 8
          }}>
            <span style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '2.5px',
              color: '#D71920',
              textTransform: 'uppercase'
            }}>
              INSIDE A PC FORGE
            </span>
            <span style={{
              fontSize: 10,
              backgroundColor: openCaseMode ? '#331a1b' : '#1f1f1f',
              color: openCaseMode ? '#ef4444' : '#888',
              border: openCaseMode ? '1px solid #7f1d1d' : '1px solid #333',
              padding: '2px 8px',
              borderRadius: 4,
              fontWeight: 700
            }}>
              {openCaseMode ? 'OPEN CASE MODE' : 'GLASS VIEW'}
            </span>
          </div>

          {/* ── Headline ── */}
          <h1 style={{
            fontSize: 'clamp(24px, 2.6vw, 34px)',
            fontWeight: 900,
            lineHeight: 1.15,
            color: '#ffffff',
            marginBottom: 10,
            letterSpacing: '-0.5px'
          }}>
            Interactive 3D
            <br />
            <span style={{ color: '#FF3038' }}>Hardware Inspection</span>
          </h1>

          <p style={{
            fontSize: 13,
            color: '#777',
            lineHeight: 1.5,
            marginBottom: 18
          }}>
            Click any hardware part in 3D or pick from the list below to focus the camera and highlight the authentic component.
          </p>

          {/* ── Build Total ── */}
          {totalPrice > 0 && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#141416',
              border: '1px solid #27272a',
              borderRadius: 8,
              padding: '12px 16px',
              marginBottom: 16
            }}>
              <div>
                <span style={{ fontSize: 11, color: '#888', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Total Selected Build
                </span>
                <div style={{ fontSize: 10, color: '#71717a' }}>
                  {Object.values(selectedComponents).filter(Boolean).length} components active
                </div>
              </div>
              <span style={{ fontSize: 22, fontWeight: 900, color: '#f4f4f5' }}>
                ₹{totalPrice.toLocaleString('en-IN')}
              </span>
            </div>
          )}

          {/* ── Numbered Component List ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 20 }}>
            {components.map(item => {
              const sel = activeKey === item.id;
              const prod = selectedComponents[item.id];
              return (
                <div
                  key={item.id}
                  onClick={() => selectComponent(item.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    backgroundColor: sel ? '#1c1c20' : '#121214',
                    border: sel ? '1px solid #D71920' : '1px solid #222226',
                    transition: 'all .14s ease'
                  }}
                  onMouseEnter={e => { if (!sel) e.currentTarget.style.backgroundColor = '#18181c'; }}
                  onMouseLeave={e => { if (!sel) e.currentTarget.style.backgroundColor = '#121214'; }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <div style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      backgroundColor: sel ? '#D71920' : '#27272a',
                      border: sel ? 'none' : '1px solid #3f3f46',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 11,
                      fontWeight: 800,
                      color: '#fff',
                      flexShrink: 0
                    }}>
                      {item.num}
                    </div>
                    <div style={{ minWidth: 0, overflow: 'hidden' }}>
                      <div style={{ fontSize: 13, fontWeight: sel ? 700 : 600, color: sel ? '#ffffff' : '#e4e4e7', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                        {item.name}
                      </div>
                      {prod ? (
                        <div style={{ fontSize: 11, color: '#888', marginTop: 1, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                          {prod.brand} · {prod.name}
                        </div>
                      ) : (
                        <div style={{ fontSize: 10.5, color: '#555', fontStyle: 'italic', marginTop: 1 }}>
                          Not configured
                        </div>
                      )}
                    </div>
                  </div>
                  {prod ? (
                    <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 10 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#f4f4f5' }}>
                        ₹{Number(prod.price).toLocaleString('en-IN')}
                      </div>
                      <div style={{ fontSize: 8.5, color: '#22c55e', fontWeight: 700, marginTop: 1, letterSpacing: '0.4px' }}>
                        IN BUILD
                      </div>
                    </div>
                  ) : (
                    sel && (
                      <span style={{ fontSize: 9.5, color: '#D71920', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Sparkles size={11} /> 3D FOCUS
                      </span>
                    )
                  )}
                </div>
              );
            })}
          </div>

          {/* ── Active Component Detail Card ── */}
          {activeDef && (
            <div style={{
              backgroundColor: '#141414',
              border: '1px solid #2e1d1f',
              boxShadow: '0 0 15px rgba(215, 25, 32, 0.12)',
              borderRadius: 10,
              padding: '16px 18px',
              marginBottom: 16
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8, gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <span style={{
                    fontSize: 10,
                    fontWeight: 800,
                    color: '#D71920',
                    textTransform: 'uppercase',
                    letterSpacing: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}>
                    <Eye size={12} /> Slot {activeDef.num} — {activeDef.name}
                  </span>
                  <h3 style={{ fontSize: 15, fontWeight: 800, color: '#fff', marginTop: 3, lineHeight: 1.3, wordBreak: 'break-word' }}>
                    {activeProduct
                      ? `${activeProduct.brand} ${activeProduct.name}`
                      : activeDef.name}
                  </h3>
                </div>
                {activeProduct ? (
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 17, fontWeight: 900, color: '#FF3038' }}>
                      ₹{Number(activeProduct.price).toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: 9.5, color: '#4ade80', fontWeight: 700 }}>
                      ● HIGHLIGHTED IN 3D
                    </div>
                  </div>
                ) : (
                  <div style={{
                    fontSize: 9.5,
                    color: '#FF3038',
                    backgroundColor: 'rgba(215, 25, 32, 0.15)',
                    border: '1px solid rgba(215, 25, 32, 0.3)',
                    padding: '3px 8px',
                    borderRadius: 4,
                    fontWeight: 700
                  }}>
                    ● 3D HIGHLIGHT ACTIVE
                  </div>
                )}
              </div>

              {/* Technical specs of selected product */}
              {activeProduct?.specs && Object.keys(activeProduct.specs).length > 0 && (
                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 6,
                  backgroundColor: '#1a1a1a',
                  borderRadius: 6,
                  padding: '8px 10px',
                  marginBottom: 12
                }}>
                  {Object.entries(activeProduct.specs).map(([k, v]) => (
                    <span key={k} style={{
                      fontSize: 11,
                      color: '#bbb',
                      backgroundColor: '#222',
                      padding: '3px 7px',
                      borderRadius: 4
                    }}>
                      <span style={{ color: '#888' }}>{k.replace(/_/g, ' ')}: </span>{v}
                    </span>
                  ))}
                </div>
              )}

              {/* What it does */}
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 10, color: '#555', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>
                  What it does
                </div>
                <p style={{ fontSize: 12, color: '#a0a0a0', lineHeight: 1.5, margin: 0 }}>
                  {activeDef.what}
                </p>
              </div>

              {/* How it connects */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 10, color: '#555', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>
                  Physical connections
                </div>
                <p style={{ fontSize: 12, color: '#a0a0a0', lineHeight: 1.5, margin: 0 }}>
                  {activeDef.how}
                </p>
              </div>

              {/* Live Component Replacement Selector */}
              {onSelectComponent && (
                <div style={{
                  borderTop: '1px solid #222',
                  paddingTop: 12
                }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 8
                  }}>
                    <span style={{ fontSize: 10.5, fontWeight: 800, color: '#D71920', textTransform: 'uppercase', letterSpacing: 1 }}>
                      Swap Hardware Component
                    </span>
                    <button
                      onClick={() => setIsSwapping(s => !s)}
                      style={{
                        background: 'transparent',
                        border: '1px solid #444',
                        color: '#eee',
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 4,
                        cursor: 'pointer'
                      }}
                    >
                      {isSwapping ? 'Close Catalog' : 'Browse Options'}
                    </button>
                  </div>

                  {isSwapping && (
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      maxHeight: 180,
                      overflowY: 'auto',
                      paddingRight: 4
                    }}>
                      {allComponents
                        .filter(c => c.category === (activeDef.id === 'case' ? 'cabinet' : activeDef.id))
                        .map(item => {
                          const isCurrent = activeProduct?.id === item.id;
                          return (
                            <div
                              key={item.id}
                              onClick={() => {
                                onSelectComponent(item);
                                setIsSwapping(false);
                              }}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '6px 10px',
                                backgroundColor: isCurrent ? '#2a1214' : '#18181a',
                                border: isCurrent ? '1px solid #D71920' : '1px solid #27272a',
                                borderRadius: 6,
                                cursor: 'pointer',
                                transition: 'background-color 0.15s'
                              }}
                            >
                              <div style={{ minWidth: 0, paddingRight: 8 }}>
                                <div style={{ fontSize: 11.5, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {item.brand} {item.name}
                                </div>
                                <div style={{ fontSize: 9.5, color: '#888' }}>
                                  {item.specs?.vram || item.specs?.capacity || item.specs?.speed || item.specs?.socket || ''}
                                </div>
                              </div>
                              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#FF3038' }}>
                                  ₹{Number(item.price).toLocaleString('en-IN')}
                                </div>
                                {isCurrent && (
                                  <div style={{ fontSize: 8.5, color: '#4ade80', fontWeight: 800 }}>ACTIVE</div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      {allComponents.filter(c => c.category === (activeDef.id === 'case' ? 'cabinet' : activeDef.id)).length === 0 && (
                        <div style={{ fontSize: 11, color: '#666', fontStyle: 'italic', padding: '6px 0' }}>
                          No alternative components found in catalog for this category.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── Export PDF ── */}
          <button
            onClick={() => onExportPdf && onExportPdf()}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              width: '100%',
              padding: '11px 0',
              backgroundColor: '#D71920',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              marginTop: 'auto'
            }}
          >
            <FileDown size={15} /> Download Full Spec Report (PDF)
          </button>
        </div>
      </div>
    </div>
  );
}
