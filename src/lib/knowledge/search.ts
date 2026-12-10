import "server-only";
import { db } from "@/lib/db";
import { extractKeywords, keywordHits } from "./keywords";

export type Passage = { id: string; docId: string; docTitle: string; heading: string; content: string; rank: number };

// Finds the passages that best match the question.
// 1) PostgreSQL full-text search (English stemming: "whitening" also finds "whiten").
// 2) If nothing matches (other language, typos), a keyword match as a fallback.
export async function searchKnowledge(question: string, limit = 5): Promise<Passage[]> {
  const keywords = extractKeywords(question);
  if (!keywords.length) return [];
  const orQuery = keywords.join(" OR ");

  const ranked = await db.$queryRaw<Passage[]>`
    SELECT c.id, c."docId", d.title AS "docTitle", c.heading, c.content,
           ts_rank_cd(
             setweight(to_tsvector('english', c.heading), 'A') || setweight(to_tsvector('english', c.content), 'B'),
             websearch_to_tsquery('english', ${orQuery})
           ) AS rank
    FROM "KnowledgeChunk" c
    JOIN "KnowledgeDoc" d ON d.id = c."docId"
    WHERE (setweight(to_tsvector('english', c.heading), 'A') || setweight(to_tsvector('english', c.content), 'B'))
          @@ websearch_to_tsquery('english', ${orQuery})
    ORDER BY rank DESC, d."createdAt" DESC
    LIMIT ${limit * 4}`;
  if (ranked.length) {
    // Re-rank: passages that contain more of the question's words win over a single strong heading match.
    return ranked
      .map((p) => ({ ...p, rank: Number(p.rank) * (1 + keywordHits(`${p.heading} ${p.content}`, keywords)) }))
      .sort((a, b) => b.rank - a.rank)
      .slice(0, limit);
  }

  const patterns = keywords.slice(0, 6).map((k) => `%${k}%`);
  const loose = await db.$queryRaw<Passage[]>`
    SELECT c.id, c."docId", d.title AS "docTitle", c.heading, c.content, 0.01 AS rank
    FROM "KnowledgeChunk" c
    JOIN "KnowledgeDoc" d ON d.id = c."docId"
    WHERE (c.heading || ' ' || c.content) ILIKE ANY (${patterns})
    LIMIT ${limit}`;
  return loose.map((p) => ({ ...p, rank: Number(p.rank) }));
}
