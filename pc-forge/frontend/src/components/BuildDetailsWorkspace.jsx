import React, { useState, useEffect, useRef, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, ContactShadows } from '@react-three/drei';
import PCCabinetModel from '../components/PCCabinetModel';
import { WORKLOAD_DETAILS } from '../data/workloads';
import { api } from '../services/api';
import {
  ArrowLeft,
  Box,
  Cpu,
  Layers,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  RefreshCw,
  Save,
  RotateCcw,
  Sliders,
  DollarSign,
  ChevronRight,
  ShieldAlert,
  Zap,
  ArrowUpRight,
  Edit2
} from 'lucide-react';

export default function BuildDetailsWorkspace({
  build,
  onBack,
  setActivePage,
  allComponents = []
}) {
  // Original copy to allow "Restore Original"
  const [originalBuild, setOriginalBuild] = useState(build);
  const [currentBuild, setCurrentBuild] = useState(build);

  // Components mapped by category: { cpu: {...}, gpu: {...}, ... }
  const [componentsMap, setComponentsMap] = useState({});
  const [purpose, setPurpose] = useState(build?.purpose || 'Gaming');
  const [title, setTitle] = useState(build?.title || 'My Rig Blueprint');

  // Budget states
  // Parse user's original budget if stored in notes or fallback to total_price
  const parseOriginalBudget = (b) => {
    if (b?.notes && b.notes.includes('Budget: ₹')) {
      const match = b.notes.match(/Budget: ₹([\d,]+)/);
      if (match && match[1]) {
        return Number(match[1].replace(/,/g, ''));
      }
    }
    return Number(b?.total_price || 0) * 1.1; // realistic reference ceiling
  };

  const [enteredBudget, setEnteredBudget] = useState(parseOriginalBudget(build));

  // Analysis & recommendation data from backend
  const [analysis, setAnalysis] = useState(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);

  // Edit / Upgrade / Comparison state
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'components' | 'analysis' | 'comparison'
  const [isEditing, setIsEditing] = useState(false);
  const [swapCategory, setSwapCategory] = useState(null);
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [categoryAlternatives, setCategoryAlternatives] = useState([]);

  // Saving states
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Fan animations for 3D Viewer
  const [fanSpeed, setFanSpeed] = useState('normal');

  // Initialize componentsMap
  useEffect(() => {
    if (build) {
      setOriginalBuild(build);
      setCurrentBuild(build);
      setTitle(build.title || 'My Rig Blueprint');
      setPurpose(build.purpose || 'Gaming');
      setEnteredBudget(parseOriginalBudget(build));

      const map = {};
      (build.components_detail || []).forEach(c => {
        map[c.category] = c;
      });
      setComponentsMap(map);
    }
  }, [build]);

  // Re-run workload analysis whenever componentsMap or purpose changes
  useEffect(() => {
    const compIds = Object.values(componentsMap).filter(Boolean).map(c => c.id);
    if (compIds.length > 0) {
      setLoadingAnalysis(true);
      api.analyzeBuildWorkload(compIds, purpose, enteredBudget)
        .then(res => {
          setAnalysis(res);
        })
        .catch(console.error)
        .finally(() => setLoadingAnalysis(false));
    }
  }, [componentsMap, purpose, enteredBudget]);

  // Calculate dynamic totals from database prices
  const totalCost = Object.values(componentsMap)
    .filter(Boolean)
    .reduce((acc, c) => acc + Number(c.price || 0), 0);

  const remainingBudget = enteredBudget ? Math.max(0, enteredBudget - totalCost) : 0;
  const budgetUtilization = enteredBudget && enteredBudget > 0
    ? Math.min(100, (totalCost / enteredBudget) * 100).toFixed(1)
    : 100;

  // Swap modal trigger
  const openSwapModal = async (catId) => {
    setSwapCategory(catId);
    setSwapModalOpen(true);
    try {
      const items = await api.getComponents({ category: catId });
      setCategoryAlternatives(items);
    } catch (e) {
      console.error(e);
    }
  };

  const applySwap = (newItem) => {
    setComponentsMap(prev => ({
      ...prev,
      [newItem.category]: newItem
    }));
    setSwapModalOpen(false);
  };

  // Restore original build
  const handleRestoreOriginal = () => {
    if (!originalBuild) return;
    setTitle(originalBuild.title || 'My Rig Blueprint');
    setPurpose(originalBuild.purpose || 'Gaming');
    const map = {};
    (originalBuild.components_detail || []).forEach(c => {
      map[c.category] = c;
    });
    setComponentsMap(map);
    setEnteredBudget(parseOriginalBudget(originalBuild));
  };

  // Save updated build back to Django DB
  const handleSaveUpdatedBuild = async () => {
    setIsSaving(true);
    setSaveError('');
    setSaveSuccess(false);

    const compIds = Object.values(componentsMap).filter(Boolean).map(c => c.id);
    try {
      const res = await api.updateSavedBuild(currentBuild.id, {
        title: title || 'Custom Forge Rig',
        purpose: purpose,
        total_price: totalCost,
        component_ids: compIds,
        notes: `Budget: ₹${Number(enteredBudget || totalCost).toLocaleString('en-IN')}`
      });

      if (res.error) {
        setSaveError(res.error);
      } else {
        setSaveSuccess(true);
        setCurrentBuild(res);
        setOriginalBuild(res);
        setTimeout(() => setSaveSuccess(false), 3500);
      }
    } catch (err) {
      setSaveError('Failed to save updated build.');
    } finally {
      setIsSaving(false);
    }
  };

  // Apply single upgrade recommendation
  const handleApplyUpgrade = async (upgradeItem) => {
    const matchingComp = allComponents.find(c => c.name === upgradeItem.recommended);
    if (matchingComp) {
      setComponentsMap(prev => ({
        ...prev,
        [upgradeItem.category]: matchingComp
      }));
    } else {
      // Fetch directly
      const items = await api.getComponents({ category: upgradeItem.category, search: upgradeItem.recommended });
      if (items && items[0]) {
        setComponentsMap(prev => ({
          ...prev,
          [upgradeItem.category]: items[0]
        }));
      }
    }
  };

  const categories = [
    { id: 'cpu', label: 'CPU Processor' },
    { id: 'gpu', label: 'Graphics Card (GPU)' },
    { id: 'motherboard', label: 'Motherboard' },
    { id: 'ram', label: 'System Memory (RAM)' },
    { id: 'ssd', label: 'Storage Drive (NVMe)' },
    { id: 'psu', label: 'Power Supply (PSU)' },
    { id: 'cabinet', label: 'Cabinet Chassis' },
    { id: 'cooler', label: 'CPU Cooler' },
  ];

  return (
    <div className="forge-container" style={{ padding: '30px 20px 80px 20px', maxWidth: 1400, margin: '0 auto' }}>
      {/* Top Navigation & Status Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 14 }}>
        <button
          onClick={onBack}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            backgroundColor: '#1c1c1f',
            border: '1px solid #2e2e33',
            color: '#d4d4d8',
            padding: '8px 16px',
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          <ArrowLeft size={16} /> Back to My Builds
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {saveSuccess && (
            <span style={{ color: '#4ade80', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={16} /> Saved to Database!
            </span>
          )}
          {saveError && (
            <span style={{ color: '#ef4444', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={16} /> {saveError}
            </span>
          )}
          <button
            onClick={handleRestoreOriginal}
            title="Revert all changes to original saved build"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              backgroundColor: '#202024',
              border: '1px solid #333338',
              color: '#a1a1aa',
              padding: '8px 14px',
              borderRadius: 6,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <RotateCcw size={14} /> Restore Original
          </button>
          <button
            onClick={handleSaveUpdatedBuild}
            disabled={isSaving}
            className="forge-btn-primary"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 18px',
              fontSize: 12.5
            }}
          >
            <Save size={14} /> {isSaving ? 'Saving...' : 'Save Updated Build'}
          </button>
        </div>
      </div>

      {/* Main Workspace Grid: Left 3D Visualizer & Right Interactive Dashboard */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(380px, 1.15fr) minmax(360px, 1fr)', gap: 24, alignItems: 'start' }}>
        
        {/* LEFT COLUMN: 3D Visualization Centerpiece */}
        <div style={{
          backgroundColor: '#141416',
          border: '1px solid #27272a',
          borderRadius: 12,
          padding: 20,
          position: 'sticky',
          top: 90
        }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Box size={18} color="#D71920" /> 3D Hardware Rig Inspection
              </h2>
              <span style={{ fontSize: 12, color: '#71717a' }}>Real FBX chassis and live cooling fan simulation</span>
            </div>
            
            {/* Fan Speed Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#1c1c1f', padding: '3px 6px', borderRadius: 6, border: '1px solid #27272a' }}>
              <span style={{ fontSize: 11, color: '#888', fontWeight: 600 }}>Fans:</span>
              {['slow', 'normal', 'fast'].map(spd => (
                <button
                  key={spd}
                  onClick={() => setFanSpeed(spd)}
                  style={{
                    fontSize: 10.5,
                    textTransform: 'uppercase',
                    fontWeight: 700,
                    padding: '3px 7px',
                    borderRadius: 4,
                    background: fanSpeed === spd ? '#D71920' : 'transparent',
                    color: fanSpeed === spd ? '#fff' : '#888',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  {spd}
                </button>
              ))}
            </div>
          </div>

          {/* Canvas Viewport */}
          <div style={{
            height: 440,
            width: '100%',
            backgroundColor: '#0a0a0c',
            borderRadius: 8,
            overflow: 'hidden',
            border: '1px solid #1f1f23',
            position: 'relative'
          }}>
            <Suspense fallback={
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#888', fontSize: 13 }}>
                Loading 3D Hardware Geometry...
              </div>
            }>
              <Canvas gl={{ antialias: true, alpha: true }}>
                <PerspectiveCamera makeDefault position={[-2.8, 1.6, 2.5]} fov={40} />
                <ambientLight intensity={1.2} />
                <directionalLight position={[5, 8, 5]} intensity={1.5} castShadow />
                <directionalLight position={[-5, 5, -5]} intensity={0.8} />
                <pointLight position={[0, 1.2, 0]} intensity={1.5} color="#D71920" distance={3} />
                
                <PCCabinetModel 
                  fanAnimation={true}
                  fanSpeed={fanSpeed}
                  selectedCategory={null}
                />

                <ContactShadows position={[0, 0, 0]} opacity={0.6} scale={4} blur={2} />
                <OrbitControls enableDamping dampingFactor={0.05} maxPolarAngle={Math.PI / 2 + 0.1} minDistance={1.2} maxDistance={6} />
              </Canvas>
            </Suspense>
          </div>

          {/* Quick Hardware Footprint Badge */}
          <div style={{
            marginTop: 16,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 10,
            textAlign: 'center'
          }}>
            <div style={{ background: '#19191d', border: '1px solid #26262b', borderRadius: 8, padding: '10px 8px' }}>
              <span style={{ fontSize: 10, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Components</span>
              <span style={{ fontSize: 15, fontWeight: 800, color: '#f4f4f5' }}>{Object.values(componentsMap).filter(Boolean).length} / 8</span>
            </div>
            <div style={{ background: '#19191d', border: '1px solid #26262b', borderRadius: 8, padding: '10px 8px' }}>
              <span style={{ fontSize: 10, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Chassis</span>
              <span style={{ fontSize: 14, fontWeight: 800, color: '#f4f4f5' }}>ATX Glass</span>
            </div>
            <div style={{ background: '#19191d', border: '1px solid #26262b', borderRadius: 8, padding: '10px 8px' }}>
              <span style={{ fontSize: 10, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Thermal Draw</span>
              <span style={{ fontSize: 14, fontWeight: 800, color: '#4ade80' }}>~350W</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive Optimization & Budget Workspace */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Build Info & Workload Header */}
          <div style={{
            backgroundColor: '#161618',
            border: '1px solid #27272a',
            borderRadius: 12,
            padding: '24px 26px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14, marginBottom: 18 }}>
              <div>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  style={{
                    fontSize: 22,
                    fontWeight: 900,
                    color: '#fff',
                    backgroundColor: 'transparent',
                    border: 'none',
                    borderBottom: '1px dashed #3f3f46',
                    paddingBottom: 4,
                    outline: 'none',
                    width: '100%',
                    maxWidth: 360
                  }}
                  title="Click to edit build name"
                />
                <span style={{ fontSize: 12, color: '#888', display: 'block', marginTop: 6 }}>
                  Created on {new Date(build.created_at).toLocaleDateString()} • Verified Blueprint
                </span>
              </div>

              {/* Purpose Selector */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 10.5, color: '#a1a1aa', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>
                  Target Workload
                </span>
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  style={{
                    backgroundColor: '#202024',
                    border: '1px solid #333338',
                    color: '#fff',
                    padding: '6px 12px',
                    borderRadius: 6,
                    fontSize: 12.5,
                    fontWeight: 600,
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  {Object.keys(WORKLOAD_DETAILS).map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* FEATURE 2: EXACT BUDGET BREAKDOWN */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: 12,
              backgroundColor: '#111113',
              border: '1px solid #202024',
              borderRadius: 10,
              padding: 16
            }}>
              <div>
                <span style={{ fontSize: 10, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                  Target Budget
                </span>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ color: '#aaa', fontSize: 13, marginRight: 2 }}>₹</span>
                  <input
                    type="number"
                    value={enteredBudget || ''}
                    onChange={(e) => setEnteredBudget(Number(e.target.value))}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#fff',
                      fontSize: 15,
                      fontWeight: 800,
                      width: 90,
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div>
                <span style={{ fontSize: 10, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                  Actual Total Cost
                </span>
                <span style={{ fontSize: 16, fontWeight: 900, color: '#D71920' }}>
                  ₹{Number(totalCost).toLocaleString('en-IN')}
                </span>
              </div>

              <div>
                <span style={{ fontSize: 10, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                  Remaining Budget
                </span>
                <span style={{ fontSize: 15, fontWeight: 800, color: remainingBudget >= 0 ? '#4ade80' : '#ef4444' }}>
                  ₹{Number(remainingBudget).toLocaleString('en-IN')}
                </span>
              </div>

              <div>
                <span style={{ fontSize: 10, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: 3 }}>
                  Utilization
                </span>
                <span style={{ fontSize: 15, fontWeight: 800, color: '#d4d4d8' }}>
                  {budgetUtilization}%
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid #27272a', paddingBottom: 10 }}>
            {[
              { id: 'overview', label: 'Workload Suitability' },
              { id: 'components', label: 'Components & Edit' },
              { id: 'comparison', label: 'Upgrade Path & Comparison' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: activeTab === tab.id ? '#27272a' : 'transparent',
                  color: activeTab === tab.id ? '#fff' : '#888',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: 6,
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  borderBottom: activeTab === tab.id ? '2px solid #D71920' : '2px solid transparent'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: FEATURE 3 & 4: WORKLOAD SUITABILITY & INTELLIGENT BUDGET RECOMMENDATION */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* FEATURE 4: INTELLIGENT BUDGET RECOMMENDATION BANNER */}
              {analysis?.budget_evaluation?.budget_insufficient && (
                <div style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  borderRadius: 10,
                  padding: 18
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <ShieldAlert size={20} color="#ef4444" />
                    <h4 style={{ fontSize: 15, fontWeight: 800, color: '#ef4444' }}>
                      Budget Insufficiency Detected for {purpose}
                    </h4>
                  </div>
                  <p style={{ color: '#d4d4d8', fontSize: 13, lineHeight: 1.5, marginBottom: 12 }}>
                    {analysis.budget_evaluation.explanation}
                  </p>
                  <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ background: '#1c1c1f', padding: '6px 12px', borderRadius: 6, border: '1px solid #333' }}>
                      <span style={{ fontSize: 10, color: '#888', display: 'block' }}>Minimum Feasible Budget</span>
                      <span style={{ fontSize: 14, fontWeight: 800, color: '#4ade80' }}>
                        ₹{Number(analysis.budget_evaluation.recommended_minimum_budget).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div style={{ background: '#1c1c1f', padding: '6px 12px', borderRadius: 6, border: '1px solid #333' }}>
                      <span style={{ fontSize: 10, color: '#888', display: 'block' }}>Recommended Budget Gap</span>
                      <span style={{ fontSize: 14, fontWeight: 800, color: '#ef4444' }}>
                        +₹{Number(analysis.budget_evaluation.budget_diff).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Workload Execution Overview */}
              <div style={{
                backgroundColor: '#161618',
                border: '1px solid #27272a',
                borderRadius: 10,
                padding: 20
              }}>
                <h4 style={{ fontSize: 15, fontWeight: 800, color: '#fff', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <TrendingUp size={16} color="#D71920" /> Suitability for {purpose}
                </h4>
                <p style={{ color: '#a1a1aa', fontSize: 13, lineHeight: 1.5, marginBottom: 16 }}>
                  {analysis?.workload_description}
                </p>

                {/* What this PC can handle */}
                <div style={{ marginBottom: 16 }}>
                  <span style={{ fontSize: 11, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                    Hardware Capability Evaluation
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(analysis?.suitability_items || []).map((item, idx) => (
                      <div key={idx} style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        backgroundColor: '#111113',
                        border: '1px solid #202024',
                        padding: '10px 12px',
                        borderRadius: 6
                      }}>
                        <CheckCircle2 size={16} color="#4ade80" style={{ marginTop: 2, flexShrink: 0 }} />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                            <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{item.component}</span>
                            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#4ade80', background: 'rgba(74, 222, 128, 0.1)', padding: '2px 6px', borderRadius: 4 }}>
                              {item.status}
                            </span>
                          </div>
                          <span style={{ fontSize: 12, color: '#a1a1aa' }}>{item.detail}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Limitations */}
                {analysis?.limitations && analysis.limitations.length > 0 && (
                  <div>
                    <span style={{ fontSize: 11, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                      Potential Hardware Bottlenecks
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {analysis.limitations.map((lim, idx) => (
                        <div key={idx} style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                          backgroundColor: '#1c1515',
                          border: '1px solid #382020',
                          padding: '10px 12px',
                          borderRadius: 6
                        }}>
                          <AlertTriangle size={16} color="#ef4444" style={{ marginTop: 2, flexShrink: 0 }} />
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                              <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{lim.name}</span>
                              <span style={{ fontSize: 10.5, fontWeight: 700, color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', padding: '2px 6px', borderRadius: 4 }}>
                                {lim.severity} Limitation
                              </span>
                            </div>
                            <span style={{ fontSize: 12, color: '#a1a1aa' }}>{lim.reason}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: FEATURE 1 & 5: COMPONENT LIST & EDIT CAPABILITIES */}
          {activeTab === 'components' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 13, color: '#888' }}>
                  Click <b>Replace Component</b> to swap any hardware with compatible catalog inventory.
                </span>
              </div>

              {categories.map(cat => {
                const comp = componentsMap[cat.id];
                return (
                  <div
                    key={cat.id}
                    style={{
                      backgroundColor: '#161618',
                      border: '1px solid #27272a',
                      borderRadius: 8,
                      padding: '12px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{
                        width: 38,
                        height: 38,
                        borderRadius: 6,
                        background: '#202024',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#D71920',
                        fontWeight: 800,
                        fontSize: 12
                      }}>
                        {cat.id.substring(0, 3).toUpperCase()}
                      </div>
                      <div>
                        <span style={{ fontSize: 10, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>
                          {cat.label}
                        </span>
                        <span style={{ fontSize: 14, fontWeight: 700, color: comp ? '#fff' : '#ef4444' }}>
                          {comp ? `${comp.brand} ${comp.name}` : 'Not Installed'}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <span style={{ fontSize: 14, fontWeight: 800, color: '#D71920' }}>
                        {comp ? `₹${Number(comp.price).toLocaleString('en-IN')}` : '₹0'}
                      </span>
                      <button
                        onClick={() => openSwapModal(cat.id)}
                        style={{
                          backgroundColor: '#202024',
                          border: '1px solid #333338',
                          color: '#d4d4d8',
                          padding: '6px 12px',
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5
                        }}
                      >
                        <Edit2 size={12} color="#D71920" /> Replace
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: FEATURE 6: COMPARISON BETWEEN CURRENT BUILD & RECOMMENDED UPGRADES */}
          {activeTab === 'comparison' && (
            <div style={{
              backgroundColor: '#161618',
              border: '1px solid #27272a',
              borderRadius: 10,
              padding: 20
            }}>
              <h4 style={{ fontSize: 16, fontWeight: 800, color: '#fff', marginBottom: 6 }}>
                Recommended Hardware Upgrade Path
              </h4>
              <p style={{ color: '#888', fontSize: 13, marginBottom: 18 }}>
                Side-by-side comparison between your current configuration and targeted hardware enhancements.
              </p>

              {(!analysis?.recommended_upgrades || analysis.recommended_upgrades.length === 0) ? (
                <div style={{ textAlign: 'center', padding: '30px 0', color: '#4ade80' }}>
                  <CheckCircle2 size={32} style={{ margin: '0 auto 10px auto' }} />
                  <p style={{ fontSize: 14, fontWeight: 700 }}>Your PC currently meets or exceeds the core targets for {purpose}!</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {analysis.recommended_upgrades.map((upg, idx) => (
                    <div key={idx} style={{
                      backgroundColor: '#111113',
                      border: '1px solid #202024',
                      borderRadius: 8,
                      padding: 16
                    }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 14, alignItems: 'center', marginBottom: 12 }}>
                        {/* Current Component */}
                        <div style={{ background: '#18181b', padding: '10px 12px', borderRadius: 6, border: '1px solid #27272a' }}>
                          <span style={{ fontSize: 10, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Current Component</span>
                          <span style={{ fontSize: 13, fontWeight: 700, color: '#d4d4d8' }}>{upg.current}</span>
                          <span style={{ fontSize: 12, color: '#888', display: 'block', marginTop: 3 }}>₹{upg.current_price.toLocaleString('en-IN')}</span>
                        </div>

                        <ChevronRight size={18} color="#D71920" />

                        {/* Recommended Upgraded Component */}
                        <div style={{ background: '#1c1515', padding: '10px 12px', borderRadius: 6, border: '1px solid #382020' }}>
                          <span style={{ fontSize: 10, color: '#D71920', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>Recommended Upgrade</span>
                          <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{upg.recommended}</span>
                          <span style={{ fontSize: 12, color: '#4ade80', display: 'block', marginTop: 3 }}>
                            ₹{upg.recommended_price.toLocaleString('en-IN')} (+₹{upg.price_diff.toLocaleString('en-IN')})
                          </span>
                        </div>
                      </div>

                      {/* Upgrade Rationale */}
                      <p style={{ fontSize: 12, color: '#a1a1aa', lineHeight: 1.4, marginBottom: 12 }}>
                        <b>Why this upgrade is recommended:</b> {upg.reason}
                      </p>

                      <button
                        onClick={() => handleApplyUpgrade(upg)}
                        style={{
                          backgroundColor: '#27272a',
                          border: '1px solid #3f3f46',
                          color: '#fff',
                          padding: '6px 14px',
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6
                        }}
                      >
                        <Zap size={13} color="#D71920" /> Apply Upgrade to Current Rig
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      {/* SWAP MODAL */}
      {swapModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000,
          padding: 20
        }}>
          <div style={{
            backgroundColor: '#161618',
            border: '1px solid #27272a',
            borderRadius: 12,
            padding: 24,
            maxWidth: 580,
            width: '100%',
            maxHeight: '80vh',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>
                Select {swapCategory?.toUpperCase()} Replacement
              </h3>
              <button
                onClick={() => setSwapModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#888', cursor: 'pointer', fontSize: 18 }}
              >
                ✕
              </button>
            </div>

            <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {categoryAlternatives.map(alt => (
                <div
                  key={alt.id}
                  onClick={() => applySwap(alt)}
                  style={{
                    backgroundColor: '#1c1c1f',
                    border: '1px solid #2b2b30',
                    borderRadius: 8,
                    padding: '12px 16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = '#D71920'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = '#2b2b30'}
                >
                  <div>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>
                      {alt.brand} {alt.name}
                    </span>
                    <span style={{ fontSize: 12, color: '#888', display: 'block', marginTop: 2 }}>
                      {alt.socket ? `Socket: ${alt.socket} | ` : ''}
                      {alt.wattage ? `Wattage: ${alt.wattage}W` : ''}
                    </span>
                  </div>
                  <span style={{ fontSize: 15, fontWeight: 800, color: '#D71920' }}>
                    ₹{Number(alt.price).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
