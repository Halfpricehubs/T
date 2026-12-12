import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { shipments, couriers, customStatuses } from '@/server/db/schema';
import { and, eq } from 'drizzle-orm';
import { generateTransvRef } from '@/server/lib/generate-ref';
import { parseShipmentBody } from '@/server/lib/shipment-fields';
import { writeAudit } from '@/server/lib/audit';
import { getAdmin } from '@/server/admin-guard';
import { publicTrackingUrl } from '@/server/lib/access';

export default async function handler(req: Request, res: Response) {
  try {
    const admin = getAdmin(req);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const isDraft = body.saveAsDraft === true || body.status === 'draft';

    const custom = await db.select({ key: customStatuses.key }).from(customStatuses).where(eq(customStatuses.isActive, 1));
    const { values, errors } = parseShipmentBody(body, { partial: false, draft: isDraft, extraStatuses: custom.map((c) => c.key) });
    if (isDraft) values.status = 'draft';
    else if (!values.status || values.status === 'draft') values.status = 'registered';

    if (isDraft && !values.senderName && !values.recipientName && !values.internalReference && !values.courierTrackingNumber) {
      errors.push('A draft needs at least a sender, recipient, tracking number or internal reference so you can find it again.');
    }

    // Courier must exist and be active
    if (values.courierId) {
      const [c] = await db.select({ id: couriers.id, isActive: couriers.isActive }).from(couriers).where(eq(couriers.id, values.courierId as number));
      if (!c) errors.push('The selected courier does not exist.');
      else if (!c.isActive) errors.push('The selected courier is inactive. Choose an active courier.');
    }
    // Original carrier tracking number must be unique within the carrier
    if (values.courierTrackingNumber && values.courierId) {
      const [dup] = await db.select({ ref: shipments.transvRef }).from(shipments)
        .where(and(eq(shipments.courierId, values.courierId as number), eq(shipments.courierTrackingNumber, values.courierTrackingNumber as string)));
      if (dup) errors.push(`That tracking number is already used for this courier (shipment ${dup.ref}).`);
    }
    if (errors.length) {
      res.status(400).json({ error: errors[0], errors });
      return;
    }

    // Tracking Operators cannot create shipments (enforced by route permission); assign to creator if they are the only role able
    const transvRef = await generateTransvRef();
    const [result] = await db.insert(shipments).values({
      ...(values as Partial<typeof shipments.$inferInsert>),
      transvRef,
      createdBy: admin.id,
      createdByName: admin.name,
    } as typeof shipments.$inferInsert);

    const [created] = await db.select().from(shipments).where(eq(shipments.id, result.insertId));
    await writeAudit({ req, action: isDraft ? 'shipment.draft_created' : 'shipment.created', category: 'shipment', entity: 'shipment', entityId: transvRef, next: { status: values.status, courierId: values.courierId, courierTrackingNumber: values.courierTrackingNumber } });

    res.status(201).json({ ok: true, transvRef, id: result.insertId, trackingUrl: publicTrackingUrl(req, created), isDraft });
  } catch (err) {
    const msg = String((err as { code?: string }).code ?? '');
    if (msg === 'ER_DUP_ENTRY') {
      res.status(409).json({ error: 'That courier tracking number is already used for this courier.' });
      return;
    }
    res.status(500).json({ error: 'Failed to create shipment', message: String(err) });
  }
}
