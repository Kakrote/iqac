import siteData from "@/data/site.json";
import imagesData from "@/data/images.json";
import ourTeamData from "@/data/ourteam.json";
import naacData from "@/data/naac.json";
import nirfData from "@/data/nirf.json";
import aisheData from "@/data/aishe.json";
import compositionData from "@/data/composition.json";
import strategiesData from "@/data/strategies.json";
import functionsData from "@/data/functions.json";
import benefitsData from "@/data/benefits.json";
import outcomeData from "@/data/outcome.json";
import type { CmsModuleDefinition } from "./types";

export const CMS_MODULES: CmsModuleDefinition[] = [
  {
    slug: "accreditations",
    name: "Accreditations & Rankings",
    shortName: "Accreditations",
    group: "Homepage",
    description:
      "Manage approval badges, accreditation seals, institutional memberships, and ranking logos displayed in the homepage carousel.",
    routePath: "/#outcomes",
    jsonSource: "src/data/site.json",
    dedicatedRoute: "/admin/accreditations",
    itemLabel: "Accreditation Badge",
    fields: [
      { key: "label", label: "Title / Organization", type: "text", required: true, placeholder: "e.g. NAAC A+ Grade" },
      { key: "category", label: "Category", type: "select", options: ["Accreditation", "Ranking", "Approval", "Membership"] },
      { key: "grade", label: "Grade / Year", type: "text", placeholder: "e.g. A+ (2025)" },
      { key: "asset", label: "Badge Image", type: "image", required: true },
      { key: "altText", label: "Alt Text", type: "text", placeholder: "Accessible image description" },
      { key: "linkUrl", label: "Verification URL", type: "url", placeholder: "https://..." },
      { key: "description", label: "Notes / Summary", type: "textarea", placeholder: "Optional citation or validity details" },
      { key: "isFeatured", label: "Featured badge", type: "boolean" },
    ],
  },
  {
    slug: "news",
    name: "News & Events",
    shortName: "News & Events",
    group: "Homepage",
    description: "Publish IQAC announcements, workshops, sustainability events, and university highlights.",
    routePath: "/#sustainability",
    jsonSource: "src/data/site.json",
    itemLabel: "News Item",
    fields: [
      { key: "title", label: "Headline", type: "text", required: true, placeholder: "Event or news title" },
      { key: "category", label: "Category", type: "text", required: true, placeholder: "e.g. IQAC" },
      { key: "date", label: "Published Date", type: "text", required: true, placeholder: "e.g. 24 May 2025" },
      { key: "asset", label: "Cover Image", type: "image" },
      { key: "summary", label: "Summary", type: "textarea", placeholder: "Optional short event summary" },
      { key: "linkUrl", label: "Read More Link", type: "url", placeholder: "https://... or #top" },
    ],
  },
  {
    slug: "videos",
    name: "Videos Gallery",
    shortName: "Videos",
    group: "Homepage",
    description: "Manage video stories, guest talks, and quality assurance highlights.",
    routePath: "/#videos",
    jsonSource: "src/data/site.json",
    itemLabel: "Video Card",
    fields: [
      { key: "title", label: "Speaker / Title", type: "text", required: true, placeholder: "e.g. Prof. Livleen K. Kahlon" },
      { key: "role", label: "Role / Subtitle", type: "text", required: true, placeholder: "e.g. Associate Director TERI" },
      { key: "date", label: "Date", type: "text", required: true, placeholder: "e.g. 23 May 2026" },
      { key: "asset", label: "Thumbnail Image", type: "image" },
      { key: "videoUrl", label: "Video URL", type: "url", placeholder: "https://youtube.com/..." },
    ],
  },
  {
    slug: "leadership",
    name: "Leadership Messages",
    shortName: "Leadership",
    group: "Homepage",
    description: "Curate quotes and messages from University leadership shown in the homepage carousel.",
    routePath: "/#leadership",
    jsonSource: "src/data/site.json",
    itemLabel: "Leadership Quote",
    fields: [
      { key: "name", label: "Leader Name", type: "text", required: true, placeholder: "e.g. Jitender Joshi" },
      { key: "role", label: "Designation", type: "text", required: true, placeholder: "e.g. President" },
      { key: "quote", label: "Message Quote", type: "textarea", required: true, placeholder: "Leadership message text" },
      { key: "asset", label: "Portrait Image", type: "image" },
    ],
  },
  {
    slug: "site-overview",
    name: "Hero, Metrics & Director",
    shortName: "Home Sections",
    group: "Homepage",
    description: "Edit homepage hero copy, IQAC KPI metrics, Vision/Objectives panels, Director message, Quality Statement, and Publications intro.",
    routePath: "/",
    jsonSource: "src/data/site.json",
    itemLabel: "Section Block",
    entryTypes: [
      { value: "hero", label: "Hero Banner" },
      { value: "metric", label: "IQAC Metric" },
      { value: "panel", label: "Vision / Objectives Panel" },
      { value: "director", label: "Director Profile" },
      { value: "statement", label: "Quality Statement" },
      { value: "publications", label: "Publications Intro" },
    ],
    fields: [
      { key: "title", label: "Heading / Value", type: "text", required: true },
      { key: "subtitle", label: "Subtitle / Eyebrow", type: "text" },
      { key: "text", label: "Body Text", type: "textarea" },
      { key: "asset", label: "Section Image", type: "image" },
    ],
  },
  {
    slug: "naac",
    name: "NAAC Documents",
    shortName: "NAAC",
    group: "Rankings & Docs",
    description: "Upload and manage SSR, QIF, AQAR, IIQA, Peer Team Reports, and NAAC Certificates.",
    routePath: "/naac",
    jsonSource: "src/data/naac.json",
    itemLabel: "NAAC Document",
    fields: [
      { key: "title", label: "Document Title", type: "text", required: true, placeholder: "e.g. SSR Cycle 1" },
      { key: "pdf", label: "PDF File", type: "pdf", required: true },
      { key: "preview", label: "Preview Badge Image", type: "image" },
      { key: "featured", label: "Highlight Card (Featured)", type: "boolean" },
    ],
  },
  {
    slug: "nirf",
    name: "NIRF Documents",
    shortName: "NIRF",
    group: "Rankings & Docs",
    description: "Upload and manage NIRF submissions, data sheets, and certificates.",
    routePath: "/nirf",
    jsonSource: "src/data/nirf.json",
    itemLabel: "NIRF Document",
    fields: [
      { key: "title", label: "Document Title", type: "text", required: true, placeholder: "e.g. NIRF Report" },
      { key: "pdf", label: "PDF File", type: "pdf", required: true },
    ],
  },
  {
    slug: "aishe",
    name: "AISHE Documents",
    shortName: "AISHE",
    group: "Rankings & Docs",
    description: "Upload and manage AISHE reports, certificates, and submission records.",
    routePath: "/aishe",
    jsonSource: "src/data/aishe.json",
    itemLabel: "AISHE Document",
    fields: [
      { key: "title", label: "Document Title", type: "text", required: true, placeholder: "e.g. AISHE Report" },
      { key: "pdf", label: "PDF File", type: "pdf", required: true },
    ],
  },
  {
    slug: "our-team",
    name: "Our Team & Criteria Leads",
    shortName: "Our Team",
    group: "Governance",
    description: "Manage IQAC team roster members and university criterion heads.",
    routePath: "/our-team",
    jsonSource: "src/data/ourteam.json",
    itemLabel: "Team / Criterion Entry",
    entryTypes: [
      { value: "member", label: "Team Member" },
      { value: "criterion", label: "Criterion Head" },
    ],
    fields: [
      { key: "name", label: "Name / Criterion Title", type: "text", required: true },
      { key: "role", label: "Role / Designation", type: "text", required: true },
      { key: "initials", label: "Initials or Criterion #", type: "text", placeholder: "e.g. RD or 01" },
      { key: "lead", label: "Lead Team (for Criteria)", type: "text" },
      { key: "tone", label: "Card Tone", type: "select", options: ["team-portrait-blue", "team-portrait-sky"] },
      { key: "asset", label: "Photo", type: "image" },
    ],
  },
  {
    slug: "composition",
    name: "IQAC Composition",
    shortName: "Composition",
    group: "Governance",
    description: "Manage chairperson, administrative heads, teachers, alumni, and external representatives.",
    routePath: "/composition",
    jsonSource: "src/data/composition.json",
    itemLabel: "Composition Member",
    fields: [
      { key: "groupTitle", label: "Committee Group", type: "select", required: true, options: compositionData.groups.map((g) => g.title) },
      { key: "name", label: "Member Name", type: "text", required: true },
      { key: "role", label: "Designation / Role", type: "text", required: true },
      { key: "initials", label: "Initials", type: "text", placeholder: "e.g. DB" },
    ],
  },
  {
    slug: "strategies",
    name: "Strategies & Quality Cycle",
    shortName: "Strategies",
    group: "Governance",
    description: "Manage the 4-stage quality cycle, assurance mechanisms, and strategic goals.",
    routePath: "/strategies",
    jsonSource: "src/data/strategies.json",
    itemLabel: "Strategy Item",
    entryTypes: [
      { value: "cycle", label: "Quality Cycle Step" },
      { value: "mechanism", label: "Assurance Mechanism" },
      { value: "goal", label: "Strategic Goal" },
    ],
    fields: [
      { key: "title", label: "Title / Focus", type: "text", required: true },
      { key: "focus", label: "Focus Tag (for Cycle)", type: "text" },
      { key: "text", label: "Description", type: "textarea", required: true },
    ],
  },
  {
    slug: "functions",
    name: "Functions of IQAC",
    shortName: "Functions",
    group: "Governance",
    description: "Manage the Analyze-Evaluate-Planning-Improve steps and mandated IQAC functions.",
    routePath: "/functions",
    jsonSource: "src/data/functions.json",
    itemLabel: "Function Entry",
    entryTypes: [
      { value: "step", label: "Process Step" },
      { value: "function", label: "IQAC Function" },
    ],
    fields: [
      { key: "title", label: "Step Title (or Short Label)", type: "text", required: true },
      { key: "description", label: "Function / Step Description", type: "textarea", required: true },
    ],
  },
  {
    slug: "benefits",
    name: "Benefits & Contributions",
    shortName: "Benefits",
    group: "Governance",
    description: "Manage the Esprit de Corps statement, IQAC benefits list, and contributions.",
    routePath: "/benefits",
    jsonSource: "src/data/benefits.json",
    itemLabel: "Benefit / Contribution",
    entryTypes: [
      { value: "benefit", label: "Benefit" },
      { value: "contribution", label: "Contribution" },
    ],
    fields: [
      { key: "text", label: "Statement", type: "textarea", required: true },
    ],
  },
  {
    slug: "outcomes",
    name: "Outcomes & Initiatives",
    shortName: "Outcomes",
    group: "Homepage",
    description: "Manage Outcome page badges and IQAC Initiatives cards.",
    routePath: "/outcome",
    jsonSource: "src/data/outcome.json",
    itemLabel: "Outcome Item",
    entryTypes: [
      { value: "badge", label: "Outcome Badge" },
      { value: "initiative", label: "IQAC Initiative" },
    ],
    fields: [
      { key: "title", label: "Label / Title", type: "text", required: true },
      { key: "description", label: "Description (for Initiative)", type: "textarea" },
      { key: "asset", label: "Image / Badge Asset", type: "image", required: true },
      { key: "alt", label: "Alt Text", type: "text" },
    ],
  },
];

