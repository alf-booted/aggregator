import { db } from "..";
import { users, feeds, posts, feedFollows } from "../schema.js";
import { User } from "./users";
//import { getFeedFollowsForUser, BasicFeedFollow } from "./feedfollows";
import { DrizzleQueryError, getTableColumns, sql } from "drizzle-orm";

export type Post = typeof posts.$inferSelect; // feeds is the table object in schema.ts
export type Postable = {
  title: string;
  url: string;
  description: string;
  publishedAt: Date;
  feedId: string;
}

export async function createPost(pa: Postable): Promise<Post[]> {
  //console.log(pa);
  let result;
  try {
    result = await db
    .insert(posts)
    .values({
      title: pa.title,
      url: pa.url,
      description: pa.description,
      publishedAt: pa.publishedAt,
      feedId: pa.feedId
    });
  }
  catch (error){
    if (error instanceof DrizzleQueryError){
      throw Error("Duplicate URL found.");
    }
    throw error;
  }
  return result;
}

export async function getPostsForUser(user: User, limit: number = Number.NaN): Promise<Post[]> {
  //const feedFollows: BasicFeedFollow[] = await getFeedFollowsForUser(user);
  let query = db
  .select({
    ...getTableColumns(posts)
  }).from(users)
  .where(sql`${users.id} = ${user.id}`)
  .innerJoin(feedFollows, sql`${users.id} = ${feedFollows.userId}`)
  .innerJoin(posts, sql`${feedFollows.feedId} = ${posts.feedId}`)
  .orderBy(sql`${posts.publishedAt} DESC`);
  if (!Number.isNaN(limit)){
    return await query.limit(limit);
  }
  return await query;
}

export async function getPostURLs(): Promise<string[]> {
  const result = await db
  .select({url: posts.url})
  .from(posts);
  return result.map((r) => {return r.url;});
}