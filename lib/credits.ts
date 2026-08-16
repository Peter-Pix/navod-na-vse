import { db } from '@/db';
import { userCredits, users } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export interface CreditStatus {
  used: number;
  max: number;
  remaining: number;
  hasCredits: boolean;
}

export async function getCreditStatus(userId: number): Promise<CreditStatus> {
  const today = new Date().toISOString().split('T')[0];
  
  let record = await db
    .select()
    .from(userCredits)
    .where(and(eq(userCredits.userId, userId), eq(userCredits.date, today)))
    .get();

  if (!record) {
    const [newRecord] = await db.insert(userCredits).values({
      userId,
      date: today,
      usedCount: 0,
      maxCount: 3,
    }).returning();
    record = newRecord;
  }

  return {
    used: record.usedCount,
    max: record.maxCount,
    remaining: Math.max(0, record.maxCount - record.usedCount),
    hasCredits: record.usedCount < record.maxCount,
  };
}

export async function consumeCredit(userId: number): Promise<CreditStatus> {
  const today = new Date().toISOString().split('T')[0];
  
  const record = await db
    .select()
    .from(userCredits)
    .where(and(eq(userCredits.userId, userId), eq(userCredits.date, today)))
    .get();

  if (!record) {
    return await getCreditStatus(userId);
  }

  if (record.usedCount >= record.maxCount) {
    return {
      used: record.usedCount,
      max: record.maxCount,
      remaining: 0,
      hasCredits: false,
    };
  }

  await db
    .update(userCredits)
    .set({ usedCount: record.usedCount + 1 })
    .where(eq(userCredits.id, record.id));

  return await getCreditStatus(userId);
}

export async function isPremium(userId: number): Promise<boolean> {
  const user = await db.select().from(users).where(eq(users.id, userId)).get();
  return user?.plan === 'premium';
}
