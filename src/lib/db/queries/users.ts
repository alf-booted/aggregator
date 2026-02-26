import { db } from "..";
import { users } from "../schema";
import { DrizzleQueryError, sql } from "drizzle-orm";

export type User = typeof users.$inferSelect;

export async function createUser(name: string): Promise<User[]> {
  let result;
  try {result = await db.insert(users).values({ name: name }).returning();}
  catch(error){
    if (error instanceof DrizzleQueryError){
      throw Error("User already registered.");
    }
    throw error;
  }
  return result;
}

export async function getUser(name: string): Promise<User[]> {
  const result = await db.select().from(users).where(sql`${users.name} = ${name}`);
  return result;
}

export async function getUserById(userId: string): Promise<User[]> {
  const result = await db.select().from(users).where(sql`${users.id} = ${userId}`);
  return result;
}

export async function deleteUsers() {
  await db.delete(users);
  return;
}

export async function getUsers(): Promise<User[]> {
  return await db.select().from(users);
}