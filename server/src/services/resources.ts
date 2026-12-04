import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';

export interface ResourceGuideSummary {
  slug: string;
  title: string;
  description: string;
  category: string;
  city: string;
  githubUrl: string;
  status: string;
}

export interface ResourceGuideDetail extends ResourceGuideSummary {
  markdownContent: string;
}

function resolveResourcesDir(): string {
  const candidates = [
    path.resolve(process.cwd(), 'content/resources'),
    path.resolve(process.cwd(), '../content/resources'),
    path.resolve(process.cwd(), '../../content/resources'),
  ];
  return candidates[0];
}

async function findExistingResourcesDir(): Promise<string | null> {
  const candidates = [
    path.resolve(process.cwd(), 'content/resources'),
    path.resolve(process.cwd(), '../content/resources'),
    path.resolve(process.cwd(), '../../content/resources'),
  ];

  for (const dir of candidates) {
    try {
      const stat = await fs.stat(dir);
      if (stat.isDirectory()) return dir;
    } catch {
      // try next candidate
    }
  }
  return null;
}

export async function listPublishedResources(): Promise<ResourceGuideSummary[]> {
  const dir = await findExistingResourcesDir();
  if (!dir) return [];

  const entries = await fs.readdir(dir);
  const mdFiles = entries.filter((f) => f.endsWith('.md'));

  const guides: ResourceGuideSummary[] = [];
  for (const file of mdFiles) {
    const raw = await fs.readFile(path.join(dir, file), 'utf8');
    const parsed = matter(raw);
    const status = String(parsed.data.status || 'published');
    if (status !== 'published') continue;

    guides.push({
      slug: file.replace(/\.md$/, ''),
      title: String(parsed.data.title || file.replace(/\.md$/, '')),
      description: String(parsed.data.description || ''),
      category: String(parsed.data.category || 'general'),
      city: String(parsed.data.city || 'all'),
      githubUrl: String(parsed.data.githubUrl || ''),
      status,
    });
  }

  return guides.sort((a, b) => a.title.localeCompare(b.title));
}

export async function getPublishedResourceBySlug(
  slug: string
): Promise<ResourceGuideDetail | null> {
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeSlug) return null;

  const dir = (await findExistingResourcesDir()) || resolveResourcesDir();
  const filePath = path.join(dir, `${safeSlug}.md`);

  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = matter(raw);
    const status = String(parsed.data.status || 'published');
    if (status !== 'published') return null;

    return {
      slug: safeSlug,
      title: String(parsed.data.title || safeSlug),
      description: String(parsed.data.description || ''),
      category: String(parsed.data.category || 'general'),
      city: String(parsed.data.city || 'all'),
      githubUrl: String(parsed.data.githubUrl || ''),
      status,
      markdownContent: parsed.content,
    };
  } catch {
    return null;
  }
}