export function getModuleDefinition(slug: string): CmsModuleDefinition | undefined {
  return CMS_MODULES.find((m) => m.slug === slug);
}

export interface SeedEntryPayload {
  entryType: string;
  title: string;
  data: Record<string, unknown>;
  sortOrder: number;
}

export function getSeedEntriesForModule(slug: string): SeedEntryPayload[] {
  switch (slug) {
    case "news":
      return siteData.news.items.map((item, idx) => ({
        entryType: "item",
        title: item.title,
        data: { ...item, linkUrl: "#top", summary: "" },
        sortOrder: idx,
      }));
    case "videos":
      return siteData.videos.items.map((item, idx) => ({
        entryType: "item",
        title: item.title,
        data: { ...item, asset: "", videoUrl: "" },
        sortOrder: idx,
      }));
    case "leadership":
      return siteData.leadership.messages.map((item, idx) => ({
        entryType: "item",
        title: item.name,
        data: { ...item, asset: "" },
        sortOrder: idx,
      }));
    case "site-overview": {
      const entries: SeedEntryPayload[] = [];
      let order = 0;
      entries.push({
        entryType: "hero",
        title: siteData.hero.title.join(" "),
        data: {
          title: siteData.hero.title.join("\n"),
          subtitle: siteData.hero.eyebrow,
          text: siteData.hero.intro,
          asset: imagesData.hero.src,
        },
        sortOrder: order++,
      });
      for (const metric of siteData.iqac.metrics) {
        entries.push({
          entryType: "metric",
          title: metric.label,
          data: { title: metric.value, subtitle: metric.label, text: "" },
          sortOrder: order++,
        });
      }
      for (const panel of siteData.iqac.panels) {
        const asset = panel.title === "Vision" ? imagesData.vision.src : imagesData.objectives.src;
        entries.push({
          entryType: "panel",
          title: panel.title,
          data: { title: panel.title, subtitle: "", text: panel.text, asset },
          sortOrder: order++,
        });
      }
      entries.push({
        entryType: "director",
        title: siteData.iqac.director.name,
        data: {
          title: siteData.iqac.director.name,
          subtitle: siteData.iqac.director.role,
          text: siteData.iqac.director.text,
          asset: "",
        },
        sortOrder: order++,
      });
      entries.push({
        entryType: "statement",
        title: siteData.statement.title.join(" "),
        data: {
          title: siteData.statement.title.join("\n"),
          subtitle: siteData.statement.action,
          text: siteData.statement.text,
          asset: "",
        },
        sortOrder: order++,
      });
      entries.push({
        entryType: "publications",
        title: siteData.publications.title.join(" "),
        data: {
          title: siteData.publications.title.join("\n"),
          subtitle: "",
          text: siteData.publications.text,
          asset: "",
        },
        sortOrder: order++,
      });
      return entries;
    }
    case "naac":
      return naacData.documents.map((doc, idx) => ({
        entryType: "item",
        title: doc.title,
        data: { ...doc },
        sortOrder: idx,
      }));
    case "nirf":
      return nirfData.documents.map((doc, idx) => ({
        entryType: "item",
        title: doc.title,
        data: { ...doc },
        sortOrder: idx,
      }));
    case "aishe":
      return aisheData.documents.map((doc, idx) => ({
        entryType: "item",
        title: doc.title,
        data: { ...doc },
        sortOrder: idx,
      }));
    case "our-team": {
      const members = ourTeamData.members.map((m, idx) => ({
        entryType: "member",
        title: m.name,
        data: { ...m, asset: "" },
        sortOrder: idx,
      }));
      const criteria = ourTeamData.criteria.items.map((c, idx) => ({
        entryType: "criterion",
        title: c.title,
        data: { name: c.title, initials: c.number, lead: c.lead, role: c.role },
        sortOrder: members.length + idx,
      }));
      return [...members, ...criteria];
    }
    case "composition": {
      const entries: SeedEntryPayload[] = [];
      let order = 0;
      for (const group of compositionData.groups) {
        for (const member of group.members as Array<{ initials: string; name: string; role: string }>) {
          entries.push({
            entryType: "item",
            title: member.name,
            data: { groupTitle: group.title, ...member },
            sortOrder: order++,
          });
        }
      }
      return entries;
    }
    case "strategies": {
      const entries: SeedEntryPayload[] = [];
      let order = 0;
      for (const step of strategiesData.cycle) {
        entries.push({
          entryType: "cycle",
          title: step.title,
          data: { title: step.title, focus: step.focus, text: step.description },
          sortOrder: order++,
        });
      }
      for (const mech of strategiesData.mechanisms.items) {
        entries.push({
          entryType: "mechanism",
          title: mech.slice(0, 60),
          data: { title: mech.slice(0, 60), text: mech },
          sortOrder: order++,
        });
      }
      for (const goal of strategiesData.strategies.items) {
        entries.push({
          entryType: "goal",
          title: goal.title,
          data: { title: goal.title, text: goal.text },
          sortOrder: order++,
        });
      }
      return entries;
    }
    case "functions": {
      const steps = functionsData.process.steps.map((s, idx) => ({
        entryType: "step",
        title: s.title,
        data: { title: s.title, description: s.description },
        sortOrder: idx,
      }));
      const items = functionsData.functions.items.map((fn, idx) => ({
        entryType: "function",
        title: `Function ${idx + 1}`,
        data: { title: `Function ${idx + 1}`, description: fn },
        sortOrder: steps.length + idx,
      }));
      return [...steps, ...items];
    }
    case "benefits": {
      const benefits = benefitsData.benefits.items.map((text, idx) => ({
        entryType: "benefit",
        title: text,
        data: { text },
        sortOrder: idx,
      }));
      const contributions = benefitsData.contributions.items.map((text, idx) => ({
        entryType: "contribution",
        title: text.slice(0, 60),
        data: { text },
        sortOrder: benefits.length + idx,
      }));
      return [...benefits, ...contributions];
    }
    case "outcomes": {
      const badges = outcomeData.hero.badges.map((b, idx) => ({
        entryType: "badge",
        title: b.label,
        data: { title: b.label, asset: b.asset, alt: b.label, description: "" },
        sortOrder: idx,
      }));
      const initiatives = outcomeData.initiatives.items.map((item, idx) => ({
        entryType: "initiative",
        title: item.title,
        data: { ...item },
        sortOrder: badges.length + idx,
      }));
      return [...badges, ...initiatives];
    }
    default:
      return [];
  }
}
