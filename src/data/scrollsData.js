/**
 * Five recruiter-ready portfolio scrolls for Bharat Kumar.
 */
export const SCROLLS_DATA = [
  {
    id: 'origin',
    roman: 'I',
    title: 'About Me',
    subtitle: 'Bharat Kumar • Software Engineer & Competitive Programmer',
    tagline: 'Software Engineer • 1,219+ LeetCode (Knight) • MERN & Applied AI',
    heroName: 'Bharat Kumar',
    heroDevanagari: 'सृजनकर्ता • भारत कुमार',
    roleTitle: 'Software Engineer • Research Engineer Intern @ LG Soft India',
    blocks: [
      {
        heading: 'Summary',
        body: 'Disciplined, hardworking Software Engineer and B.Tech CSE undergraduate (2023–2027, CGPA 8.52/10) working as a Research Engineer Intern at LG Soft India. Proven problem solver with 1,219+ DSA problems solved on LeetCode (Knight Badge, 1,864 rating, Top 6.01% globally, 540-day streak), building production C++/webOS software, Python/FastAPI backends, full-stack MERN applications, and applied AI agent systems (LLMs, RAG, VectorDB, MCP, and Tool Calling).'
      },
      {
        heading: 'Quick Overview',
        list: [
          { label: 'Current Role', value: 'Research Engineer Intern — LG Soft India (July 2026 – Present)' },
          { label: 'Engineering Core', value: 'C++ / webOS Systems • Python FastAPI • MERN Stack • Rust' },
          { label: 'Competitive Coding', value: 'LeetCode Knight • 1,219+ Solved • 1,864 Rating (Top 6.01%) • 540-Day Streak' },
          { label: 'Applied AI Focus', value: 'LLMs • RAG Pipelines • Vector Databases • MCP • Tool Calling' },
          { label: 'Education', value: 'B.Tech CSE, CGC Landran (2023–2027 • 8.52 CGPA)' }
        ]
      },
      {
        heading: 'Profiles & Coding Links',
        links: [
          { label: 'GitHub (@KumarBharat7) ↗', href: 'https://github.com/KumarBharat7' },
          { label: 'LinkedIn ↗', href: 'https://www.linkedin.com/in/bharat-kumar-438827319' },
          { label: 'LeetCode (Knight • 1,219+) ↗', href: 'https://leetcode.com/u/K_Bharat/' }
        ]
      }
    ]
  },
  {
    id: 'relics',
    roman: 'II',
    title: 'Projects',
    subtitle: 'Full-Stack MERN, Applied AI & Systems Engineering',
    tagline: 'Production builds, MERN platforms & AI agent systems',
    blocks: [
      {
        heading: '1. Memora — Intelligent Task Revision & Storage Platform',
        era: 'Featured Project • MERN Stack (MongoDB, Express.js, React.js, Node.js)',
        bullets: [
          'Unified two complete workflows—a spaced-repetition task revision tracker and a nested file & directory storage platform—into one cohesive full-stack MERN application.',
          'Engineered MongoDB data models and Express RESTful APIs for authentication, smart revision scheduling, due-date reminders, and CRUD workflows.',
          'Built a recursive file and folder hierarchy using MongoDB metadata alongside a responsive React.js UI with dynamic filtering, streak/progress tracking, and local-storage fallback.'
        ],
        secretNote: 'Key Architecture: Spaced-Repetition Scheduler + Recursive MongoDB Directory Tree + JWT REST API',
        metrics: 'MERN Stack • Unified Revision Tracker & Nested File Manager',
        links: [
          { label: 'Explore on GitHub ↗', href: 'https://github.com/KumarBharat7' }
        ]
      },
      {
        heading: '2. Autonomous AI Agent Platform (In Progress)',
        era: 'Active Build • Python • FastAPI • LLMs • RAG • VectorDB • MCP • Tool Calling',
        bullets: [
          'Designing an agentic AI system supporting multi-step reasoning, dynamic tool calling, and structured external actions.',
          'Integrating Retrieval-Augmented Generation (RAG) over Vector Databases and Model Context Protocol (MCP) servers for live context retrieval.',
          'Building modular FastAPI endpoints for reliable prompt orchestration, memory state, and schema-validated outputs.'
        ],
        secretNote: 'Key Architecture: LLM Tool Calling + VectorDB RAG Pipeline + MCP Server Integration',
        metrics: 'In Active Development • Applied AI & Backend Engineering'
      },
      {
        heading: '3. Country-Stack — Interactive World Explorer',
        era: 'JavaScript • HTML5 • CSS3 • REST Countries API • Firebase • GSAP',
        bullets: [
          'Built an interactive country discovery web application integrating the REST Countries API for real-time search, regional filtering, flags, population, languages, and neighboring countries.',
          'Implemented Firebase authentication, smooth GSAP UI transitions, and responsive dark/light theme switching.'
        ],
        secretNote: 'Key Architecture: Dynamic REST API Integration + Firebase Auth + Dark/Light Theme Engine',
        metrics: 'Frontend & API Integration • GSAP Motion',
        links: [
          { label: 'Explore on GitHub ↗', href: 'https://github.com/KumarBharat7' }
        ]
      },
      {
        heading: '4. The Ancient Archive — 3D Interactive Portfolio',
        era: 'React.js • Three.js • React Three Fiber • GSAP • Web Audio API',
        bullets: [
          'Engineered an interactive 3D/2.5D portfolio sanctuary featuring custom Three.js chest geometry, cloth-deforming vertical scrolls, synchronized GSAP physics, and a zero-asset procedural Web Audio soundscape.',
          'Designed responsive desktop and mobile 3D staging with WebP texture optimization and smooth 60 FPS rendering.'
        ],
        secretNote: 'Key Architecture: Custom R3F Cloth Mesh + Procedural Web Audio + Responsive 3D Staging',
        metrics: '60 FPS WebGL • Desktop & Mobile Responsive'
      },
      {
        heading: '5. LG Soft India — Systems & Backend Engineering',
        era: 'Production Internship • C++ • webOS • LunaService • Python • FastAPI • Rust',
        bullets: [
          'LGChannelURL (C++ / webOS): Developed software modules in a production webOS C++ codebase handling LunaService IPC and pbnjson structured data serialization.',
          'Horizontal Deployment Analyzer (Python / FastAPI): Built backend REST APIs and analytical workflows supporting deployment-related engineering insights.',
          'Settings Application (Rust): Rapidly onboarded onto an existing Rust systems codebase, delivering reliable component logic and engineering verification.'
        ],
        secretNote: 'Key Architecture: C++ webOS LunaService IPC • Python FastAPI Services • Rust Systems',
        metrics: 'Industry Internship • Multi-Language Software Engineering'
      }
    ]
  },
  {
    id: 'arsenal',
    roman: 'III',
    title: 'Skills & DSA',
    subtitle: 'Competitive Programming (1,219+ LeetCode), Stack & AI',
    tagline: 'Consistent DSA discipline, software engineering & applied AI',
    blocks: [
      {
        heading: 'Competitive Programming & DSA Discipline',
        list: [
          { label: 'LeetCode (K_Bharat)', value: '1,219+ Solved (316 Easy • 664 Medium • 239 Hard) • 1,191 in C++' },
          { label: 'Contest Rating', value: '1,864 Rating (Peak 1,891) • Knight Badge • Top 6.01% Globally (54 Contests)' },
          { label: 'Consistency & Work Ethic', value: '540-Day Max Streak • 366 Active Days • 1,787 Submissions in Past Year' }
        ],
        links: [
          { label: 'View LeetCode Profile (K_Bharat) ↗', href: 'https://leetcode.com/u/K_Bharat/' }
        ]
      },
      {
        heading: 'Languages & Core Computer Science',
        runes: ['C++', 'C', 'Python', 'JavaScript (ES6+)', 'Data Structures & Algorithms', 'System Design', 'OOP', 'DBMS', 'Operating Systems', 'Computer Networks']
      },
      {
        heading: 'AI & LLM Engineering (Applied Knowledge)',
        runes: ['LLMs', 'RAG Pipelines', 'Vector Databases', 'Model Context Protocol (MCP)', 'Tool Calling', 'AI Agents']
      },
      {
        heading: 'Full-Stack Web & Systems',
        runes: ['React.js', 'Node.js', 'Express.js', 'FastAPI', 'MongoDB', 'Firebase', 'Three.js', 'React Three Fiber', 'GSAP', 'webOS', 'LunaService', 'pbnjson', 'Rust', 'Git & GitHub', 'Jira']
      },
      {
        heading: 'Honors & Coding Wins',
        bullets: [
          'LeetCode Knight Badge — Global Rank 18,835 • Top 6.01% Contest Rating',
          'Best Coder — Career Sprint 2K25',
          '1st Place — Code Rush (Code Rangers)',
          '1st Place — Technical Round (Techathon 2025)',
          '1st Place — Engineering Day Quiz Competition 2023'
        ]
      }
    ]
  },
  {
    id: 'chronicles',
    roman: 'IV',
    title: 'Experience',
    subtitle: 'Industry Internship, Education & Leadership',
    tagline: 'Software engineering experience & academic record',
    blocks: [
      {
        heading: 'Research Engineer Intern — LG Soft India',
        era: 'July 2026 – Present • C++, webOS, Python, FastAPI, Rust, Git, Jira',
        bullets: [
          'LGChannelURL: Engineered and maintained C++ modules in a production webOS codebase involving LunaService IPC communication, pbnjson data handling, and GTest reliability.',
          'Horizontal Deployment Analyzer: Developed backend REST API functionality in Python and FastAPI for deployment-related engineering analysis.',
          'Settings Application: Adapted quickly to an existing Rust codebase to contribute reliable module functionality and engineering validation.'
        ]
      },
      {
        heading: 'B.Tech in Computer Science & Engineering',
        era: '2023 – 2027 • Chandigarh Group of Colleges, Landran • CGPA: 8.52 / 10',
        body: 'Strong academic foundation across Data Structures & Algorithms, System Design, Operating Systems, DBMS, and Computer Networks alongside consistent competitive programming and full-stack building.'
      },
      {
        heading: 'Leadership & Event Coordination',
        era: '2024 – 2026 • Campus Technical Activities',
        bullets: [
          'Coordinator — Career Sprint 2K26: Coordinated technical coding events, team execution, and logistics.',
          'Coordinator — National Science Day 2024: Organized and supported college-wide technical initiatives.'
        ]
      },
      {
        heading: 'Schooling (CBSE)',
        body: 'Class XII (CBSE, 2023): 86%  •  Class X (CBSE, 2021): 92.4%'
      }
    ]
  },
  {
    id: 'dispatch',
    roman: 'V',
    title: 'Contact',
    subtitle: 'Profiles & Direct Message',
    tagline: 'Open to Software Engineering, Full-Stack & AI Roles',
    isDispatch: true,
    blocks: [
      {
        heading: 'Let’s Connect',
        body: 'Hardworking, disciplined Software Engineer open to SDE, Full-Stack MERN, C++/Systems, and Applied AI engineering roles. Connect directly via any link below or send a message.'
      },
      {
        heading: 'Direct Channels',
        channels: [
          {
            label: 'Email',
            value: 'kbharatr7@gmail.com',
            href: 'mailto:kbharatr7@gmail.com'
          },
          {
            label: 'LinkedIn',
            value: 'linkedin.com/in/bharat-kumar-438827319',
            href: 'https://www.linkedin.com/in/bharat-kumar-438827319'
          },
          {
            label: 'GitHub',
            value: 'github.com/KumarBharat7',
            href: 'https://github.com/KumarBharat7'
          },
          {
            label: 'LeetCode (Knight • 1,219+ Solved • Top 6.01%)',
            value: 'leetcode.com/u/K_Bharat',
            href: 'https://leetcode.com/u/K_Bharat/'
          }
        ]
      }
    ]
  }
];
