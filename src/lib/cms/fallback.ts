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
import { listAccreditations } from "./accreditations";
import { listModuleEntries } from "./entries";
import type { AccreditationBadgePublic, CmsEntryRecord } from "./types";

export interface CmsLoadResult<T> {
  source: "api" | "json-fallback";
  data: T;
  error?: string;
}

async function fetchExternalApiIfConfigured<T>(path: string): Promise<T | null> {
  const base = process.env.NEXT_PUBLIC_CMS_API_URL?.trim();
  if (!base) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${base.replace(/\/$/, "")}${path}`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`CMS API responded with HTTP ${res.status}`);
    }
    const json = (await res.json()) as { ok?: boolean; data?: T };
    if (json && json.ok === false) {
      throw new Error("CMS API returned ok=false");
    }
    return (json?.data ?? (json as unknown as T)) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function getAccreditationsWithFallback(): Promise<
  CmsLoadResult<AccreditationBadgePublic[]>
> {
  const jsonFallback: AccreditationBadgePublic[] = siteData.accreditation.badges.map((b) => ({
    label: b.label,
    asset: b.asset,
    altText: b.label,
  }));

  try {
    const external = await fetchExternalApiIfConfigured<AccreditationBadgePublic[]>(
      "/api/cms/accreditations?published=true",
    );
    if (external) {
      return { source: "api", data: external };
    }

    const rows = await listAccreditations({ publishedOnly: true });
    return {
      source: "api",
      data: rows.map((row) => ({
        id: row.id,
        label: row.label,
        asset: row.asset,
        category: row.category,
        grade: row.grade,
        altText: row.altText || row.label,
        description: row.description,
        linkUrl: row.linkUrl,
        isFeatured: row.isFeatured,
      })),
    };
  } catch (error) {
    return {
      source: "json-fallback",
      data: jsonFallback,
      error: error instanceof Error ? error.message : "CMS API unavailable",
    };
  }
}

async function loadEntriesSafe(moduleSlug: string): Promise<CmsEntryRecord[]> {
  const external = await fetchExternalApiIfConfigured<CmsEntryRecord[]>(
    `/api/cms/modules/${moduleSlug}?published=true`,
  );
  if (external) return external;
  return listModuleEntries(moduleSlug, { publishedOnly: true });
}

export async function getNewsWithFallback() {
  try {
    const entries = await loadEntriesSafe("news");
    return {
      source: "api" as const,
      data: {
        ...siteData.news,
        items: entries.map((e) => ({
          category: String(e.data.category ?? "IQAC"),
          date: String(e.data.date ?? ""),
          title: String(e.data.title ?? e.title),
          asset: e.data.asset ? String(e.data.asset) : undefined,
          linkUrl: e.data.linkUrl ? String(e.data.linkUrl) : undefined,
        })),
      },
    };
  } catch {
    return { source: "json-fallback" as const, data: siteData.news };
  }
}

export async function getVideosWithFallback() {
  try {
    const entries = await loadEntriesSafe("videos");
    return {
      source: "api" as const,
      data: {
        ...siteData.videos,
        items: entries.map((e) => ({
          date: String(e.data.date ?? ""),
          role: String(e.data.role ?? ""),
          title: String(e.data.title ?? e.title),
          asset: e.data.asset ? String(e.data.asset) : undefined,
          videoUrl: e.data.videoUrl ? String(e.data.videoUrl) : undefined,
        })),
      },
    };
  } catch {
    return { source: "json-fallback" as const, data: siteData.videos };
  }
}

export async function getLeadershipWithFallback() {
  try {
    const entries = await loadEntriesSafe("leadership");
    return {
      source: "api" as const,
      data: {
        ...siteData.leadership,
        messages: entries.map((e) => ({
          quote: String(e.data.quote ?? ""),
          name: String(e.data.name ?? e.title),
          role: String(e.data.role ?? ""),
          asset: e.data.asset ? String(e.data.asset) : undefined,
        })),
      },
    };
  } catch {
    return {
      source: "json-fallback" as const,
      data: {
        ...siteData.leadership,
        messages: siteData.leadership.messages.map((m) => ({ ...m, asset: undefined })),
      },
    };
  }
}

export async function getSiteOverviewWithFallback() {
  const fallback = {
    hero: { ...siteData.hero, asset: imagesData.hero.src, alt: imagesData.hero.alt },
    metrics: siteData.iqac.metrics,
    panels: siteData.iqac.panels.map((p) => ({
      ...p,
      asset: p.title === "Vision" ? imagesData.vision.src : imagesData.objectives.src,
      alt: p.title === "Vision" ? imagesData.vision.alt : imagesData.objectives.alt,
    })),
    director: { ...siteData.iqac.director, asset: "" },
    statement: { ...siteData.statement, asset: "" },
    publications: { ...siteData.publications, asset: "" },
  };

  try {
    const entries = await loadEntriesSafe("site-overview");
    if (entries.length === 0) return { source: "api" as const, data: fallback };

    const hero = entries.find((e) => e.entryType === "hero");
    const metrics = entries.filter((e) => e.entryType === "metric");
    const panels = entries.filter((e) => e.entryType === "panel");
    const director = entries.find((e) => e.entryType === "director");
    const statement = entries.find((e) => e.entryType === "statement");
    const publications = entries.find((e) => e.entryType === "publications");

    return {
      source: "api" as const,
      data: {
        hero: hero
          ? {
              eyebrow: String(hero.data.subtitle ?? fallback.hero.eyebrow),
              title: String(hero.data.title ?? fallback.hero.title.join("\n"))
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
              intro: String(hero.data.text ?? fallback.hero.intro),
              asset: String(hero.data.asset || fallback.hero.asset),
              alt: fallback.hero.alt,
            }
          : fallback.hero,
        metrics: metrics.length
          ? metrics.map((m) => ({
              value: String(m.data.title ?? ""),
              label: String(m.data.subtitle ?? m.title),
            }))
          : fallback.metrics,
        panels: panels.length
          ? panels.map((p) => ({
              title: String(p.data.title ?? p.title),
              text: String(p.data.text ?? ""),
              asset: String(
                p.data.asset ||
                  (String(p.data.title ?? p.title) === "Vision"
                    ? imagesData.vision.src
                    : imagesData.objectives.src),
              ),
              alt: String(p.data.title ?? p.title),
            }))
          : fallback.panels,
        director: director
          ? {
              name: String(director.data.title ?? fallback.director.name),
              role: String(director.data.subtitle ?? fallback.director.role),
              text: String(director.data.text ?? fallback.director.text),
              asset: String(director.data.asset ?? ""),
            }
          : fallback.director,
        statement: statement
          ? {
              title: String(statement.data.title ?? fallback.statement.title.join("\n"))
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
              action: String(statement.data.subtitle ?? fallback.statement.action),
              text: String(statement.data.text ?? fallback.statement.text),
              asset: String(statement.data.asset ?? ""),
            }
          : fallback.statement,
        publications: publications
          ? {
              title: String(publications.data.title ?? fallback.publications.title.join("\n"))
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
              text: String(publications.data.text ?? fallback.publications.text),
              asset: String(publications.data.asset ?? ""),
            }
          : fallback.publications,
      },
    };
  } catch {
    return { source: "json-fallback" as const, data: fallback };
  }
}

export async function getNaacDocsWithFallback() {
  try {
    const entries = await loadEntriesSafe("naac");
    return {
      source: "api" as const,
      data: {
        ...naacData,
        documents: entries.map((e) => ({
          title: String(e.data.title ?? e.title),
          pdf: String(e.data.pdf ?? "#"),
          preview: String(e.data.preview ?? ""),
          featured: Boolean(e.data.featured),
        })),
      },
    };
  } catch {
    return { source: "json-fallback" as const, data: naacData };
  }
}

export async function getNirfDocsWithFallback() {
  try {
    const entries = await loadEntriesSafe("nirf");
    return {
      source: "api" as const,
      data: {
        ...nirfData,
        documents: entries.map((e) => ({
          title: String(e.data.title ?? e.title),
          pdf: String(e.data.pdf ?? "#"),
        })),
      },
    };
  } catch {
    return { source: "json-fallback" as const, data: nirfData };
  }
}

export async function getAisheDocsWithFallback() {
  try {
    const entries = await loadEntriesSafe("aishe");
    return {
      source: "api" as const,
      data: {
        ...aisheData,
        documents: entries.map((e) => ({
          title: String(e.data.title ?? e.title),
          pdf: String(e.data.pdf ?? "#"),
        })),
      },
    };
  } catch {
    return { source: "json-fallback" as const, data: aisheData };
  }
}

export async function getOurTeamWithFallback() {
  try {
    const entries = await loadEntriesSafe("our-team");
    const members = entries.filter((e) => e.entryType === "member");
    const criteria = entries.filter((e) => e.entryType === "criterion");
    return {
      source: "api" as const,
      data: {
        ...ourTeamData,
        members: members.map((m) => ({
          initials: String(m.data.initials ?? m.title.slice(0, 2).toUpperCase()),
          name: String(m.data.name ?? m.title),
          role: String(m.data.role ?? ""),
          tone: String(m.data.tone ?? "team-portrait-blue"),
          asset: m.data.asset ? String(m.data.asset) : undefined,
        })),
        criteria: {
          ...ourTeamData.criteria,
          items: criteria.map((c, idx) => ({
            number: String(c.data.initials ?? String(idx + 1).padStart(2, "0")),
            title: String(c.data.name ?? c.title),
            lead: String(c.data.lead ?? ""),
            role: String(c.data.role ?? "Criterion lead"),
          })),
        },
      },
    };
  } catch {
    return {
      source: "json-fallback" as const,
      data: {
        ...ourTeamData,
        members: ourTeamData.members.map((m) => ({ ...m, asset: undefined })),
      },
    };
  }
}

export async function getCompositionWithFallback() {
  try {
    const entries = await loadEntriesSafe("composition");
    const groupsMap = new Map<string, Array<{ initials: string; name: string; role: string }>>();
    for (const g of compositionData.groups) {
      groupsMap.set(g.title, []);
    }
    for (const entry of entries) {
      const groupTitle = String(entry.data.groupTitle ?? "External Members");
      if (!groupsMap.has(groupTitle)) groupsMap.set(groupTitle, []);
      groupsMap.get(groupTitle)!.push({
        initials: String(entry.data.initials ?? entry.title.slice(0, 2).toUpperCase()),
        name: String(entry.data.name ?? entry.title),
        role: String(entry.data.role ?? ""),
      });
    }
    return {
      source: "api" as const,
      data: {
        ...compositionData,
        groups: Array.from(groupsMap.entries()).map(([title, members]) => ({ title, members })),
      },
    };
  } catch {
    return { source: "json-fallback" as const, data: compositionData };
  }
}

export async function getStrategiesWithFallback() {
  try {
    const entries = await loadEntriesSafe("strategies");
    const cycle = entries.filter((e) => e.entryType === "cycle");
    const mechanisms = entries.filter((e) => e.entryType === "mechanism");
    const goals = entries.filter((e) => e.entryType === "goal");
    return {
      source: "api" as const,
      data: {
        ...strategiesData,
        cycle: cycle.map((c) => ({
          title: String(c.data.title ?? c.title),
          description: String(c.data.text ?? ""),
          focus: String(c.data.focus ?? "Quality"),
        })),
        mechanisms: {
          ...strategiesData.mechanisms,
          items: mechanisms.map((m) => String(m.data.text ?? m.title)),
        },
        strategies: {
          ...strategiesData.strategies,
          items: goals.map((g) => ({
            title: String(g.data.title ?? g.title),
            text: String(g.data.text ?? ""),
          })),
        },
      },
    };
  } catch {
    return { source: "json-fallback" as const, data: strategiesData };
  }
}

export async function getFunctionsWithFallback() {
  try {
    const entries = await loadEntriesSafe("functions");
    const steps = entries.filter((e) => e.entryType === "step");
    const funcs = entries.filter((e) => e.entryType === "function");
    return {
      source: "api" as const,
      data: {
        ...functionsData,
        process: {
          ...functionsData.process,
          steps: steps.map((s) => ({
            title: String(s.data.title ?? s.title),
            description: String(s.data.description ?? ""),
          })),
        },
        functions: {
          ...functionsData.functions,
          items: funcs.map((f) => String(f.data.description ?? f.title)),
        },
      },
    };
  } catch {
    return { source: "json-fallback" as const, data: functionsData };
  }
}

export async function getBenefitsWithFallback() {
  try {
    const entries = await loadEntriesSafe("benefits");
    const benefits = entries.filter((e) => e.entryType === "benefit");
    const contributions = entries.filter((e) => e.entryType === "contribution");
    return {
      source: "api" as const,
      data: {
        ...benefitsData,
        benefits: {
          ...benefitsData.benefits,
          items: benefits.map((b) => String(b.data.text ?? b.title)),
        },
        contributions: {
          ...benefitsData.contributions,
          items: contributions.map((c) => String(c.data.text ?? c.title)),
        },
      },
    };
  } catch {
    return { source: "json-fallback" as const, data: benefitsData };
  }
}

export async function getOutcomeWithFallback() {
  try {
    const entries = await loadEntriesSafe("outcomes");
    const badges = entries.filter((e) => e.entryType === "badge");
    const initiatives = entries.filter((e) => e.entryType === "initiative");
    return {
      source: "api" as const,
      data: {
        ...outcomeData,
        hero: {
          ...outcomeData.hero,
          badges: badges.map((b) => ({
            label: String(b.data.title ?? b.title),
            asset: String(b.data.asset ?? "/assests/badges/naac.png"),
          })),
        },
        initiatives: {
          ...outcomeData.initiatives,
          items: initiatives.map((i) => ({
            title: String(i.data.title ?? i.title),
            description: String(i.data.description ?? ""),
            asset: String(i.data.asset ?? "/assests/bg/vission.jpg"),
            alt: String(i.data.alt ?? i.title),
          })),
        },
      },
    };
  } catch {
    return { source: "json-fallback" as const, data: outcomeData };
  }
}
