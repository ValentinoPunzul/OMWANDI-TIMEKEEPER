import 'server-only';
import { adminDb } from '@/firebase/admin';
import { TK_COLLECTIONS } from '@/lib/collections';
import type { WebhookLog } from '@/lib/schemas';
import { collectFieldPaths, EMPTY_FIELD_MAP, fieldMapSchema, mapScoroProject, type ScoroFieldMap } from '@/lib/scoro';

const FIELD_MAP_DOC = 'scoro_field_map';
/** Keep only the most recent webhook logs, as the old app did. */
export const WEBHOOK_LOG_LIMIT = 50;
/** Cap stored payload size so one huge event cannot bloat a log document. */
const MAX_STORED_PAYLOAD = 100_000;


export async function getFieldMap(): Promise<ScoroFieldMap> {
  const snap = await adminDb().collection(TK_COLLECTIONS.settings).doc(FIELD_MAP_DOC).get();
  const parsed = fieldMapSchema.safeParse(snap.data() ?? {});
  return parsed.success ? parsed.data : EMPTY_FIELD_MAP;
}

export async function saveFieldMap(map: ScoroFieldMap): Promise<ScoroFieldMap> {
  await adminDb()
    .collection(TK_COLLECTIONS.settings)
    .doc(FIELD_MAP_DOC)
    .set({ ...map, updated_at: new Date().toISOString() });
  return map;
}

export async function listWebhookLogs(limit = 20): Promise<WebhookLog[]> {
  const snap = await adminDb()
    .collection(TK_COLLECTIONS.webhookLogs)
    .orderBy('received_at', 'desc')
    .limit(limit)
    .get();
  return snap.docs.map((d) => ({ ...(d.data() as Omit<WebhookLog, 'id'>), id: d.id }));
}

/** Finds an existing project by Scoro id, then by project number. */
async function findProjectId(scoroId: string, projNo: string | undefined): Promise<string | null> {
  const col = adminDb().collection(TK_COLLECTIONS.projects);
  const byScoro = await col.where('scoro_id', '==', scoroId).limit(1).get();
  if (!byScoro.empty) return byScoro.docs[0].id;
  if (projNo) {
    const byNo = await col.where('proj_no', '==', projNo).limit(1).get();
    if (!byNo.empty) return byNo.docs[0].id;
  }
  return null;
}

async function upsertProject(payload: unknown): Promise<Pick<WebhookLog, 'outcome' | 'project_id' | 'message'>> {
  const mapped = mapScoroProject(payload, await getFieldMap());
  if (!mapped) return { outcome: 'skipped', project_id: null, message: 'No Scoro project id in payload.' };

  const now = new Date().toISOString();
  const data = { ...mapped.data, scoro_id: mapped.scoroId, updated_from_scoro: now, updated_at: now };
  const existingId = await findProjectId(mapped.scoroId, mapped.data.proj_no as string | undefined);
  const col = adminDb().collection(TK_COLLECTIONS.projects);

  if (existingId) {
    await col.doc(existingId).update(data);
    return { outcome: 'updated', project_id: existingId, message: `Updated ${mapped.data.name}` };
  }
  // Deterministic id so two quick events for one new project cannot create duplicates.
  const id = `scoro_${mapped.scoroId.replace(/[^A-Za-z0-9_-]/g, '_')}`;
  await col.doc(id).set({ color: '#1d4ed8', ...data }, { merge: true });
  return { outcome: 'created', project_id: id, message: `Created ${mapped.data.name}` };
}

async function pruneLogs() {
  const old = await adminDb()
    .collection(TK_COLLECTIONS.webhookLogs)
    .orderBy('received_at', 'desc')
    .offset(WEBHOOK_LOG_LIMIT)
    .get();
  if (old.empty) return;
  const batch = adminDb().batch();
  old.docs.forEach((d) => batch.delete(d.ref));
  await batch.commit();
}

/** Logs the webhook, applies it to projects, and prunes old logs. */
export async function handleScoroWebhook(payload: unknown): Promise<WebhookLog> {
  const entityType =
    payload && typeof payload === 'object' && 'entityType' in payload ? String((payload as { entityType: unknown }).entityType) : null;

  let result: Pick<WebhookLog, 'outcome' | 'project_id' | 'message'>;
  if (entityType && entityType.toLowerCase() !== 'project') {
    result = { outcome: 'skipped', project_id: null, message: `Ignored ${entityType} event.` };
  } else {
    try {
      result = await upsertProject(payload);
    } catch (err) {
      console.error('[Scoro webhook] project upsert failed', err);
      result = { outcome: 'error', project_id: null, message: 'Could not update the project.' };
    }
  }

  const ref = adminDb().collection(TK_COLLECTIONS.webhookLogs).doc();
  const log: Omit<WebhookLog, 'id'> = {
    received_at: new Date().toISOString(),
    entity_type: entityType,
    fields: [...collectFieldPaths(payload)].slice(0, 500),
    payload: JSON.stringify(payload ?? null).slice(0, MAX_STORED_PAYLOAD),
    ...result,
  };
  await ref.set(log);
  await pruneLogs().catch((err) => console.error('[Scoro webhook] log pruning failed', err));
  return { ...log, id: ref.id };
}
