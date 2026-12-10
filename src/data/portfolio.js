/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  PORTFOLIO CONTENT — edit everything about the site from this one file.
 *  No component needs to change when you update text, links, skills or projects.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const site = {
  title: 'Utkarsh Shrivastava — Mechanical Engineer',
  drawingNo: 'DWG NO. UTK-24BME',
  revision: 'REV C',
  url: 'https://your-domain.vercel.app', // ← update after deploying (also in index.html + public/sitemap.xml)
  heroModelUrl: '', // optional: path to a .glb in /public (e.g. '/models/assembly.glb') rendered inside the hero machine
}

export const profile = {
  name: 'Utkarsh Shrivastava',
  firstName: 'Utkarsh',
  lastName: 'Shrivastava',
  initials: 'UTK',
  roles: ['Mechanical Engineer', 'CAD & Simulation Enthusiast', 'Thermal & Rotor Dynamics Explorer'],
  tagline: 'Designing, simulating and optimising the machines that move the world.',
  location: 'Vellore, Tamil Nadu',
  degree: 'B.Tech Mechanical @ VIT',
  cgpa: '8.92',
  resumeUrl: '/resume.pdf', // ← replace public/resume.pdf with your own file
}

const WHATSAPP_NUMBER = '919201375330' // country code + number, no "+" or spaces
const WHATSAPP_TEXT = 'Hi Utkarsh, I saw your portfolio and would like to connect.'

export const contact = {
  email: 'utkarshshrivastava1819@gmail.com',
  phone: '+91 9201375330',
  linkedin: 'https://www.linkedin.com/in/utkarsh-shrivastava-9a612736b/',
  whatsapp: `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`,
  location: 'Vellore, Tamil Nadu',
}

export const hireMe = {
  heading: "Let's Build Something Together",
  kicker: 'Open to internships, full-time roles, projects and collaborations in mechanical design, CFD/FEA and rotating machinery.',
  opportunityTypes: ['Internship', 'Full-time', 'Project', 'Collaboration'],
}

