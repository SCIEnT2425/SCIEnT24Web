export const NAV_LINKS = [
  { label: 'Home', href: '#home', scrollProgress: 0 },
  { label: 'Inventory', href: '/inventory', to: '/inventory' },
  { label: 'OpenHouse', href: '/openhouse', to: '/openhouse' },
  { label: 'Projects', href: '/clubs', to: '/clubs' },
  { label: 'Workshops', href: '/workshops', to: '/workshops' },
  {
    label: 'Initiatives ▾',
    href: '#initiative',
    scrollProgress: 0.44,
    children: [
      { label: '1990 Batch Initiative', href: '#initiative', scrollProgress: 0.44 },
      { label: 'Our Vision & Mission', href: '#vision', scrollProgress: 0.2 },
      { label: 'Core Pillars', href: '#pillars', scrollProgress: 0.7 },
    ],
  },
  { label: 'Faculty Connect', href: '/faculty-connect', to: '/faculty-connect' },
  {
    label: 'About Us ▾',
    href: '#faqs',
    scrollProgress: null,
    children: [
      { label: 'Our Team', href: '/team', to: '/team' },
      { label: 'Frequently Asked Questions', href: '#faqs', scrollProgress: null },
      { label: 'Talk to the Team', href: '#contact', scrollProgress: null },
    ],
  },
];

export const VISION_POINTS = [
  'To inspire students to innovate, and help transform idea concepts to socially relevant products.',
  'To build an ecosystem that will encourage more students to aspire and build real-world ready innovations that make a positive difference to society.',
];

export const MISSION_POINTS = [
  'Encourage students to come up with innovative ideas and apply their technical knowledge to solve problems.',
  'Help transform the concepts into prototypes, and further assist in developing them into viable real-world solutions.',
  'Offer a conducive space and necessary tools to collaborate and work on projects that span across disciplines.',
  'Provide an ecosystem of mentorship, training, industry interface, and material assistance to help advance the progress of innovation and entrepreneurship.',
];

export const INITIATIVE_COPY = {
  eyebrow: 'INITIATIVE',
  headline: 'OF THE 1990 BATCH OF NIT TRICHY',
  paragraphs: [
    'This initiative was launched by the Class of 1990 during their Silver Jubilee Reunion of 2015 in partnership with the institute. The innovation center would be unique as it would be operated around-the-clock on all days. The Class of 1990 provided funds for equipment and interiors for the center in collaboration with the institute, enabling students to collaborate across branches and tap into the knowledge of faculty and alumni to make their projects practical.',
    'On the 24th of December 2015, the SCIEnT Facility was inaugurated by Mr. Uma Maheswaran, Mission Director, GSLV, ISRO, in the presence of Dr. Sundarrajan, then Director of NIT Trichy.',
  ],
};

export const PILLAR_BLOCKS = [
  {
    label: 'Access',
    title: 'Open 24/7',
    description: 'A workspace that never closes, so ideas can be built whenever they strike.',
  },
  {
    label: 'Build',
    title: 'Idea to Prototype',
    description: 'Turn concepts into working prototypes and viable real-world solutions.',
  },
  {
    label: 'Collaborate',
    title: 'Across Disciplines',
    description: 'Collaborate with students from every branch on projects that span fields.',
  },
  {
    label: 'Guidance',
    title: 'Mentorship',
    description: 'Tap into the knowledge of faculty, alumni and industry.',
  },
  {
    label: 'Resources',
    title: 'Tools & Equipment',
    description: 'The space and tools needed to make projects practical.',
  },
  {
    label: 'Legacy',
    title: 'Since 2015',
    description: 'An initiative of the 1990 batch of NIT Trichy.',
  },
];

export const FAQ_ITEMS = [
  {
    question: 'Where is SCIEnT located?',
    answer:
      'SCIEnT is located inside the National Institute of Technology, Tiruchirappalli (NIT Trichy) campus in Tamil Nadu. Designed as an around-the-clock innovation workspace, it stays open 24/7 on all days for students to ideate, build, and test hardware and software projects.',
  },
  {
    question: 'How can SCIEnT help people?',
    answer:
      'SCIEnT helps students transform raw technical ideas into working prototypes and real-world solutions by providing cross-disciplinary workspace access, tools and machinery, material assistance, hands-on workshops, and mentorship from faculty, alumni, and industry partners.',
  },
  {
    question: 'How can I reach out to SCIEnT?',
    answer:
      'You can reach the SCIEnT team anytime by emailing scient@nitt.edu, calling our Admin, Technical, or Facility student coordinators listed below, or submitting an inquiry directly through the Contact Us form on this page.',
  },
  {
    question: 'What inventory is available at SCIEnT?',
    answer:
      'The SCIEnT inventory spans 3D printing and high-resolution 3D scanning, lathe and mechanical fabrication tools, soldering stations and electronics components, computing resources, and environment control systems to support multi-disciplinary engineering prototypes.',
  },
];

export const CONTACT_GROUPS = [
  {
    role: 'Admin',
    members: [{ name: 'Sivanesan S', phone: '+91 90925 59610' }],
  },
  {
    role: 'Technical',
    members: [{ name: 'Pranesh S K', phone: '+91 93457 18019' }],
  },
  {
    role: 'Facility',
    members: [
      { name: 'Advaith S', phone: '+91 93456 82446' },
      { name: 'D Sai Sri Mouriya', phone: '+91 63742 39764' },
      { name: 'A M Yafea Nazz', phone: '+91 88383 76991' },
    ],
  },
];
