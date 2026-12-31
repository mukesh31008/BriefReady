// Optional user-triggered sample requests so testers can try BriefReady in one click.
// These are NEVER auto-submitted or shown as fake analysis results.

export const SAMPLE_REQUESTS = [
  {
    id: 'restaurant',
    label: 'Restaurant Website',
    tag: 'Incomplete',
    text: 'Build a modern website for a restaurant quickly. Include online booking and a menu page. I will provide the logo.',
  },
  {
    id: 'ecommerce',
    label: 'Conflicting E-Commerce',
    tag: 'Conflicts',
    text: 'We need a simple static website with no backend ASAP. Include online payments, user accounts, an admin dashboard, multi-language support, and product search. Low-cost budget please. We will provide everything, but can you also write the copy and design a logo?',
  },
  {
    id: 'saas-complete',
    label: 'Detailed SaaS Brief',
    tag: 'Well-Scoped',
    text: 'Build a 5-page marketing website and landing page for our B2B analytics tool targeting startups. Stack: Next.js and Tailwind CSS, hosted on Vercel by our team. Budget: $8,500. Target launch date: March 15, 2027. Mobile responsive across phone, tablet, and desktop. Colour palette: #0F172A navy and #4F46E5 indigo with Inter font. We will provide all written content, photography, brand guidelines, and logo. Include a contact form and pricing page. Acceptance criteria: approved when Lighthouse score is above 90 and all 5 pages pass QA. No maintenance needed after handover.',
  },
  {
    id: 'short',
    label: 'Very Short Note',
    tag: 'Minimal',
    text: 'Need a clean, professional portfolio website ASAP.',
  },
];
