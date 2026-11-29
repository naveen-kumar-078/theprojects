"""
Workload Requirements Engine for PC FORGE
Defines the technical requirements, tier ranking, and component classifications
for all 12 professional workloads.
"""

WORKLOAD_REQUIREMENTS = {
    'Gaming': {
        'title': 'Gaming',
        'desc': 'High refresh rate & high-resolution gaming. Maximizes dedicated GPU horsepower, single-core CPU speed, and low-latency RAM.',
        'mandatory': ['cpu', 'gpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler'],
        'recommended': ['High VRAM GPU (8GB+)', '16GB+ Fast DDR4/DDR5 RAM', '1TB NVMe SSD', 'High-Airflow Case'],
        'optional': ['monitor', 'keyboard', 'mouse'],
        'target_ratios': {'gpu': 0.45, 'cpu': 0.20, 'ram': 0.08, 'motherboard': 0.08, 'ssd': 0.07, 'psu': 0.05, 'cabinet': 0.04, 'cooler': 0.03},
        'requires_discrete_gpu': True
    },
    'Programming & Software Development': {
        'title': 'Programming & Software Development',
        'desc': 'Fast build & compile times, Docker containers, multi-core processing, large RAM buffer, and high-throughput NVMe storage.',
        'mandatory': ['cpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler'],
        'recommended': ['Multi-core CPU (6-14 Cores)', '16GB-32GB RAM for IDEs & VMs', 'High-speed NVMe (compile caching)', 'Dual-Monitor GPU Support'],
        'optional': ['gpu', 'monitor', 'keyboard', 'mouse'],
        'target_ratios': {'cpu': 0.35, 'ram': 0.18, 'ssd': 0.14, 'motherboard': 0.12, 'gpu': 0.10, 'psu': 0.05, 'cabinet': 0.04, 'cooler': 0.02},
        'requires_discrete_gpu': False
    },
    'AI & Machine Learning': {
        'title': 'AI & Machine Learning',
        'desc': 'Local LLM inference, PyTorch/TensorFlow tensor training, CUDA compute acceleration, and extensive GPU VRAM bandwidth.',
        'mandatory': ['cpu', 'gpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler'],
        'recommended': ['NVIDIA GPU with Tensor Cores (12GB+ VRAM)', '32GB System RAM', 'High-wattage Gold PSU (750W+)', 'PCIe 4.0 NVMe SSD'],
        'optional': ['monitor', 'keyboard', 'mouse'],
        'target_ratios': {'gpu': 0.50, 'cpu': 0.18, 'ram': 0.12, 'ssd': 0.07, 'psu': 0.06, 'motherboard': 0.04, 'cabinet': 0.02, 'cooler': 0.01},
        'requires_discrete_gpu': True
    },
    'Video Editing & Production': {
        'title': 'Video Editing & Production',
        'desc': '4K/8K timeline playback, multi-track timeline rendering, hardware NVENC/VCE encoding, and high-capacity scratch disk storage.',
        'mandatory': ['cpu', 'gpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler'],
        'recommended': ['High-core CPU (8-20 Cores)', 'Dedicated GPU with hardware encoders', '32GB DDR4/DDR5 RAM', '1TB-2TB Gen4 NVMe SSD'],
        'optional': ['monitor', 'keyboard', 'mouse'],
        'target_ratios': {'cpu': 0.30, 'gpu': 0.35, 'ram': 0.14, 'ssd': 0.09, 'motherboard': 0.05, 'psu': 0.04, 'cabinet': 0.02, 'cooler': 0.01},
        'requires_discrete_gpu': True
    },
    '3D Modeling & Animation': {
        'title': '3D Modeling & Animation',
        'desc': 'Blender, Maya, Cinema 4D, viewport fluidity, real-time ray-traced preview, and render compute speed.',
        'mandatory': ['cpu', 'gpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler'],
        'recommended': ['Dedicated GPU with Ray Tracing (RTX)', 'Fast single-core & multi-core CPU', '16GB-32GB RAM', 'NVMe SSD'],
        'optional': ['monitor', 'keyboard', 'mouse'],
        'target_ratios': {'gpu': 0.40, 'cpu': 0.28, 'ram': 0.12, 'ssd': 0.08, 'motherboard': 0.05, 'psu': 0.04, 'cabinet': 0.02, 'cooler': 0.01},
        'requires_discrete_gpu': True
    },
    'Graphic Design': {
        'title': 'Graphic Design',
        'desc': 'Photoshop, Illustrator, vector composition, multi-layer asset processing, color accuracy, and responsive memory.',
        'mandatory': ['cpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler'],
        'recommended': ['Strong single-core CPU', '16GB-32GB RAM', 'Fast NVMe SSD for scratch disk', 'Dedicated Display GPU'],
        'optional': ['gpu', 'monitor', 'keyboard', 'mouse'],
        'target_ratios': {'cpu': 0.32, 'ram': 0.20, 'ssd': 0.15, 'gpu': 0.15, 'motherboard': 0.08, 'psu': 0.05, 'cabinet': 0.03, 'cooler': 0.02},
        'requires_discrete_gpu': False
    },
    'Streaming & Content Creation': {
        'title': 'Streaming & Content Creation',
        'desc': 'Simultaneous 1080p/4K gameplay and OBS live stream encoding without frame dropping or audio latency.',
        'mandatory': ['cpu', 'gpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler'],
        'recommended': ['NVIDIA NVENC / AMD AV1 GPU', '8+ Core CPU for background tasks', '32GB Dual-Channel RAM', '1TB+ NVMe SSD'],
        'optional': ['monitor', 'keyboard', 'mouse'],
        'target_ratios': {'gpu': 0.42, 'cpu': 0.26, 'ram': 0.12, 'ssd': 0.08, 'motherboard': 0.05, 'psu': 0.04, 'cabinet': 0.02, 'cooler': 0.01},
        'requires_discrete_gpu': True
    },
    'Data Science & Analytics': {
        'title': 'Data Science & Analytics',
        'desc': 'In-memory dataframe manipulation (Pandas, Polars), large dataset training, statistical algorithms, and data caching.',
        'mandatory': ['cpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler'],
        'recommended': ['32GB+ RAM for dataset memory', 'High-core Intel / AMD CPU', 'Fast 1TB-2TB NVMe SSD', 'Optional GPU for CUDA acceleration'],
        'optional': ['gpu', 'monitor', 'keyboard', 'mouse'],
        'target_ratios': {'ram': 0.28, 'cpu': 0.32, 'ssd': 0.16, 'gpu': 0.10, 'motherboard': 0.06, 'psu': 0.04, 'cabinet': 0.02, 'cooler': 0.02},
        'requires_discrete_gpu': False
    },
    'Office & Business': {
        'title': 'Office & Business',
        'desc': 'Reliable everyday business computing, spreadsheet modeling, accounting, video calls, low power consumption, and silent operation.',
        'mandatory': ['cpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler'],
        'recommended': ['Energy-efficient CPU / APU', '8GB-16GB RAM', '500GB NVMe SSD', 'No expensive discrete GPU needed'],
        'optional': ['gpu', 'monitor', 'keyboard', 'mouse'],
        'target_ratios': {'cpu': 0.35, 'ssd': 0.20, 'ram': 0.18, 'motherboard': 0.12, 'psu': 0.07, 'cabinet': 0.05, 'cooler': 0.03, 'gpu': 0.00},
        'requires_discrete_gpu': False
    },
    'General Purpose': {
        'title': 'General Purpose',
        'desc': 'Balanced, cost-effective PC build for home usage, web browsing, 4K media consumption, study, and light casual tasks.',
        'mandatory': ['cpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler'],
        'recommended': ['Modern 4-6 Core CPU', '8GB-16GB RAM', '500GB-1TB NVMe SSD', 'Entry-level or Integrated graphics'],
        'optional': ['gpu', 'monitor', 'keyboard', 'mouse'],
        'target_ratios': {'cpu': 0.32, 'ram': 0.18, 'ssd': 0.18, 'motherboard': 0.14, 'gpu': 0.08, 'psu': 0.05, 'cabinet': 0.03, 'cooler': 0.02},
        'requires_discrete_gpu': False
    },
    'Engineering & Simulation': {
        'title': 'Engineering & Simulation',
        'desc': 'CAD (AutoCAD, SolidWorks), finite element analysis (FEA), computational fluid dynamics, and OpenGL viewport precision.',
        'mandatory': ['cpu', 'gpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler'],
        'recommended': ['High single-core CPU frequency', 'Certified GPU architecture (RTX/Radeon)', '32GB RAM', 'Fast PCIe Gen4 SSD'],
        'optional': ['monitor', 'keyboard', 'mouse'],
        'target_ratios': {'cpu': 0.32, 'gpu': 0.35, 'ram': 0.14, 'ssd': 0.08, 'motherboard': 0.05, 'psu': 0.04, 'cabinet': 0.01, 'cooler': 0.01},
        'requires_discrete_gpu': True
    },
    'Cybersecurity & Virtualization': {
        'title': 'Cybersecurity & Virtualization',
        'desc': 'Running concurrent virtual machines (VMware, VirtualBox, Proxmox), packet analysis, pen-testing labs, and isolated OS sandboxes.',
        'mandatory': ['cpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler'],
        'recommended': ['Multi-core CPU with AMD-V / Intel VT-x', '32GB-64GB RAM for guest VMs', '1TB-2TB NVMe SSD for fast VM disk images', 'Efficient graphics'],
        'optional': ['gpu', 'monitor', 'keyboard', 'mouse'],
        'target_ratios': {'ram': 0.30, 'cpu': 0.32, 'ssd': 0.16, 'motherboard': 0.09, 'gpu': 0.05, 'psu': 0.04, 'cabinet': 0.02, 'cooler': 0.02},
        'requires_discrete_gpu': False
    }
}
