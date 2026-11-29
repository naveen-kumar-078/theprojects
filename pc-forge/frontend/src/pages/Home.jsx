import React from 'react';
import { 
  ShieldCheck, 
  Cpu, 
  Box, 
  BarChart2, 
  Zap, 
  Layers, 
  ArrowRight,
  TrendingUp,
  Sliders
} from 'lucide-react';

export default function Home({ setActivePage, setBuilderPreset, user, setAuthRedirectTarget }) {
  const purposes = [
    { title: 'Extreme Gaming', budget: 120000, desc: 'Ultra settings at 1440p / 4K with high framerates and raytracing.', icon: Zap },
    { title: 'AI/ML & Data Science', budget: 150000, desc: 'Heavy Tensor core horsepower with high VRAM GPU and multi-threaded CPU.', icon: Cpu },
    { title: 'Video Editing & 3D', budget: 100000, desc: 'Optimized timeline scrubbing, rendering cache, and fast NVMe storage.', icon: Sliders },
    { title: 'Value Esports & Work', budget: 55000, desc: 'High 1080p competitive FPS and responsive multitasking on a balanced budget.', icon: TrendingUp },
  ];

  const handleStartBuilder = () => {
    if (!user) {
      if (setAuthRedirectTarget) setAuthRedirectTarget('builder');
      setActivePage('login');
    } else {
      setActivePage('builder');
    }
  };

  const handleSelectPreset = (p) => {
    const workloadNameMap = {
      'Extreme Gaming': 'Gaming',
      'AI/ML & Data Science': 'AI & Machine Learning',
      'Video Editing & 3D': 'Video Editing & Production',
      'Value Esports & Work': 'Gaming'
    };
    if (setBuilderPreset) {
      setBuilderPreset({
        budget: p.budget,
        purpose: workloadNameMap[p.title] || p.title
      });
    }
    if (!user) {
      if (setAuthRedirectTarget) setAuthRedirectTarget('builder');
      setActivePage('login');
    } else {
      setActivePage('builder');
    }
  };

  return (
    <div style={{ paddingBottom: 60 }}>
      {/* Hero Section */}
      <section style={{
        position: 'relative',
        padding: '80px 20px',
        background: 'radial-gradient(circle at 50% 20%, #2a1112 0%, #101010 70%)',
        borderBottom: '1px solid #222',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(215, 25, 32, 0.1)',
            border: '1px solid rgba(215, 25, 32, 0.3)',
            padding: '6px 14px',
            borderRadius: 20,
            marginBottom: 20
          }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#D71920', display: 'inline-block' }}></span>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#FF3038', letterSpacing: '1px', textTransform: 'uppercase' }}>
              Next-Gen 3D Hardware Simulation
            </span>
          </div>

          <h1 style={{
            fontSize: 52,
            fontWeight: 900,
            lineHeight: 1.15,
            letterSpacing: '-1px',
            marginBottom: 20,
            color: '#FFFFFF'
          }}>
            BUILD YOUR DREAM RIG IN <br />
            <span style={{ color: '#D71920', textShadow: '0 0 25px rgba(215, 25, 32, 0.5)' }}>
              REAL-TIME 3D
            </span>
          </h1>

          <p style={{
            fontSize: 18,
            color: '#A8A8A8',
            maxWidth: 680,
            margin: '0 auto 36px auto',
            lineHeight: 1.6
          }}>
            AI-assisted component selection, live physical clearance checks, power headroom calculations, and an interactive 3D studio with tempered-glass cabinet inspection.
          </p>

          <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
            <button
              onClick={handleStartBuilder}
              className="forge-btn-primary"
              style={{ padding: '14px 28px', fontSize: 16 }}
            >
              <Cpu size={20} />
              Start PC Builder
            </button>
            <button
              onClick={() => setActivePage('studio')}
              className="forge-btn-secondary"
              style={{ padding: '14px 28px', fontSize: 16 }}
            >
              <Box size={20} color="#D71920" />
              Launch 3D Studio
            </button>
          </div>
        </div>
      </section>

      {/* Quick Launch Presets */}
      <section className="forge-container" style={{ marginTop: 60 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 25 }}>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 800, color: '#fff' }}>Recommended Presets</h2>
            <p style={{ color: '#888', fontSize: 14 }}>One-click smart builds configured for specific workloads and budgets</p>
          </div>
          <button 
            onClick={() => setActivePage('components')}
            style={{ background: 'transparent', color: '#D71920', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}
          >
            Browse All Hardware <ArrowRight size={16} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
          {purposes.map((p, idx) => {
            const Icon = p.icon;
            return (
              <div
                key={idx}
                style={{
                  backgroundColor: '#191919',
                  border: '1px solid #2a2a2a',
                  borderRadius: 10,
                  padding: 24,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#D71920';
                  e.currentTarget.style.transform = 'translateY(-4px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#2a2a2a';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
                onClick={() => handleSelectPreset(p)}
              >
                <div>
                  <div style={{
                    width: 44,
                    height: 44,
                    borderRadius: 8,
                    backgroundColor: '#222',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16
                  }}>
                    <Icon size={22} color="#D71920" />
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 8 }}>{p.title}</h3>
                  <p style={{ fontSize: 13, color: '#888', lineHeight: 1.5, marginBottom: 16 }}>{p.desc}</p>
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#fff', marginBottom: 12 }}>
                    ₹{p.budget.toLocaleString('en-IN')} <span style={{ fontSize: 12, color: '#888', fontWeight: 400 }}>target budget</span>
                  </div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    color: '#FF3038',
                    fontSize: 13,
                    fontWeight: 600
                  }}>
                    Load preset <ArrowRight size={14} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Feature highlights */}
      <section className="forge-container" style={{ marginTop: 70 }}>
        <div style={{
          backgroundColor: '#191919',
          border: '1px solid #2a2a2a',
          borderRadius: 12,
          padding: '40px 30px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 30
        }}>
          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ color: '#D71920' }}><ShieldCheck size={32} /></div>
            <div>
              <h4 style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 6 }}>100% Guaranteed Socket Fit</h4>
              <p style={{ fontSize: 13, color: '#888', lineHeight: 1.5 }}>
                Our deep rule engine continuously verifies AM5/AM4/LGA1700 sockets, DDR4/DDR5 channels, and cooler brackets.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ color: '#D71920' }}><Box size={32} /></div>
            <div>
              <h4 style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 6 }}>3D Tempered-Glass Visualizer</h4>
              <p style={{ fontSize: 13, color: '#888', lineHeight: 1.5 }}>
                Full 360-degree interactive chassis examination, animated fan speeds, RGB lighting controls, and transparent side panel toggling.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ color: '#D71920' }}><BarChart2 size={32} /></div>
            <div>
              <h4 style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 6 }}>Workload Performance Index</h4>
              <p style={{ fontSize: 13, color: '#888', lineHeight: 1.5 }}>
                Balanced scoring for Gaming, Programming, 3D Rendering, and Data Science without fabricated benchmark numbers.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
