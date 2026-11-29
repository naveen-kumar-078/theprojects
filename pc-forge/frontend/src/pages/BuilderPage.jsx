import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { WORKLOAD_DETAILS } from '../data/workloads';
import ComponentDetailsModal from '../components/ComponentDetailsModal';
import { 
  Cpu, 
  Wand2, 
  Trash2, 
  CheckCircle, 
  AlertTriangle, 
  FileDown, 
  Bookmark, 
  Box, 
  Zap, 
  ChevronRight,
  RefreshCw,
  X,
  AlertCircle,
  HelpCircle,
  Layers,
  Sparkles
} from 'lucide-react';

export default function BuilderPage({ 
  selectedComponents, 
  setSelectedComponents, 
  setActivePage,
  builderPreset,
  user
}) {
  // Empty initial budget state - no hardcoded 85000 default
  const [budget, setBudget] = useState('');
  const [purpose, setPurpose] = useState('Gaming');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState(null);
  const [budgetTouched, setBudgetTouched] = useState(false);
  const [showWorkloadReqs, setShowWorkloadReqs] = useState(true);
  const [compatibility, setCompatibility] = useState({ is_compatible: true, issues: [], warnings: [], estimated_tdp: 300, recommended_psu_wattage: 500 });
  const [saveTitle, setSaveTitle] = useState('Custom Forge Rig');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Swap modal states
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [swapCategory, setSwapCategory] = useState(null);
  const [categoryAlternatives, setCategoryAlternatives] = useState([]);
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);

  // Component Details modal state
  const [selectedComponentForDetails, setSelectedComponentForDetails] = useState(null);
  const [selectedCategoryInfoForDetails, setSelectedCategoryInfoForDetails] = useState(null);

  const currentWorkload = WORKLOAD_DETAILS[purpose] || WORKLOAD_DETAILS['Gaming'];
  const isGpuOptional = !currentWorkload.mandatory.some(m => m.includes('GPU'));

  const categories = [
    { id: 'cpu', name: 'CPU Processor', required: true, roleLabel: 'Core Engine' },
    { id: 'motherboard', name: 'Motherboard', required: true, roleLabel: 'Platform' },
    { id: 'ram', name: 'Memory (RAM)', required: true, roleLabel: 'Working Memory' },
    { id: 'gpu', name: 'Graphics Card (GPU)', required: !isGpuOptional, roleLabel: isGpuOptional ? 'Optional Display' : 'Dedicated Compute' },
    { id: 'ssd', name: 'Storage (M.2 NVMe)', required: true, roleLabel: 'Primary Storage' },
    { id: 'psu', name: 'Power Supply Unit', required: true, roleLabel: 'Power Delivery' },
    { id: 'cabinet', name: 'Cabinet Chassis', required: true, roleLabel: 'Chassis' },
    { id: 'cooler', name: 'CPU Cooler', required: true, roleLabel: 'Thermal Cooling' },
    { id: 'monitor', name: 'Monitor (Optional)', required: false, roleLabel: 'Peripheral' },
    { id: 'keyboard', name: 'Keyboard (Optional)', required: false, roleLabel: 'Peripheral' },
    { id: 'mouse', name: 'Mouse (Optional)', required: false, roleLabel: 'Peripheral' },
  ];

  const purposes = Object.keys(WORKLOAD_DETAILS);

  // Apply preset if forwarded from Home
  useEffect(() => {
    if (builderPreset) {
      if (builderPreset.budget) setBudget(builderPreset.budget);
      if (builderPreset.purpose) setPurpose(builderPreset.purpose);
    }
  }, [builderPreset]);

  // Execute recommendation query with supplied or state inputs
  const executeRecommendation = async (targetBudget, targetPurpose) => {
    const numBudget = Number(targetBudget);
    setIsGenerating(true);
    setGenerationError(null);
    try {
      const data = await api.recommendBuild(numBudget, targetPurpose);
      if (data.success === false) {
        setGenerationError(data.error || "No configuration could be generated within this strict budget limit.");
        return;
      }

      // Strict validation: completely replace the core build with the strictly optimized build
      const newSelected = {};
      (data.components || []).forEach(item => {
        newSelected[item.category] = item;
      });

      // Keep optional peripherals if user had already chosen them
      setSelectedComponents(prev => {
        const optionalKept = {};
        ['monitor', 'keyboard', 'mouse'].forEach(opt => {
          if (prev[opt]) optionalKept[opt] = prev[opt];
        });
        return {
          ...newSelected,
          ...optionalKept
        };
      });
    } catch (err) {
      setGenerationError("Failed to reach recommendation engine. Check backend server.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Resume pending AI Generate action after user logs in or registers
  useEffect(() => {
    if (!user) return;

    try {
      const rawPending = sessionStorage.getItem('forge_pending_ai_generate');
      if (rawPending) {
        // Clear immediately to prevent duplicate calls
        sessionStorage.removeItem('forge_pending_ai_generate');
        const pendingData = JSON.parse(rawPending);

        if (pendingData && pendingData.budget) {
          setBudget(pendingData.budget);
          if (pendingData.purpose) setPurpose(pendingData.purpose);

          // Restore any selected optional peripherals/components if saved
          if (pendingData.selectedComponents && Object.keys(pendingData.selectedComponents).length > 0) {
            setSelectedComponents(prev => ({
              ...prev,
              ...pendingData.selectedComponents
            }));
          }

          // Automatically execute the AI Generate action
          executeRecommendation(pendingData.budget, pendingData.purpose || 'Gaming');
        }
      }
    } catch (err) {
      console.error("Error resuming pending AI generate action:", err);
      sessionStorage.removeItem('forge_pending_ai_generate');
    }
  }, [user]);

  // Check compatibility whenever selected components change
  useEffect(() => {
    const ids = Object.values(selectedComponents).filter(Boolean).map(c => c.id);
    if (ids.length > 0) {
      api.checkCompatibility(ids).then(res => {
        setCompatibility(res);
      }).catch(console.error);
    }
  }, [selectedComponents]);

  // Handle AI Auto Recommendation with strict budget enforcement & auth check
  const handleGenerateRecommendation = async () => {
    setBudgetTouched(true);
    setGenerationError(null);

    // Validation Rules
    if (budget === '' || budget === null || budget === undefined) {
      setGenerationError("Please enter your budget limit before generating a specification (e.g. 85000).");
      return;
    }

    const numBudget = Number(budget);
    if (isNaN(numBudget) || numBudget <= 0) {
      setGenerationError("Budget must be a valid positive number greater than zero.");
      return;
    }

    if (numBudget < 25000) {
      setGenerationError("Minimum compatible PC build budget is ₹25,000.");
      return;
    }

    // Check Authentication: If not logged in, preserve inputs in sessionStorage and redirect to login
    if (!user) {
      const pendingPayload = {
        budget: budget,
        purpose: purpose,
        selectedComponents: selectedComponents,
        timestamp: Date.now()
      };
      sessionStorage.setItem('forge_pending_ai_generate', JSON.stringify(pendingPayload));
      setActivePage('login');
      return;
    }

    // If authenticated, generate the build directly
    await executeRecommendation(numBudget, purpose);
  };

  const handleRemoveComponent = (catId) => {
    setSelectedComponents(prev => {
      const updated = { ...prev };
      delete updated[catId];
      return updated;
    });
  };

  const totalCost = Object.values(selectedComponents).reduce(
    (acc, c) => acc + (c ? Number(c.price) : 0), 0
  );

  const numericBudget = budget !== '' && !isNaN(Number(budget)) ? Number(budget) : null;
  const remainingBudget = numericBudget !== null ? numericBudget - totalCost : null;

  // Swap Modal Trigger
  const openSwapModal = async (catId) => {
    setSwapCategory(catId);
    setSwapModalOpen(true);
    setLoadingAlternatives(true);
    try {
      const items = await api.getComponents({ category: catId });
      setCategoryAlternatives(items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAlternatives(false);
    }
  };

  const applySwap = (newItem) => {
    setSelectedComponents(prev => ({
      ...prev,
      [newItem.category]: newItem
    }));
    setSwapModalOpen(false);
  };

  const handleSaveBuild = async () => {
    const ids = Object.values(selectedComponents).filter(Boolean).map(c => c.id);
    if (ids.length === 0) return;
    try {
      await api.saveBuild({
        title: saveTitle || 'Custom Forge Rig',
        purpose: purpose,
        total_price: totalCost,
        component_ids: ids,
        notes: `Estimated System Power: ${compatibility.estimated_tdp}W`
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportPdf = () => {
    const compList = Object.values(selectedComponents).filter(Boolean);
    api.exportPdf({
      title: saveTitle,
      purpose: purpose,
      total_price: totalCost,
      components: compList
    });
  };

  return (
    <div className="forge-container" style={{ padding: '30px 20px 80px 20px' }}>
      {/* Top Builder Control Header */}
      <div style={{
        backgroundColor: '#191919',
        border: '1px solid #2a2a2a',
        borderRadius: 12,
        padding: '24px 28px',
        marginBottom: 30
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 20 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 900, color: '#fff', marginBottom: 4 }}>
              Intelligent PC Forge Configurator
            </h1>
            <p style={{ color: '#888', fontSize: 13 }}>
              Enter strict budget cap, select target workload, and auto-generate guaranteed compatible configurations.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-start' }}>
            {/* Purpose Selector */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <label style={{ fontSize: 11, color: '#a1a1aa', fontWeight: 700, marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                Target Workload
              </label>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                style={{
                  backgroundColor: '#202024',
                  border: '1px solid #333338',
                  color: '#fff',
                  padding: '9px 12px',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  outline: 'none',
                  minWidth: 230
                }}
              >
                {purposes.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            {/* Budget Input */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <label style={{ fontSize: 11, color: '#a1a1aa', fontWeight: 700, marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                Strict Budget Limit (₹)
              </label>
              <input
                type="number"
                step="1000"
                min="0"
                placeholder="Enter your budget"
                value={budget}
                onChange={(e) => {
                  setBudget(e.target.value);
                  setBudgetTouched(true);
                  if (generationError) setGenerationError(null);
                }}
                style={{
                  backgroundColor: '#202024',
                  border: budgetTouched && (budget === '' || Number(budget) <= 0) ? '1px solid #ef4444' : '1px solid #333338',
                  color: '#fff',
                  padding: '9px 12px',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  outline: 'none',
                  width: 170
                }}
              />
              <span style={{ fontSize: 10.5, color: '#71717a', marginTop: 4 }}>
                Example: 85000
              </span>
            </div>

            {/* AI Generator Button */}
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingTop: 20 }}>
              <button
                onClick={handleGenerateRecommendation}
                disabled={isGenerating}
                className="forge-btn-primary"
                style={{ height: 40, padding: '0 18px', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <Wand2 size={16} />
                {isGenerating ? 'Optimizing Build...' : 'Auto-Generate Spec'}
              </button>
            </div>
          </div>
        </div>

        {/* Workload Requirements Card (Expandable/Collapsible) */}
        <div style={{
          marginTop: 20,
          backgroundColor: '#141416',
          border: '1px solid #27272a',
          borderRadius: 8,
          padding: '16px 20px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={16} color="#D71920" />
              <span style={{ fontSize: 12, fontWeight: 800, color: '#f4f4f5', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                Workload Architecture Profile: {currentWorkload.title}
              </span>
            </div>
            <button
              onClick={() => setShowWorkloadReqs(s => !s)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#a1a1aa',
                fontSize: 11,
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              {showWorkloadReqs ? 'Hide Details' : 'Show Details'}
            </button>
          </div>

          <p style={{ fontSize: 12.5, color: '#888', margin: '0 0 12px 0', lineHeight: 1.4 }}>
            {currentWorkload.desc}
          </p>

          {showWorkloadReqs && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 12,
              paddingTop: 12,
              borderTop: '1px solid #222226'
            }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#ef4444', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                  Mandatory Hardware
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {currentWorkload.mandatory.map((m, i) => (
                    <span key={i} style={{ fontSize: 10.5, backgroundColor: '#1e1617', color: '#fca5a5', border: '1px solid #451a1c', padding: '2px 7px', borderRadius: 4 }}>
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                  Target Optimization Specs
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {currentWorkload.recommended.map((r, i) => (
                    <span key={i} style={{ fontSize: 10.5, backgroundColor: '#0f172a', color: '#93c5fd', border: '1px solid #1e3a8a', padding: '2px 7px', borderRadius: 4 }}>
                      {r}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#a1a1aa', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                  Optional Peripherals
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {currentWorkload.optional.map((o, i) => (
                    <span key={i} style={{ fontSize: 10.5, backgroundColor: '#18181b', color: '#a1a1aa', border: '1px solid #27272a', padding: '2px 7px', borderRadius: 4 }}>
                      {o}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Generation Error Alert */}
        {generationError && (
          <div style={{
            marginTop: 16,
            padding: '12px 16px',
            borderRadius: 8,
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            color: '#ef4444',
            fontSize: 13
          }}>
            <AlertCircle size={18} />
            <span>{generationError}</span>
          </div>
        )}

        {/* Budget Metric Trackers */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 16,
          marginTop: 24,
          paddingTop: 20,
          borderTop: '1px solid #282828'
        }}>
          <div style={{
            backgroundColor: '#141416',
            border: '1px solid #26262a',
            borderRadius: 8,
            padding: '14px 18px'
          }}>
            <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>Total Build Price</div>
            <div style={{ fontSize: 24, fontWeight: 900, color: numericBudget !== null && totalCost > numericBudget ? '#ef4444' : '#f4f4f5', marginTop: 4 }}>
              ₹{totalCost.toLocaleString('en-IN')}
            </div>
            {numericBudget !== null && totalCost > numericBudget && (
              <div style={{ fontSize: 10.5, color: '#ef4444', fontWeight: 700, marginTop: 3 }}>
                ⚠️ Exceeds Budget Cap
              </div>
            )}
          </div>

          <div style={{
            backgroundColor: '#141416',
            border: '1px solid #26262a',
            borderRadius: 8,
            padding: '14px 18px'
          }}>
            <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>Strict Budget Cap</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: numericBudget !== null ? '#e4e4e7' : '#71717a', marginTop: 4 }}>
              {numericBudget !== null ? `₹${numericBudget.toLocaleString('en-IN')}` : 'Not Set'}
            </div>
            <div style={{ fontSize: 10.5, color: '#71717a', marginTop: 3 }}>
              {numericBudget !== null ? 'Target allocation' : 'Enter budget above'}
            </div>
          </div>

          <div style={{
            backgroundColor: '#141416',
            border: remainingBudget !== null ? (remainingBudget >= 0 ? '1px solid #1e3a29' : '1px solid #3f1a1d') : '1px solid #26262a',
            borderRadius: 8,
            padding: '14px 18px'
          }}>
            <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>Remaining Budget</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: remainingBudget !== null ? (remainingBudget >= 0 ? '#4ade80' : '#ef4444') : '#71717a', marginTop: 4 }}>
              {remainingBudget !== null ? `₹${remainingBudget.toLocaleString('en-IN')}` : '—'}
            </div>
            <div style={{ fontSize: 10.5, color: remainingBudget !== null ? (remainingBudget >= 0 ? '#4ade80' : '#ef4444') : '#71717a', fontWeight: 600, marginTop: 3 }}>
              {remainingBudget !== null ? (remainingBudget >= 0 ? '✓ Within Strict Cap' : '⚠️ Over Budget Limit') : 'Enter budget to calculate'}
            </div>
          </div>

          <div style={{
            backgroundColor: '#141416',
            border: '1px solid #26262a',
            borderRadius: 8,
            padding: '14px 18px'
          }}>
            <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>System Power Draw</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#f4f4f5', display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Zap size={18} color="#eab308" /> ~{compatibility.estimated_tdp}W
            </div>
            <div style={{ fontSize: 10.5, color: '#71717a', marginTop: 3 }}>
              Rec. PSU: {compatibility.recommended_psu_wattage || 500}W
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Slots, Right Actions & Compatibility */}
      <div className="builder-grid">
        {/* Component Slots */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {categories.map((cat) => {
            const item = selectedComponents[cat.id];
            return (
              <div
                key={cat.id}
                style={{
                  backgroundColor: '#191919',
                  border: item ? '1px solid #2e2e2e' : '1px dashed #333333',
                  borderRadius: 8,
                  padding: '14px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16
                }}
              >
                {/* Category label */}
                <div style={{ minWidth: 170 }}>
                  <div style={{ fontSize: 11, color: '#a1a1aa', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    {cat.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                    <span style={{
                      fontSize: 9.5,
                      fontWeight: 700,
                      color: cat.required ? '#ef4444' : '#38bdf8',
                      backgroundColor: cat.required ? 'rgba(239, 68, 68, 0.1)' : 'rgba(56, 189, 248, 0.1)',
                      border: cat.required ? '1px solid rgba(239, 68, 68, 0.25)' : '1px solid rgba(56, 189, 248, 0.25)',
                      padding: '1px 5px',
                      borderRadius: 3
                    }}>
                      {cat.required ? 'MANDATORY' : 'OPTIONAL'}
                    </span>
                    <span style={{ fontSize: 10, color: '#71717a' }}>{cat.roleLabel}</span>
                  </div>
                </div>

                {/* Selected Component Info (Clickable for details modal) */}
                <div 
                  style={{ 
                    flexGrow: 1, 
                    cursor: item ? 'pointer' : 'default',
                    transition: 'all 0.15s ease',
                    padding: '4px 8px',
                    borderRadius: 6
                  }}
                  onClick={() => {
                    if (item) {
                      setSelectedComponentForDetails(item);
                      setSelectedCategoryInfoForDetails(cat);
                    }
                  }}
                  title={item ? "Click to view full component specifications & compatibility dossier" : ""}
                >
                  {item ? (
                    <div>
                      <div style={{ fontSize: 14.5, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ textDecoration: 'underline', textDecorationColor: '#444', textUnderlineOffset: 3 }}>
                          {item.brand} {item.name}
                        </span>
                        {item.workload_role && (
                          <span style={{ fontSize: 9.5, color: '#a1a1aa', backgroundColor: '#202024', padding: '1px 6px', borderRadius: 4, border: '1px solid #333' }}>
                            {item.workload_role}
                          </span>
                        )}
                        <span style={{ fontSize: 10, color: '#D71920', fontWeight: 600 }}>• View Dossier</span>
                      </div>
                      <div style={{ fontSize: 11.5, color: '#888', marginTop: 2 }}>
                        {Object.entries(item.specs || {}).slice(0, 2).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join('  |  ')}
                      </div>
                      {item.workload_reason && (
                        <div style={{ fontSize: 10.5, color: '#6ee7b7', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Sparkles size={11} /> {item.workload_reason}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize: 13, color: '#555', fontStyle: 'italic' }}>
                      No component selected
                    </div>
                  )}
                </div>

                {/* Price */}
                <div style={{ minWidth: 100, textAlign: 'right' }}>
                  {item ? (
                    <div style={{ fontSize: 16, fontWeight: 800, color: '#fff' }}>
                      ₹{Number(item.price).toLocaleString('en-IN')}
                    </div>
                  ) : (
                    <span style={{ color: '#444' }}>—</span>
                  )}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    onClick={() => openSwapModal(cat.id)}
                    style={{
                      backgroundColor: item ? '#222' : '#D71920',
                      color: '#fff',
                      border: '1px solid #333',
                      padding: '7px 14px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <RefreshCw size={12} />
                    {item ? 'Swap' : 'Choose'}
                  </button>

                  {item && (
                    <button
                      onClick={() => handleRemoveComponent(cat.id)}
                      title="Remove"
                      style={{
                        backgroundColor: 'transparent',
                        color: '#666',
                        padding: '6px',
                        borderRadius: 6
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.color = '#ef4444'}
                      onMouseLeave={(e) => e.currentTarget.style.color = '#666'}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Sidebar: Compatibility & Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Compatibility Card */}
          <div style={{
            backgroundColor: '#191919',
            border: compatibility.is_compatible ? '1px solid #22c55e40' : '1px solid #ef444450',
            borderRadius: 10,
            padding: 20
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              {compatibility.is_compatible ? (
                <CheckCircle size={22} color="#22c55e" />
              ) : (
                <AlertTriangle size={22} color="#ef4444" />
              )}
              <h3 style={{ fontSize: 16, fontWeight: 800, color: '#fff' }}>
                {compatibility.is_compatible ? 'System Compatible' : 'Compatibility Conflict'}
              </h3>
            </div>

            {/* Error issues */}
            {compatibility.issues && compatibility.issues.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                {compatibility.issues.map((iss, i) => (
                  <div key={i} style={{ fontSize: 12, color: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '8px 10px', borderRadius: 6, marginBottom: 6 }}>
                    • {iss}
                  </div>
                ))}
              </div>
            )}

            {/* Warnings */}
            {compatibility.warnings && compatibility.warnings.length > 0 && (
              <div>
                {compatibility.warnings.map((warn, i) => (
                  <div key={i} style={{ fontSize: 12, color: '#f59e0b', backgroundColor: 'rgba(245, 158, 11, 0.1)', padding: '8px 10px', borderRadius: 6, marginBottom: 6 }}>
                    • {warn}
                  </div>
                ))}
              </div>
            )}

            {compatibility.is_compatible && compatibility.issues.length === 0 && (
              <p style={{ fontSize: 12, color: '#888', lineHeight: 1.4 }}>
                All selected parts match socket interfaces, memory generation, and physical cabinet clearance.
              </p>
            )}
          </div>

          {/* 3D Studio Launcher Card */}
          <div style={{
            backgroundColor: '#191919',
            border: '1px solid #2a2a2a',
            borderRadius: 10,
            padding: 20
          }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Box size={18} color="#D71920" /> 3D Chassis Studio
            </h3>
            <p style={{ fontSize: 12, color: '#888', marginBottom: 16, lineHeight: 1.5 }}>
              Inspect this complete hardware build inside our interactive 3D cabinet.
            </p>
            <button
              onClick={() => setActivePage('studio')}
              className="forge-btn-secondary"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              Open In 3D Studio <ChevronRight size={14} />
            </button>
          </div>

          {/* Save / Export Card */}
          <div style={{
            backgroundColor: '#191919',
            border: '1px solid #2a2a2a',
            borderRadius: 10,
            padding: 20
          }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 14 }}>
              Save & Export Rig
            </h3>

            <input
              type="text"
              placeholder="Name this build..."
              value={saveTitle}
              onChange={(e) => setSaveTitle(e.target.value)}
              style={{
                width: '100%',
                backgroundColor: '#222',
                border: '1px solid #333',
                color: '#fff',
                padding: '10px 12px',
                borderRadius: 6,
                fontSize: 13,
                marginBottom: 12,
                outline: 'none'
              }}
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                onClick={handleSaveBuild}
                className="forge-btn-secondary"
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <Bookmark size={16} /> Save To Profile
              </button>

              <button
                onClick={handleExportPdf}
                className="forge-btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <FileDown size={16} /> Download Spec (PDF)
              </button>
            </div>

            {saveSuccess && (
              <div style={{ marginTop: 12, fontSize: 12, color: '#4ade80', textAlign: 'center' }}>
                Build successfully saved to My Builds!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================
          SWAP COMPONENT MODAL (Smart price preview & budget check)
      ======================================================== */}
      {swapModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(0,0,0,0.8)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000,
          padding: 20
        }}>
          <div style={{
            backgroundColor: '#191919',
            border: '1px solid #333',
            borderRadius: 12,
            width: '100%',
            maxWidth: 700,
            maxHeight: '85vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #2a2a2a',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>
                  Swap {categories.find(c => c.id === swapCategory)?.name}
                </h3>
                <span style={{ fontSize: 12, color: '#888' }}>
                  Current build total: ₹{totalCost.toLocaleString('en-IN')} (Budget: ₹{budget.toLocaleString('en-IN')})
                </span>
              </div>
              <button
                onClick={() => setSwapModalOpen(false)}
                style={{ background: 'transparent', color: '#888', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body: Alternatives List */}
            <div style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {loadingAlternatives ? (
                <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>Loading alternatives...</div>
              ) : categoryAlternatives.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>No alternatives found for this category.</div>
              ) : (
                categoryAlternatives.map(alt => {
                  const currentItem = selectedComponents[swapCategory];
                  const currentItemPrice = currentItem ? Number(currentItem.price) : 0;
                  const newTotal = totalCost - currentItemPrice + Number(alt.price);
                  const isOverBudget = newTotal > budget;
                  const isCurrent = currentItem?.id === alt.id;

                  return (
                    <div
                      key={alt.id}
                      style={{
                        backgroundColor: isCurrent ? '#221f1f' : '#222',
                        border: isCurrent ? '1px solid #D71920' : '1px solid #333',
                        borderRadius: 8,
                        padding: 16,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 16
                      }}
                    >
                      <div style={{ flexGrow: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          <span style={{ fontSize: 11, color: '#D71920', fontWeight: 700 }}>{alt.brand}</span>
                          {isCurrent && <span style={{ fontSize: 10, backgroundColor: '#D71920', color: '#fff', padding: '1px 6px', borderRadius: 3, fontWeight: 700 }}>CURRENT</span>}
                        </div>
                        <h4 style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 4 }}>{alt.name}</h4>
                        <div style={{ fontSize: 12, color: '#888' }}>
                          {Object.entries(alt.specs || {}).slice(0, 2).map(([k, v]) => `${k}: ${v}`).join('  |  ')}
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', minWidth: 140 }}>
                        <div style={{ fontSize: 16, fontWeight: 800, color: '#fff' }}>
                          ₹{Number(alt.price).toLocaleString('en-IN')}
                        </div>
                        <div style={{ fontSize: 11, color: isOverBudget ? '#ef4444' : '#4ade80', fontWeight: 600, marginTop: 2 }}>
                          New Total: ₹{newTotal.toLocaleString('en-IN')}
                        </div>
                        {isOverBudget && (
                          <div style={{ fontSize: 10, color: '#ef4444' }}>
                            (+₹{(newTotal - budget).toLocaleString('en-IN')} over budget)
                          </div>
                        )}
                      </div>

                      <div>
                        <button
                          disabled={isCurrent || isOverBudget}
                          onClick={() => applySwap(alt)}
                          style={{
                            backgroundColor: isCurrent ? '#333' : isOverBudget ? '#2a1617' : '#D71920',
                            color: isOverBudget ? '#ef4444' : '#fff',
                            border: isOverBudget ? '1px solid #7f1d1d' : 'none',
                            padding: '8px 16px',
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: isCurrent || isOverBudget ? 'not-allowed' : 'pointer',
                            opacity: isCurrent ? 0.6 : 1
                          }}
                        >
                          {isCurrent ? 'Selected' : isOverBudget ? 'Exceeds Budget' : 'Choose'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Component Technical Dossier Modal */}
      {selectedComponentForDetails && (
        <ComponentDetailsModal
          component={selectedComponentForDetails}
          categoryInfo={selectedCategoryInfoForDetails}
          workload={purpose}
          selectedComponents={selectedComponents}
          compatibility={compatibility}
          onClose={() => {
            setSelectedComponentForDetails(null);
            setSelectedCategoryInfoForDetails(null);
          }}
        />
      )}
    </div>
  );
}
