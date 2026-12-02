// Sole source of cards in Selected Work. Add, edit, or remove projects here.
// Optional integer `order` controls display order; otherwise source order is kept.
export const MANUAL_PROJECTS = [
  {
    id: "lumex",
    title: "Lumex",
    category: "AI · Personal assistant",
    description: "A personal AI assistant exploring a more capable, conversational experience.",
    preview: "assets/images/projects/lumex.webp",
    previewAlt: "Lumex application screenshot",
    focus: ["Conversational AI", "Assistant ecosystem", "OS-control vision"],
    workflow: "lumex",
    caseStudy: [
      { title: "Role", body: "Independently planned, designed, and developed Lumex, a multi-model AI assistant application. Responsible for frontend development, user interface design, real AI API integration, and implementing task-oriented AI model selection and switching." },
      { title: "Technology stack", body: "HTML5, CSS3, Vanilla JavaScript (ES6+), AI API Integration, Asynchronous JavaScript (Fetch API), DOM Manipulation and Event Handling, Responsive Web Design" },
      { title: "Shipped features", body: "Pending your verified feature list. The interactive preview below is a local portfolio prototype, not a claim about the production app." },
      { title: "Technical challenge", body: "Integrating real AI APIs into a unified conversational interface while supporting multiple AI models. A key challenge was implementing model selection and switching based on different task requirements while maintaining a consistent user experience across the application." },
      { title: "Outcome", body: "Successfully developed Lumex as a functional multi-model AI assistant that connects with real AI services and allows users to switch between available models according to their needs. The project demonstrates practical API integration, asynchronous programming, and the development of interactive AI-powered web applications." },
      { title: "Long-term vision", body: "Grow toward ecosystem management and operating-system control. These are project ambitions, not a claim that every capability is already shipped." }
    ],
    github: "https://github.com/sabbirhossainrafat/Lumex",
    demo: null
  },
  {
    id: "drift-stream",
    title: "Drift Stream",
    category: "Web · Streaming",
    description: "A web-based TV and streaming project exploring modern application design and digital viewing experiences.",
    preview: "assets/images/projects/drift-stream.webp",
    previewAlt: "Drift Stream application screenshot",
    focus: ["Streaming experience", "Web application", "Digital media"],
    workflow: "drift-stream",
    caseStudy: [
      { title: "Role", body: "Independently planned, designed, and developed Drift Stream, a live TV streaming application. Responsible for frontend development, interface design, channel browsing functionality, and implementing the user-facing streaming experience." },
      { title: "Technology stack", body: "HTML5, CSS3, Vanilla JavaScript (ES6+), Live TV Stream Integration, DOM Manipulation and Event Handling, Responsive Web Design." },
      { title: "Shipped features", body: "Pending your verified feature list. The interactive preview below is a local portfolio prototype, not a claim about the production app." },
      { title: "Technical challenge", body: "Building a unified television streaming experience that allows users to browse different channels and access live streams through an organized interface. The main challenge was coordinating channel selection with the streaming experience while maintaining intuitive navigation and a consistent viewing interface." },
      { title: "Outcome", body: "Successfully developed Drift Stream as a functional live TV streaming application where users can browse and watch available television channels. The project demonstrates practical media integration, interactive content navigation, and the development of a browser-based streaming application." }
    ],
    github: "https://github.com/sabbirhossainrafat/Drift_Stream",
    demo: "https://driftstream-f3z93t7dr-ra-fi-t.vercel.app/"
  },
  {
    id: "library-management-system",
    title: "Library",
    category: "Software · Organization",
    description: "A software project focused on organizing library information and day-to-day operations digitally.",
    preview: "assets/images/projects/library.webp",
    previewAlt: "Library educational application (Studia) screenshot",
    focus: ["Library operations", "Information organization", "Digital management"],
    workflow: "library",
    caseStudy: [
      { title: "Role", body: "Independently planned, designed, and developed Library, a digital educational library application. Responsible for frontend development, interface design, educational information organization, and implementing browser-based local data management." },
      { title: "Technology stack", body: "HTML5, CSS3, Vanilla JavaScript (ES6+), Browser LocalStorage, DOM Manipulation and Event Handling, Responsive Web Design." },
      { title: "Shipped features", body: "Pending your verified feature list. The interactive preview below is a local portfolio prototype, not a claim about the production app." },
      { title: "Technical challenge", body: "Developing an educational information management application that allows users to organize and retain their information without depending on a remote database. The key challenge was implementing browser-based data persistence through LocalStorage so that saved information remains available across page reloads and subsequent visits in the same browser." },
      { title: "Outcome", body: "Successfully developed Library as a functional educational library application that enables users to organize and store education-related information locally. The project demonstrates client-side data persistence, structured information management, and the development of practical browser-based applications without requiring a remote database." }
    ],
    github: "https://github.com/sabbirhossainrafat/Library",
    demo: null
  }
];
