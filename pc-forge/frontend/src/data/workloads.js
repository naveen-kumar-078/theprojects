export const WORKLOAD_DETAILS = {
  'Gaming': {
    title: 'Gaming',
    desc: 'High refresh rate & high-resolution gaming. Maximizes dedicated GPU horsepower, single-core CPU speed, and low-latency RAM.',
    mandatory: ['CPU Processor', 'Graphics Card (GPU)', 'Motherboard', 'Memory (RAM)', 'Storage (M.2 NVMe)', 'Power Supply Unit', 'Cabinet Chassis', 'CPU Cooler'],
    recommended: ['High VRAM GPU (8GB+)', '16GB+ Fast DDR4/DDR5 RAM', '1TB NVMe SSD', 'High-Airflow Case'],
    optional: ['Monitor', 'Keyboard', 'Mouse'],
    priorityText: 'Dedicated GPU compute & high single-core CPU boost'
  },
  'Programming & Software Development': {
    title: 'Programming & Software Development',
    desc: 'Fast build & compile times, Docker containers, multi-core processing, large RAM buffer, and high-throughput NVMe storage.',
    mandatory: ['CPU Processor', 'Motherboard', 'Memory (RAM)', 'Storage (M.2 NVMe)', 'Power Supply Unit', 'Cabinet Chassis', 'CPU Cooler'],
    recommended: ['Multi-core CPU (6-14 Cores)', '16GB-32GB RAM for IDEs & VMs', 'High-speed NVMe (compile caching)', 'Dual-Monitor GPU Support'],
    optional: ['Dedicated GPU (Optional)', 'Monitor', 'Keyboard', 'Mouse'],
    priorityText: 'High CPU core count, 16-32GB RAM & NVMe caching'
  },
  'AI & Machine Learning': {
    title: 'AI & Machine Learning',
    desc: 'Local LLM inference, PyTorch/TensorFlow tensor training, CUDA compute acceleration, and extensive GPU VRAM bandwidth.',
    mandatory: ['CPU Processor', 'Graphics Card (GPU)', 'Motherboard', 'Memory (RAM)', 'Storage (M.2 NVMe)', 'Power Supply Unit', 'Cabinet Chassis', 'CPU Cooler'],
    recommended: ['NVIDIA GPU with Tensor Cores (12GB+ VRAM)', '32GB System RAM', 'High-wattage Gold PSU (750W+)', 'PCIe 4.0 NVMe SSD'],
    optional: ['Monitor', 'Keyboard', 'Mouse'],
    priorityText: 'NVIDIA CUDA Cores, Tensor acceleration & VRAM bandwidth'
  },
  'Video Editing & Production': {
    title: 'Video Editing & Production',
    desc: '4K/8K timeline playback, multi-track timeline rendering, hardware NVENC/VCE encoding, and high-capacity scratch disk storage.',
    mandatory: ['CPU Processor', 'Graphics Card (GPU)', 'Motherboard', 'Memory (RAM)', 'Storage (M.2 NVMe)', 'Power Supply Unit', 'Cabinet Chassis', 'CPU Cooler'],
    recommended: ['High-core CPU (8-20 Cores)', 'Dedicated GPU with hardware encoders', '32GB DDR4/DDR5 RAM', '1TB-2TB Gen4 NVMe SSD'],
    optional: ['Monitor', 'Keyboard', 'Mouse'],
    priorityText: 'Multi-core CPU, Hardware video encoders & 32GB RAM'
  },
  '3D Modeling & Animation': {
    title: '3D Modeling & Animation',
    desc: 'Blender, Maya, Cinema 4D, viewport fluidity, real-time ray-traced preview, and render compute speed.',
    mandatory: ['CPU Processor', 'Graphics Card (GPU)', 'Motherboard', 'Memory (RAM)', 'Storage (M.2 NVMe)', 'Power Supply Unit', 'Cabinet Chassis', 'CPU Cooler'],
    recommended: ['Dedicated GPU with Ray Tracing (RTX)', 'Fast single-core & multi-core CPU', '16GB-32GB RAM', 'NVMe SSD'],
    optional: ['Monitor', 'Keyboard', 'Mouse'],
    priorityText: 'Hardware ray-tracing, CUDA/OptiX viewport acceleration'
  },
  'Graphic Design': {
    title: 'Graphic Design',
    desc: 'Photoshop, Illustrator, vector composition, multi-layer asset processing, color accuracy, and responsive memory.',
    mandatory: ['CPU Processor', 'Motherboard', 'Memory (RAM)', 'Storage (M.2 NVMe)', 'Power Supply Unit', 'Cabinet Chassis', 'CPU Cooler'],
    recommended: ['Strong single-core CPU', '16GB-32GB RAM', 'Fast NVMe SSD for scratch disk', 'Dedicated Display GPU'],
    optional: ['Dedicated GPU (Optional)', 'Monitor', 'Keyboard', 'Mouse'],
    priorityText: 'Single-thread CPU responsiveness & large memory canvas'
  },
  'Streaming & Content Creation': {
    title: 'Streaming & Content Creation',
    desc: 'Simultaneous 1080p/4K gameplay and OBS live stream encoding without frame dropping or audio latency.',
    mandatory: ['CPU Processor', 'Graphics Card (GPU)', 'Motherboard', 'Memory (RAM)', 'Storage (M.2 NVMe)', 'Power Supply Unit', 'Cabinet Chassis', 'CPU Cooler'],
    recommended: ['NVIDIA NVENC / AMD AV1 GPU', '8+ Core CPU for background tasks', '32GB Dual-Channel RAM', '1TB+ NVMe SSD'],
    optional: ['Monitor', 'Keyboard', 'Mouse'],
    priorityText: 'Dedicated hardware stream encoding & multi-tasking headroom'
  },
  'Data Science & Analytics': {
    title: 'Data Science & Analytics',
    desc: 'In-memory dataframe manipulation (Pandas, Polars), large dataset training, statistical algorithms, and data caching.',
    mandatory: ['CPU Processor', 'Motherboard', 'Memory (RAM)', 'Storage (M.2 NVMe)', 'Power Supply Unit', 'Cabinet Chassis', 'CPU Cooler'],
    recommended: ['32GB+ RAM for dataset memory', 'High-core Intel / AMD CPU', 'Fast 1TB-2TB NVMe SSD', 'Optional GPU for CUDA acceleration'],
    optional: ['Dedicated GPU (Optional)', 'Monitor', 'Keyboard', 'Mouse'],
    priorityText: 'System memory density (32GB+) & multi-core throughput'
  },
  'Office & Business': {
    title: 'Office & Business',
    desc: 'Reliable everyday business computing, spreadsheet modeling, accounting, video calls, low power consumption, and silent operation.',
    mandatory: ['CPU Processor', 'Motherboard', 'Memory (RAM)', 'Storage (M.2 NVMe)', 'Power Supply Unit', 'Cabinet Chassis', 'CPU Cooler'],
    recommended: ['Energy-efficient CPU / APU', '8GB-16GB RAM', '500GB NVMe SSD', 'No expensive discrete GPU needed'],
    optional: ['Dedicated GPU (Optional)', 'Monitor', 'Keyboard', 'Mouse'],
    priorityText: 'Energy efficiency, silent acoustics & reliable storage'
  },
  'General Purpose': {
    title: 'General Purpose',
    desc: 'Balanced, cost-effective PC build for home usage, web browsing, 4K media consumption, study, and light casual tasks.',
    mandatory: ['CPU Processor', 'Motherboard', 'Memory (RAM)', 'Storage (M.2 NVMe)', 'Power Supply Unit', 'Cabinet Chassis', 'CPU Cooler'],
    recommended: ['Modern 4-6 Core CPU', '8GB-16GB RAM', '500GB-1TB NVMe SSD', 'Entry-level or Integrated graphics'],
    optional: ['Dedicated GPU (Optional)', 'Monitor', 'Keyboard', 'Mouse'],
    priorityText: 'Balanced cost-to-performance ratio for everyday computing'
  },
  'Engineering & Simulation': {
    title: 'Engineering & Simulation',
    desc: 'CAD (AutoCAD, SolidWorks), finite element analysis (FEA), computational fluid dynamics, and OpenGL viewport precision.',
    mandatory: ['CPU Processor', 'Graphics Card (GPU)', 'Motherboard', 'Memory (RAM)', 'Storage (M.2 NVMe)', 'Power Supply Unit', 'Cabinet Chassis', 'CPU Cooler'],
    recommended: ['High single-core CPU frequency', 'Certified GPU architecture (RTX/Radeon)', '32GB RAM', 'Fast PCIe Gen4 SSD'],
    optional: ['Monitor', 'Keyboard', 'Mouse'],
    priorityText: 'Single-thread CAD modeling speed & OpenGL acceleration'
  },
  'Cybersecurity & Virtualization': {
    title: 'Cybersecurity & Virtualization',
    desc: 'Running concurrent virtual machines (VMware, VirtualBox, Proxmox), packet analysis, pen-testing labs, and isolated OS sandboxes.',
    mandatory: ['CPU Processor', 'Motherboard', 'Memory (RAM)', 'Storage (M.2 NVMe)', 'Power Supply Unit', 'Cabinet Chassis', 'CPU Cooler'],
    recommended: ['Multi-core CPU with AMD-V / Intel VT-x', '32GB-64GB RAM for guest VMs', '1TB-2TB NVMe SSD for fast VM disk images', 'Efficient graphics'],
    optional: ['Dedicated GPU (Optional)', 'Monitor', 'Keyboard', 'Mouse'],
    priorityText: 'High CPU core/thread count & maximum RAM headroom'
  }
};
