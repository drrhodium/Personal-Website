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
    title: "Parts & Tools Calibration Tracker",
    description:
      "A prototype bringing calibration deadlines, email reminders, and AI-assisted prioritization into one dashboard. Designed to make the next due date easier to spot before it becomes yesterday’s problem.",
    href: "https://www.loom.com/share/58f65df0b1f243038a4f67d539c7c417",
  },
  {
    title: "Meal-Prep Planner",
    description:
      "Built with Claude to plan six days of meals, calculate ingredient quantities from my macros, and share the plan with my cook through Google Sheets. Less weekly coordination; the same serious attention to lunch.",
    href: "https://www.loom.com/share/af53021d2b3e4492ade381c33bb58d34",
  },
];

// Client engagements, in the order they are shown. `visual` names a line drawing in project-drawing.tsx.
// Customers are described, never named. `result` is left out where the outcome is not ours to state.
export type CaseStudy = { number: string; category: string; title: string; client: string; visual: string; visualLabel: string; intro: string; problem: string; work: string; result?: string; tags: string[] };
export const caseStudies: CaseStudy[] = [
  {
    number: "01",
    category: "MRO · ERP implementation",
    title: "One ERP for an MRO, from hangar entry to delivery.",
    client: "North American MRO Organization",
    visual: "mro",
    visualLabel: "MAINTENANCE & SUPPLY CHAIN",
    intro:
      "An ERP implementation covering maintenance and supply chain, managed and solutioned from start to finish.",
    problem:
      "The organization depended on several third-party IT solutions and wanted one ERP system for all its needs.",
    work: "I was the project manager, and handled the solutioning and implementation for the maintenance and supply chain parts of the program.",
    result:
      "Aircraft turnaround time came down, from the moment an aircraft enters the hangar to its delivery back to the customer. Revenue leakage was reduced, customer SLAs improved, and a single ERP replaced the dependence on third-party IT solutions.",
    tags: ["Project management", "Maintenance & supply chain", "ERP implementation"],
  },
  {
    number: "02",
    category: "eVTOL · ERP selection & delivery",
    title: "Building the operational foundation for an eVTOL startup.",
    client: "European eVTOL Startup",
    visual: "evtol",
    visualLabel: "ADVANCED AIR MOBILITY",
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
    number: "03",
    category: "Automotive · AI & aftersales",
    title: "Finding practical uses for AI in aftersales operations.",
    client: "Global Automotive OEM",
    visual: "ai",
    visualLabel: "AI & AFTERSALES",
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
    number: "04",
    category: "Defense MRO · ERP transformation",
    title: "Moving a defense MRO from legacy systems to a new ERP.",
    client: "Indian Defense MRO Major",
    visual: "defense",
    visualLabel: "DEFENSE MAINTENANCE",
    intro:
      "An ERP transformation for a defense maintenance organization, replacing its legacy systems.",
    problem:
      "The organization was moving from a legacy system to a new ERP, with requirements specific to defense that the product had to be shaped around.",
    work: "As the ERP consultant, I gathered requirements, helped with the integrations and the move from the legacy system, and worked on enhancements and customizations of the ERP product for defense requirements. I worked directly with the customer throughout.",
    tags: ["Requirements gathering", "Integrations", "Legacy to ERP", "Customization"],
  },
  {
    number: "05",
    category: "Avionics · Data migration",
    title: "Running a data migration across four regions.",
    client: "North American Avionics Major",
    visual: "migration",
    visualLabel: "DATA MIGRATION",
    intro:
      "A data migration across multiple IT systems, for a company with bases in North America, Europe, Asia, and Australia.",
    problem:
      "Data had to be moved across multiple IT systems for an organization with offices on four continents.",
    work: "I was the project manager for the entire project, leading a team of 40+ technical and functional consultants. I was also the face of the project to the customer, with weekly calls and a lot of coordination to keep it running smoothly.",
    tags: ["Project management", "Data migration", "40+ consultants", "Customer coordination"],
  },
  {
    number: "06",
    category: "Specialty aircraft · AI & warranty",
    title: "Finding warranty leakage, and scoring the dealers behind it.",
    client: "North American Specialty Aircraft Major",
    visual: "audit",
    visualLabel: "WARRANTY & DEALERS",
    intro:
      "A warranty audit and dealer performance scoring exercise, delivered as an AI tool and dashboards.",
    problem:
      "Revenue was leaking through warranty. Some dealers were making fraudulent claims, and others were not handling warranty claims properly.",
    work: "As the business consultant, I worked with the customer to understand where the leakage was happening. I then built an AI tool and dashboards that read the history of warranty claims and score the performance of each dealer, and a second tool for the audit process itself.",
    result:
      "Dealers whose score falls below the threshold now go through an audit.",
    tags: ["Warranty audit", "Dealer scoring", "AI tool", "Dashboards"],
  },
  {
    number: "07",
    category: "Manufacturing · Technology strategy",
    title: "Making a fragmented technology landscape easier to work with.",
    client: "Global Energy OEM",
    visual: "systems",
    visualLabel: "CONNECTED OPERATIONS",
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

// Where Rohith has worked. One entry per company; the wording is his own account of each role (December 2026).
export const employers = [
  {
    company: "Ramco Systems",
    context: "Aviation enterprise software",
    stints: [{
      role: "Solution Lead",
      period: "JUN 2015 - MAY 2022 · MAR 2026 - PRESENT",
      current: true,
      summary: "Experience across the aviation customer lifecycle, from product demonstrations and deal closure to implementation, AI use cases, and team leadership.",
      details: [
        "Build and prototype AI use cases, present them to customers, and take them forward into proofs of concept and pilot projects.",
        "Lead customer workshops and implementations for MROs, airline operators, and business jet operators.",
        "Run product demonstrations for customers to grow adoption of the aviation ERP software across air taxi, MRO, business jets, and commercial aerospace clients.",
        "Contribute to the ERP product itself, scoping and launching custom features based on customer needs.",
        "Have worked from Chennai, Munich, and Madrid, with customers across EMEA and North America.",
        "Generate leads at industry events, and present at webinars and conferences.",
      ],
    }],
  },
  {
    company: "Tech Mahindra",
    context: "Business consulting · Manufacturing & aftermarket",
    stints: [{
      role: "Business Consultant",
      period: "MAY 2022 - MAR 2026",
      current: false,
      summary: "Consulting and account ownership for manufacturing OEMs, tier-1 suppliers, and aftermarket businesses.",
      details: [
        "Owned post-sale relationships across implementations, renewals, and expansions, as client partner for customers across geographies.",
        "Delivered strategy consulting and built AI use cases.",
        "Built GTM playbooks, sales playbooks, and pitch decks.",
        "Presented our own and partner solutions to customers to drive adoption.",
        "Worked within the implementation team, building tools and dashboards for aviation customers.",
        "Covered the manufacturing verticals, mainly aerospace and defense, automotive, and discrete manufacturing.",
      ],
    }],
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
    title: "Soil-Moisture Monitor",
    description: "An ESP32-based hardware prototype designed to tell me when a potted plant needs water, using a soil sensor, an OLED display, and a buzzer. The plant now has a way to escalate the issue.",
    detail: "The project combines electronics with a custom 3D-printed enclosure. I revised the lid and component layout after a test print to accommodate the display, breadboard, wiring, and USB connection. The image shows the enclosure design; physical fit checks remain part of the build.",
    href: "/prototypes/plant-monitor-design.png",
    action: "View enclosure design",
    label: "HARDWARE · SENSING · 3D PRINTING",
  },
];

// Personal projects, in the order both versions of the site show them. The first three are the ones the hangar's
// monitor names. `mark` and `theme` are the big type on the text version's cards; `image` is the figure on the
// hangar's task cards.
export type Project = { title: string; description: string; detail?: string; href: string; action: string; label: string; mark: string; theme: string; image?: string; imageAlt?: string; tall?: boolean };
const find = (title: string): Omit<Project, 'mark' | 'theme'> => ({ action: "Watch walkthrough", label: "", ...[...recentPrototypes, ...personalProjects].find(p => p.title === title)! });
export const projects: Project[] = [
  {
    title: "Delivery Lead Workspace",
    description: "Three clients, one afternoon, and a missing file that could delay a launch. Take a two-minute tour of how I track deadlines, follow up with the team and keep clients informed.",
    detail: "I built this Claude Projects simulation with fictional client data. Follow a warranty reporting issue from the first email to the launch decision, then switch clients to review the results of a trial.",
    href: "https://warranty-intelligence-rohith.tunedcart2.chatgpt.site/?v=4#tour",
    action: "Start guided tour",
    label: "CLIENT DELIVERY · INTERACTIVE DEMO",
    mark: "DELIVERY / DESK",
    theme: "Client delivery",
    image: "/hangar/projects/delivery-desk.svg",
    imageAlt: "Three client projects with Northline’s launch at risk and a reminder to update Maya by 14:30",
  },
  { ...find("MRO Shift Handover"), mark: "SHIFT / SYNC", theme: "Aviation operations", image: "/hangar/projects/mro-shift-handover.jpg", imageAlt: "The hangar overview screen of the MRO Shift Handover prototype" },
  { ...find("PlaneSight Tracker"), action: "Watch walkthrough", label: "PERSONAL PROJECT · SOFTWARE PROTOTYPE", mark: "PLANE / SIGHT", theme: "Aircraft tracking", image: "/planesight-tracker-map.jpg", imageAlt: "A world map with aircraft and location pins" },
  { ...find("Parts & Tools Calibration Tracker"), action: "Watch walkthrough", label: "PERSONAL PROJECT · SOFTWARE PROTOTYPE", mark: "TOOLS / TRACK", theme: "Calibration planning", image: "/parts-calibration-tools.jpg", imageAlt: "A micrometer being calibrated on a bench" },
  { ...find("Soil-Moisture Monitor"), mark: "SOIL / SIGNAL", theme: "Connected hardware", image: "/hangar/projects/soil-monitor.jpg", imageAlt: "The soil-moisture monitor on test beside a potted plant, and its sensor, display and wiring laid out on the enclosure base" },
  { ...find("Apex Race Lab"), mark: "APEX / LAB", theme: "Race strategy", image: "/hangar/projects/apex-race-lab.jpg", imageAlt: "The start screen of the Apex Race Lab prototype" },
  {
    title: "Aquareef",
    description: "A little ocean for my desk: a small desk buddy built around an ESP32 and an OLED display, in a case I designed and 3D printed myself. My first physical product, one I can hold in my hand or give to a friend.",
    detail: "A first step into hardware and physical AI products. It runs and charges over USB for now, with a LiPo battery planned so it can run on its own. The case took a lot of trial and error to print. The wiring and the soldering took longer: building hardware turned out to be less about building and more about debugging.",
    href: "https://www.loom.com/share/a883f6619f8742c386a23ec450ec2436",
    action: "Watch walkthrough",
    label: "HARDWARE · ESP32 · 3D PRINTING",
    mark: "AQUA / REEF", theme: "Desk companion",
    image: "/hangar/projects/aquareef.jpg", imageAlt: "Rohith holding Aquareef, a small green device with a reef scene on its screen",
  },
  {
    title: "Touch Grass",
    description: "A personal focus-device prototype pairing an NFC tag, a 3D-printed enclosure, and an iPhone app to manage distracting apps. A small physical reminder that not every notification deserves a meeting.",
    detail: "Designed around a tap-to-toggle interaction using Apple Shortcuts and Screen Time. The project includes the iOS app and a custom enclosure for the NFC tag.",
    href: "/touch-grass.webp",
    action: "View enclosure design",
    label: "HARDWARE · iOS PROTOTYPE",
    mark: "TOUCH / GRASS", theme: "Digital wellbeing",
    image: "/touch-grass.webp", imageAlt: "The Touch Grass NFC tag enclosure", tall: true,
  },
  { ...find("Meal-Prep Planner"), action: "Watch walkthrough", label: "PERSONAL PROJECT · MEAL PLANNING", mark: "MEAL / PLAN", theme: "Everyday planning" },
];
