// Career facts use the September 2026 résumé. Project descriptions use the
// existing portfolio; historical client outcome percentages are omitted pending review.
export const focusAreas = [
  {
    id: "accounts",
    label: "Account management",
    headline: "Customer relationships, built for the long term.",
    description:
      "I manage customer relationships across discovery, implementation, adoption, renewals, and expansion. The work continues well beyond the handshake.",
    evidence: [
      [
        "15% YoY",
        "Pipeline growth supported by go-to-market playbooks.",
      ],
      [
        "50%+ of clients",
        "Drove additional adoption across more than half of clients.",
      ],
      [
        "Global accounts",
        "Customer and implementation experience across Europe, the Middle East, North America, and Asia-Pacific.",
      ],
    ],
  },
  {
    id: "consulting",
    label: "Consulting",
    headline: "Strategy, operations, and the move to AI-first.",
    description:
      "I help customers improve operations, shape business and technology strategy, and make AI part of how they work. The recommendation needs to hold up on the shop floor as well as in the boardroom.",
    evidence: [
      [
        "Operations",
        "Assessing processes, identifying gaps, and improving how manufacturing and aftermarket teams work.",
      ],
      [
        "Strategy",
        "Connecting business priorities to operating models, technology choices, and implementation roadmaps.",
      ],
      [
        "AI-first businesses",
        "Prioritizing AI use cases, planning adoption, and helping customers move from experimentation to practical delivery.",
      ],
    ],
  },
  {
    id: "product",
    label: "Product",
    headline: "From customer needs to products teams can deliver.",
    description:
      "I translate customer problems into requirements, build AI use cases, and put the delivery team in place. A compelling demo is a good start; getting it into customers’ hands is the point.",
    evidence: [
      [
        "30+ AI use cases",
        "Built AI use cases around customer needs and the team to deliver them to customers.",
      ],
      [
        "Team building",
        "Built delivery capability and lead a team of 10+ presales and technical consultants.",
      ],
      [
        "30+ ERP features",
        "Scoped and launched custom features from customer gaps and feedback, alongside 150+ product demonstrations.",
      ],
    ],
  },
];

export const personalProjects = [
  {
    title: "PlaneSight Tracker",
    description:
      "A flight-tracking project combining live aircraft data, AI-generated aircraft trivia, and Telegram and Gmail alerts. An answer to ‘what just flew overhead?’ that doesn’t require abandoning the conversation.",
    href: "https://www.loom.com/share/7679342bc7104fbb96e3afef463aced1",
  },
  {
    title: "Parts & tools calibration tracker",
    description:
      "A prototype bringing calibration deadlines, email reminders, and AI-assisted prioritization into one dashboard. Designed to make the next due date easier to spot before it becomes yesterday’s problem.",
    href: "https://www.loom.com/share/58f65df0b1f243038a4f67d539c7c417",
  },
  {
    title: "Meal-prep planner",
    description:
      "Built with Claude to plan six days of meals, calculate ingredient quantities from my macros, and share the plan with my cook through Google Sheets. Less weekly coordination; the same serious attention to lunch.",
    href: "https://www.loom.com/share/af53021d2b3e4492ade381c33bb58d34",
  },
];

export const caseStudies = [
  {
    number: "01",
    category: "eVTOL · ERP selection & delivery",
    title: "Building the operational foundation for an eVTOL startup.",
    client: "German eVTOL startup",
    visual: "evtol",
    intro:
      "An ERP journey covering operational assessment, requirements, vendor selection, and implementation.",
    problem:
      "The startup needed systems to support supply chain and production planning as its operations grew.",
    work: "I led the process from understanding operational needs and gathering requirements to selecting a vendor and implementing the ERP.",
    result:
      "The work brought supply chain and production planning into a more controlled, scalable operating setup.",
    tags: ["Requirements discovery", "Vendor selection", "Implementation"],
  },
  {
    number: "02",
    category: "Automotive · AI & aftersales",
    title: "Finding practical uses for AI in aftersales operations.",
    client: "Global automotive OEM",
    visual: "ai",
    intro:
      "An AI roadmap and a GenAI chatbot for aftersales defect resolution.",
    problem:
      "The business needed to turn its AI ambitions into specific use cases, priorities, and an investment plan.",
    work: "I helped establish an AI Center of Excellence, prioritized use cases, and developed a chatbot for defect resolution and root cause analysis.",
    result:
      "The work gave the business a roadmap for AI investment and a tool aimed at helping aftersales teams investigate defects.",
    tags: ["Use-case prioritization", "AI roadmap", "Aftersales support"],
  },
  {
    number: "03",
    category: "Manufacturing · Technology strategy",
    title: "Making a fragmented technology landscape easier to work with.",
    client: "Global energy OEM",
    visual: "systems",
    intro:
      "A project and service management platform assessment for operations in Europe.",
    problem:
      "Teams were working across a fragmented set of tools, with duplicated functionality and disconnected workflows.",
    work: "I used the APQC framework to assess processes and user pain points, then recommended and implemented a consolidated platform.",
    result:
      "The program reduced redundant tools and helped teams work through a more consistent set of processes.",
    tags: [
      "Business process assessment",
      "Platform consolidation",
      "Change & adoption",
    ],
  },
];

