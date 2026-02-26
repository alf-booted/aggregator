import { db } from "..";
import { feedFollows, feeds } from "../schema";
import { DrizzleQueryError, sql } from "drizzle-orm";

export type Feed = typeof feeds.$inferSelect; // feeds is the table object in schema.ts

export async function createFeed(name: string, url: string, userId: string): Promise<Feed[]> {
  let result;
    try {result = await db.insert(feeds).values({ name: name, url: url, userId: userId }).returning();}
    catch(error){
      if (error instanceof DrizzleQueryError){
        throw Error("Feed already registered.");
      }
      throw error;
    }
  return result;
}

export async function getFeedByURL(url: string): Promise<Feed[]> {
  const result = await db.select().from(feeds).where(sql`${feeds.url} = ${url}`);
  return result;
}

export async function deleteFeeds() {
  await db.delete(feeds);
  return;
}

export async function getFeeds(): Promise<Feed[]> {
  return await db.select().from(feeds);
}

export async function markFeedFetched(id: string) {
  await db.update(feeds)
  .set({
    updatedAt: sql`NOW()`,
    lastFetchedAt: sql`NOW()`
  }).where(
    sql`${feeds.id} = ${id}`
  );
  return;
}

export async function getNextFeedToFetch(): Promise<Feed | undefined> {
  const results = await db.select().from(feeds).orderBy(sql`${feeds.lastFetchedAt} ASC NULLS FIRST`).limit(1);
  if (results.length === 0){
    return undefined;
  }
  return results[0];
}