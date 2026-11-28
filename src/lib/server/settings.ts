import 'server-only';
import { adminDb } from '@/firebase/admin';
import { TK_COLLECTIONS } from '@/lib/collections';
import { conflict, notFound } from '@/lib/server/http';
import { withRuleDefaults, type Holiday, type TimeRules } from '@/lib/schemas';

const TIME_RULES_DOC = 'time_rules';

export async function getTimeRules(): Promise<TimeRules> {
  const snap = await adminDb().collection(TK_COLLECTIONS.settings).doc(TIME_RULES_DOC).get();
  return withRuleDefaults(snap.data());
}

export async function saveTimeRules(rules: TimeRules): Promise<TimeRules> {
  await adminDb()
    .collection(TK_COLLECTIONS.settings)
    .doc(TIME_RULES_DOC)
    .set({ ...rules, updated_at: new Date().toISOString() });
  return rules;
}

const holidays = () => adminDb().collection(TK_COLLECTIONS.holidays);

export async function listHolidays(): Promise<Holiday[]> {
  const snap = await holidays().orderBy('date').get();
  return snap.docs.map((d) => ({ ...(d.data() as Omit<Holiday, 'id'>), id: d.id }));
}

/** Keyed by date, so a date can only be a holiday once. */
export async function addHoliday(input: { date: string; name: string }): Promise<Holiday> {
  const ref = holidays().doc(input.date);
  try {
    await ref.create(input);
  } catch (err) {
    if ((err as { code?: number }).code === 6) throw conflict(`${input.date} is already a holiday.`);
    throw err;
  }
  return { ...input, id: ref.id };
}

export async function deleteHoliday(id: string): Promise<void> {
  const ref = holidays().doc(id);
  if (!(await ref.get()).exists) throw notFound('Holiday not found.');
  await ref.delete();
}