export const roles = [
  {
    company: "Ramco Systems",
    role: "Solutions Lead",
    period: "MAR 2026  -  PRESENT",
    current: true,
    summary:
      "Leading aviation software conversations from first discovery through proposals and implementation support.",
    details: [
      "Manage and coach a team of 10+ presales and technical consultants.",
      "Build and pitch AI use cases and MVPs for new and existing customers, and develop the team’s delivery capability.",
      "Support client rollouts in EMEA and North America, and align sales, technical teams, and customer stakeholders.",
    ],
  },
  {
    company: "Tech Mahindra",
    role: "Business Consultant",
    period: "MAY 2022  -  MAR 2026",
    current: false,
    summary:
      "Consulting and account ownership for manufacturing OEMs, tier-1 suppliers, and aftermarket businesses.",
    details: [
      "Built GTM playbooks that supported 15% year-on-year pipeline growth.",
      "Owned post-sales relationships across implementation, renewals, expansion, and customer success.",
      "Worked across operations and strategy consulting, AI adoption, IT consolidation, analytics, and aftermarket operations.",
    ],
  },
  {
    company: "Ramco Systems",
    role: "Customer Success → Senior Customer Success",
    period: "JUN 2015  -  MAY 2022",
    current: false,
    summary:
      "Worked across the aviation customer lifecycle, from product demonstrations and deal closure to ERP implementation.",
    details: [
      "Delivered 150+ product demos across air taxi, MRO, business jets, and commercial aerospace.",
      "Scoped and launched 30+ custom ERP features based on customer needs.",
      "Customer Success Manager: Jun 2015–Aug 2020. Senior Customer Success Manager: Jul 2021–May 2022. Worked in Chennai, Munich, and Madrid.",
    ],
  },
];

// Group repeat employment under one company while preserving each stint's dates.
export const employers = [
  {
    company: "Ramco Systems",
    context: "Aviation enterprise software",
    stints: [{
      ...roles[0],
      role: "Solution Lead",
      period: "JUN 2015 - MAY 2022 · MAR 2026 - PRESENT",
      summary: "Experience across the aviation customer lifecycle, from product demonstrations and deal closure to implementation, AI use cases, and team leadership.",
      details: [...roles[0].details, ...roles[2].details],
    }],
  },
  {
    company: "Tech Mahindra",
    context: "Business consulting · Manufacturing & aftermarket",
    stints: [roles[1]],
  },
];


export const recentPrototypes = [
  {
    title: "MRO Shift Handover",
    description: "An interactive prototype for maintenance teams to carry open work, material delays, and decisions from one shift to the next. Incoming supervisors can acknowledge a handover or challenge it when the facts do not add up.",
    detail: "Built around traceable source data, fixed handover versions, and review flags when materials information changes. Uses synthetic data, with no live ERP or Skywise connection. An independent project, not an Airbus application.",
    href: "/prototypes/mro-shift-handover.html",
    action: "Open interactive prototype",
    label: "AVIATION · OPERATIONS · PRODUCT DESIGN",
  },
  {
    title: "Apex Race Lab",
    description: "A race-analysis prototype where fans follow a replay, try a different pit strategy, and compare their call with what happened on track. An opportunity to test the advice I usually offer from the sofa.",
    detail: "The browser demo covers the 2026 Las Vegas race using recorded OpenF1 data. Strategy outcomes are experimental estimates. The wider local prototype adds a season library and models fitted only on earlier races, with model checks that expose their limitations.",
    href: "/prototypes/apex-race-lab.html",
    action: "Try the race replay",
    label: "SPORTS ANALYTICS · SIMULATION · INTERACTION DESIGN",
  },
  {
    title: "Soil-moisture monitor",
    description: "An ESP32-based hardware prototype designed to tell me when a potted plant needs water, using a soil sensor, an OLED display, and a buzzer. The plant now has a way to escalate the issue.",
    detail: "The project combines electronics with a custom 3D-printed enclosure. I revised the lid and component layout after a test print to accommodate the display, breadboard, wiring, and USB connection. The image shows the enclosure design; physical fit checks remain part of the build.",
    href: "/prototypes/plant-monitor-design.png",
    action: "View enclosure design",
    label: "HARDWARE · SENSING · 3D PRINTING",
  },
];