export const navLinks = [
  { id: 'about', label: 'About' },
  { id: 'education', label: 'Education' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
]

export const about = {
  paragraphs: [
    'Highly motivated 3rd-year undergraduate Mechanical Engineering student with a strong foundation in Thermodynamics, Fluid Mechanics, Heat Transfer, Manufacturing Processes, Machine Design and Engineering Mechanics.',
    'Hands-on experience with SolidWorks, AutoCAD, ANSYS and MATLAB through academic projects and coursework. Passionate about solving engineering problems, improving manufacturing systems and continuously learning modern technologies in mechanical engineering.',
  ],
  focus: ['Thermodynamics', 'Fluid Mechanics', 'Heat Transfer', 'Manufacturing Processes', 'Machine Design', 'Engineering Mechanics'],
  // value is animated from 0; decimals controls formatting; suffix is appended.
  stats: [
    { value: 8.92, decimals: 2, suffix: '', label: 'CGPA', unit: 'GPA' },
    { value: 2, decimals: 0, suffix: '+', label: 'Major Projects', unit: 'PRJ' },
    { value: 1, decimals: 0, suffix: '', label: 'Industrial Internship', unit: 'INT' },
    { value: 10, decimals: 0, suffix: '+', label: 'Engineering Tools', unit: 'TLS' },
  ],
}

export const education = [
  {
    institution: 'Vellore Institute of Technology',
    location: 'Vellore, Tamil Nadu',
    qualification: 'B.Tech in Mechanical Engineering',
    score: 'CGPA 8.92',
    period: 'July 2024 – July 2028',
    status: 'IN PROGRESS',
  },
  {
    institution: 'Macro Vision Academy',
    location: 'Burhanpur, Madhya Pradesh',
    qualification: 'CBSE — Class XII',
    score: '81.2%',
    period: 'April 2024',
    status: 'COMPLETED',
  },
  {
    institution: 'Kendriya Vidyalaya Barwaha',
    location: 'Barwaha, Madhya Pradesh',
    qualification: 'CBSE — Class X',
    score: '84.2%',
    period: 'April 2022',
    status: 'COMPLETED',
  },
]

/**
 * Skills. `level` (0–100) drives the dial gauges — these are self-assessed
 * placeholders, adjust them to reflect your own confidence.
 * `icon` is one of: cube, chart, wrench, compass, code, users
 */
export const skills = [
  {
    category: 'CAD Tools',
    code: 'CAD',
    icon: 'cube',
    items: [
      { name: 'SolidWorks', level: 85 },
      { name: 'AutoCAD', level: 80 },
      { name: 'CATIA', level: 65 },
      { name: 'Siemens NX', level: 60 },
    ],
  },
  {
    category: 'Simulation',
    code: 'SIM',
    icon: 'chart',
    items: [
      { name: 'ANSYS', level: 80 },
      { name: 'MATLAB', level: 75 },
      { name: 'Simulink', level: 65 },
    ],
  },
  {
    category: 'Other Tools',
    code: 'TLS',
    icon: 'wrench',
    items: [
      { name: 'MS Office', level: 85 },
      { name: 'Fusion 360', level: 70 },
      { name: 'Fanuc Roboguide', level: 55 },
    ],
  },
  {
    category: 'Core Concepts',
    code: 'ENG',
    icon: 'compass',
    items: [
      { name: 'GD&T', level: 75 },
      { name: 'FEA', level: 78 },
      { name: 'Thermodynamics', level: 82 },
      { name: 'DFM', level: 68 },
      { name: 'Tolerance Analysis', level: 70 },
    ],
  },
  {
    category: 'Programming',
    code: 'PRG',
    icon: 'code',
    items: [
      { name: 'Python', level: 70 },
      { name: 'Java', level: 60 },
    ],
  },
  {
    category: 'Soft Skills',
    code: 'SFT',
    icon: 'users',
    items: [
      { name: 'Leadership', level: 80 },
      { name: 'Event Management', level: 78 },
      { name: 'Writing', level: 75 },
      { name: 'Public Speaking', level: 72 },
    ],
  },
]

export const experience = [
  {
    company: 'NHDC Limited',
    site: 'Omkareshwar Hydroelectric Power Plant, Madhya Pradesh',
    role: 'Industrial Intern — Mechanical Maintenance and Hydro Mechanical',
    period: '18 May – 14 Jun 2026 (4 weeks)',
    reportNo: 'NHDC-OHP-0526',
    // training certificate (image in /public/certificates/)
    certificate: {
      src: '/certificates/nhdc-training.webp',
      thumb: '/certificates/nhdc-training-thumb.webp',
      width: 1200,
      height: 1600,
      title: 'Industrial Training Certificate — NHDC Ltd., Omkareshwar Power Station (520 MW)',
      issued: '15 Jun 2026',
      performance: 'Excellent',
    },
    points: [
      'Gained practical exposure to mechanical maintenance and hydro mechanical systems in a hydroelectric power plant.',
      'Studied Francis turbines, generators, gates, valves, bearings and auxiliary systems used for power generation.',
      'Observed preventive, corrective and breakdown maintenance of critical mechanical equipment.',
      'Learned inspection, lubrication, alignment, vibration monitoring and troubleshooting techniques for rotating machinery.',
      'Understood the operation and maintenance of hydro mechanical equipment, spillway gates, intake gates and hydraulic systems.',
      'Followed industrial safety practices, equipment inspection procedures and maintenance documentation in an operational hydroelectric power plant.',
    ],
  },
]

/**
 * Projects. `visual` selects the built-in animated graphic ('pareto' | 'rotor').
 * `images` are the screenshot slots shown in the drawing-sheet modal —
 * drop your files in /public/projects/ and point `src` at them.
 */
export const projects = [
  {
    id: 'heat-sink',
    dwg: 'UTK-P01',
    title: 'CFD-Based Multi-Objective Optimization of Finned Heat Sinks',
    short: 'Ten aluminium heat-sink geometries, one envelope, one question: which fin shape gives the best trade-off between cooling and pumping power?',
    tags: ['CFD', 'Heat Transfer', 'Pareto Optimisation', 'ANSYS'],
    material: 'AL 6063-T5',
    points: [
      'Simulated 10 aluminium heat-sink geometries (plate, tapered, wavy, dimpled, perforated and pin fins) in the same 68 × 40 × 23 mm envelope using laminar conjugate heat-transfer CFD at 3 m/s and 13.4 W.',
      'Ranked designs on thermal resistance and pressure drop using a performance evaluation criterion (PEC), weighted scores and Pareto-front analysis.',
      'Found that a tapered plate fin gave the best balance (PEC 0.99), with 27% lower pressure drop and 25% less mass than the baseline; a dimpled fin gave the best cooling (12% lower thermal resistance).',
      'Compared results against 15 quantities from published studies, and documented limitations such as mesh quality and convergence.',
    ],
    metrics: [
      { value: 'PEC 0.99', label: 'Tapered plate fin — best balance' },
      { value: '−27% ΔP', label: 'Pressure drop vs baseline' },
      { value: '−25% Mass', label: 'Material saved vs baseline' },
      { value: '−12% R_th', label: 'Dimpled fin — best cooling' },
    ],
    visual: 'pareto',
    images: [
      { src: '/projects/heatsink-01.svg', caption: 'Temperature contour — tapered plate fin' },
      { src: '/projects/heatsink-02.svg', caption: 'Velocity streamlines through fin channels' },
    ],
  },
  {
    id: 'rotor',
    dwg: 'UTK-P02',
    title: 'Modal Analysis and Campbell Diagram for a Rotor Model',
    short: 'Finding the speeds a rotor must never dwell at — natural frequencies, whirl modes and critical-speed crossings.',
    tags: ['ANSYS Workbench', 'Rotor Dynamics', 'Vibration', 'FEA'],
    material: 'STRUCTURAL STEEL',
    points: [
      'Performed modal and harmonic analysis of a free-free rotor model using ANSYS Workbench to identify natural frequencies.',
      'Generated and interpreted Campbell diagrams to evaluate resonance and critical speed characteristics.',
      'Identified dominant vibration modes influencing rotor dynamic stability and structural integrity.',
      'Proposed design recommendations to minimise resonance-induced failures in rotating machinery.',
    ],
    metrics: [
      { value: 'Modal', label: 'Free-free natural frequencies' },
      { value: 'Harmonic', label: 'Forced response analysis' },
      { value: 'Campbell', label: 'Critical-speed mapping' },
      { value: 'FEA', label: 'ANSYS Workbench' },
    ],
    visual: 'rotor',
    images: [
      { src: '/projects/rotor-01.svg', caption: 'Mode shape — first bending mode' },
      { src: '/projects/rotor-02.svg', caption: 'Campbell diagram from ANSYS Workbench' },
    ],
  },
]

export const footer = {
  text: 'Engineered by Utkarsh Shrivastava © 2026',
}
