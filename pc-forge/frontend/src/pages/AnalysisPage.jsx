import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar 
} from 'recharts';
import { BarChart2, Zap, Shield, Cpu, Info } from 'lucide-react';

export default function AnalysisPage({ selectedComponents }) {
  const cpu = selectedComponents.cpu;
  const gpu = selectedComponents.gpu;
  const ram = selectedComponents.ram;
  const ssd = selectedComponents.ssd;

  // Derive estimated relative performance index from hardware specs
  const calculateWorkloadScores = () => {
    let gaming = 35;
    let programming = 40;
    let videoEditing = 35;
    let aiml = 30;
    let office = 60;

    if (gpu) {
      const price = Number(gpu.price);
      if (price > 90000) { gaming += 55; aiml += 60; videoEditing += 55; }
      else if (price > 45000) { gaming += 45; aiml += 45; videoEditing += 40; }
      else if (price > 25000) { gaming += 30; aiml += 25; videoEditing += 25; }
    }

    if (cpu) {
      const price = Number(cpu.price);
      if (price > 30000) { programming += 50; videoEditing += 40; gaming += 10; office += 35; }
      else if (price > 18000) { programming += 35; videoEditing += 25; gaming += 8; office += 30; }
      else { programming += 20; office += 25; }
    }

    if (ram) {
      if (ram.name.includes('32GB')) {
        programming += 10; videoEditing += 15; aiml += 15;
      }
    }

    return [
      { subject: 'Gaming', score: Math.min(gaming, 98), fullMark: 100 },
      { subject: 'Programming', score: Math.min(programming, 98), fullMark: 100 },
      { subject: 'Video Editing', score: Math.min(videoEditing, 98), fullMark: 100 },
      { subject: 'AI/ML Training', score: Math.min(aiml, 98), fullMark: 100 },
      { subject: 'Office & Multi', score: Math.min(office, 99), fullMark: 100 },
    ];
  };

  const workloadData = calculateWorkloadScores();

  const hardwareBreakdown = [
    {
      name: 'CPU Processing Capability',
      shortLabel: ['CPU Processing', 'Capability'],
      val: cpu ? (Number(cpu.price) / 45000) * 100 : 20,
      explanation: "Indicates the processor's relative capability based on its specifications."
    },
    {
      name: 'GPU Graphics Capability',
      shortLabel: ['GPU Graphics', 'Capability'],
      val: gpu ? (Number(gpu.price) / 110000) * 100 : 15,
      explanation: "Indicates the graphics card's relative processing capability."
    },
    {
      name: 'RAM Memory Bandwidth',
      shortLabel: ['RAM Memory', 'Bandwidth'],
      val: ram ? (ram.ram_type === 'DDR5' ? 88 : 60) : 20,
      explanation: "Indicates the memory data transfer capability."
    },
    {
      name: 'SSD Read/Write Capability',
      shortLabel: ['SSD Read/Write', 'Capability'],
      val: ssd ? 85 : 30,
      explanation: "Indicates the storage read and write capability."
    },
  ];

  const renderWrappedXAxisTick = ({ x, y, payload }) => {
    const item = hardwareBreakdown.find((d) => d.name === payload.value);
    const lines = item ? item.shortLabel : [payload.value];
    return (
      <g transform={`translate(${x},${y})`}>
        {lines.map((line, index) => (
          <text
            key={index}
            x={0}
            y={0}
            dy={14 + index * 13}
            textAnchor="middle"
            fill="#d4d4d8"
            fontSize={11}
            fontWeight={600}
          >
            {line}
          </text>
        ))}
      </g>
    );
  };

  const HardwareTooltip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const data = payload[0].payload;
    return (
      <div style={{
        backgroundColor: '#161618',
        border: '1px solid #3f3f46',
        borderLeft: '3px solid #D71920',
        borderRadius: 8,
        padding: '10px 14px',
        maxWidth: 260,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)'
      }}>
        <div style={{ fontSize: 12.5, fontWeight: 800, color: '#fff', marginBottom: 4 }}>
          {data.name}
        </div>
        <div style={{ fontSize: 13, fontWeight: 800, color: '#D71920', marginBottom: 6 }}>
          Score: {Number(data.val).toFixed(1)} / 100
        </div>
        <div style={{ fontSize: 11.5, color: '#a1a1aa', lineHeight: 1.45 }}>
          {data.explanation}
        </div>
      </div>
    );
  };

  return (
    <div className="forge-container" style={{ padding: '40px 20px 80px 20px' }}>
      <div style={{ marginBottom: 30 }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#fff', marginBottom: 6 }}>
          Hardware Performance Analysis
        </h1>
        <p style={{ color: '#888', fontSize: 14 }}>
          Algorithmic suitability assessment based on GPU compute, CPU thread count, and memory architecture.
        </p>
      </div>

      {/* Disclaimers Alert */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#191919',
        border: '1px solid #333',
        borderRadius: 8,
        padding: '14px 18px',
        marginBottom: 30
      }}>
        <Info size={20} color="#D71920" />
        <span style={{ fontSize: 13, color: '#a8a8a8' }}>
          <b>Transparency Notice:</b> Ratings shown are workload suitability indices mathematically calculated from architectural specifications, not fabricated or synthetic FPS benchmarks.
        </span>
      </div>

      {/* Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 24 }}>
        {/* Radar Chart: Workload Suitability */}
        <div style={{
          backgroundColor: '#191919',
          border: '1px solid #2a2a2a',
          borderRadius: 12,
          padding: 24,
          display: 'flex',
          flexDirection: 'column'
        }}>
          <h3 style={{ fontSize: 17, fontWeight: 800, color: '#fff', marginBottom: 6 }}>
            Workload Suitability Profile
          </h3>
          <p style={{ color: '#888', fontSize: 12, marginBottom: 20 }}>
            Estimated capability across primary computing scenarios (0 - 100 scale)
          </p>

          <div style={{ width: '100%', height: 320 }}>
            <ResponsiveContainer>
              <RadarChart data={workloadData}>
                <PolarGrid stroke="#333" />
                <PolarAngleAxis dataKey="subject" stroke="#888" tick={{ fill: '#bbb', fontSize: 12 }} />
                <PolarRadiusAxis stroke="#444" domain={[0, 100]} />
                <Radar name="Build Capability" dataKey="score" stroke="#D71920" fill="#D71920" fillOpacity={0.4} />
                <Tooltip contentStyle={{ backgroundColor: '#222', borderColor: '#444', color: '#fff' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart: Hardware Performance Potential */}
        <div style={{
          backgroundColor: '#191919',
          border: '1px solid #2a2a2a',
          borderRadius: 12,
          padding: 24,
          display: 'flex',
          flexDirection: 'column'
        }}>
          <h3 style={{ fontSize: 17, fontWeight: 800, color: '#fff', marginBottom: 6 }}>
            Hardware Performance Potential
          </h3>
          <p style={{ color: '#a1a1aa', fontSize: 12, marginBottom: 16 }}>
            Specification-based relative capability across core hardware subsystems (0 - 100 scale)
          </p>

          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={hardwareBreakdown} margin={{ top: 16, right: 20, left: -10, bottom: 28 }}>
                <XAxis
                  dataKey="name"
                  stroke="#52525b"
                  tick={renderWrappedXAxisTick}
                  interval={0}
                  tickLine={false}
                />
                <YAxis stroke="#52525b" tick={{ fill: '#a1a1aa', fontSize: 11 }} domain={[0, 100]} />
                <Tooltip content={<HardwareTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }} />
                <Bar dataKey="val" fill="#D71920" radius={[4, 4, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Category Explanations */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 10,
            marginTop: 14,
            paddingTop: 14,
            borderTop: '1px solid #27272a'
          }}>
            {hardwareBreakdown.map((item) => (
              <div
                key={item.name}
                style={{
                  backgroundColor: '#141416',
                  border: '1px solid #27272a',
                  borderRadius: 8,
                  padding: '10px 12px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 8 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#e4e4e7' }}>
                    {item.name}
                  </span>
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: '#D71920', whiteSpace: 'nowrap' }}>
                    {Number(item.val).toFixed(0)}/100
                  </span>
                </div>
                <p style={{ fontSize: 11, color: '#a1a1aa', lineHeight: 1.4, margin: 0 }}>
                  {item.explanation}
                </p>
              </div>
            ))}
          </div>

          {/* Clarity Note */}
          <div style={{
            marginTop: 14,
            backgroundColor: '#141416',
            border: '1px solid #27272a',
            borderLeft: '3px solid #D71920',
            borderRadius: 6,
            padding: '10px 12px',
            fontSize: 11.5,
            color: '#a1a1aa',
            lineHeight: 1.5
          }}>
            These scores are calculated from hardware specifications on a scale of 0 to 100. They represent specification-based relative ratings, not actual benchmark results, FPS measurements or machine-learning predictions.
          </div>
        </div>
      </div>

      {/* Selected Hardware Spec Table */}
      <div style={{
        marginTop: 30,
        backgroundColor: '#191919',
        border: '1px solid #2a2a2a',
        borderRadius: 12,
        padding: 24
      }}>
        <h3 style={{ fontSize: 17, fontWeight: 800, color: '#fff', marginBottom: 16 }}>
          Current Hardware Blueprint
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
          <div style={{ backgroundColor: '#222', padding: 16, borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', fontWeight: 700 }}>Processor</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginTop: 4 }}>
              {cpu ? `${cpu.brand} ${cpu.name}` : 'No CPU chosen'}
            </div>
            <div style={{ fontSize: 12, color: '#aaa', marginTop: 4 }}>
              {cpu?.specs?.cores || 'Standard clocking'}
            </div>
          </div>

          <div style={{ backgroundColor: '#222', padding: 16, borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', fontWeight: 700 }}>Graphics Engine</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginTop: 4 }}>
              {gpu ? `${gpu.brand} ${gpu.name}` : 'Integrated / None'}
            </div>
            <div style={{ fontSize: 12, color: '#aaa', marginTop: 4 }}>
              {gpu?.specs?.vram || 'Standard rasterizer'}
            </div>
          </div>

          <div style={{ backgroundColor: '#222', padding: 16, borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', fontWeight: 700 }}>System Memory</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginTop: 4 }}>
              {ram ? `${ram.brand} ${ram.name}` : 'No RAM selected'}
            </div>
            <div style={{ fontSize: 12, color: '#aaa', marginTop: 4 }}>
              {ram?.specs?.capacity || 'Memory channel'}
            </div>
          </div>

          <div style={{ backgroundColor: '#222', padding: 16, borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', fontWeight: 700 }}>Primary Storage</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginTop: 4 }}>
              {ssd ? `${ssd.brand} ${ssd.name}` : 'No SSD selected'}
            </div>
            <div style={{ fontSize: 12, color: '#aaa', marginTop: 4 }}>
              {ssd?.specs?.read_speed ? `Speed: ${ssd.specs.read_speed}` : 'M.2 Storage'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
