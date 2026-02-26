import { db } from "..";
import { users, feeds, feedFollows } from "../schema";
import { type User } from "./users.js";
import { type Feed } from "./feeds.js";
import { DrizzleQueryError, sql } from "drizzle-orm";

export type FeedFollow = typeof feedFollows.$inferSelect;
export type CompleteFeedFollow =
  FeedFollow & {
  userName: string,
  feedName: string
}
export type BasicFeedFollow = {
    id: string | null,
    userName: string,
    feedName: string
}

export async function createFeedFollow(user: User, feed: Feed)
  : Promise<CompleteFeedFollow[]> {
  let newFeedFollow;
  try{
    [newFeedFollow] = await db
    .insert(feedFollows)
    .values({
      userId: user.id,
      feedId: feed.id
    }).returning();
  }
  catch (error){
    if (error instanceof DrizzleQueryError){
      throw Error("Follow already registered.");
    }
    throw error;
  }
  const result = await db
  .select({
    id: feedFollows.id,
    createdAt: feedFollows.createdAt,
    updatedAt: feedFollows.updatedAt,
    userId: feedFollows.userId,
    feedId: feedFollows.feedId,
    userName: users.name,
    feedName: feeds.name
  }).from(feedFollows)
  .where(sql`${feedFollows.id} = ${newFeedFollow.id}`)
  .innerJoin(users, sql`${users.id} = ${feedFollows.userId}`)
  .innerJoin(feeds, sql`${feeds.id} = ${feedFollows.feedId}`);
  return result;
}

export async function getFeedFollowsForUser(user: User): Promise<BasicFeedFollow[]> {
  const result = await db.select({
    id: feedFollows.id,
    userName: users.name,
    feedName: feeds.name
  }).from(users)
  .where(sql`${users.id} = ${user.id}`)
  .leftJoin(feedFollows, sql`${users.id} = ${feedFollows.userId}`)
  .innerJoin(feeds, sql`${feedFollows.feedId} = ${feeds.id}`);
  return result;
}

export async function getFeedFollows(): Promise<FeedFollow[]> {
  return await db.select().from(feedFollows);
}

export async function deleteFeedFollows(){
  await db.delete(feedFollows);
  return;
}

export async function removeFeedFollow(userId: string, feedId: string){
  await db.delete(feedFollows).where(sql`${feedFollows.userId} = ${userId} AND ${feedFollows.feedId} = ${feedId}`);
  return;
}