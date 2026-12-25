// UC-1.2 Update timetable: checks and writes. Every change also creates a TIMETABLE EDIT record in the same transaction.
import { doc, runTransaction, Timestamp } from 'firebase/firestore'

const TIME = /^([01]\d|2\d):[0-5]\d$/ // GTFS lets a trip run past midnight as 24:10, 25:30...

export function checkStopTime({ ST_StopID, ST_StopName, ST_StopLat, ST_StopLon, ST_ArrivalTime, ST_DepartureTime }) {
  const errors = {}
  if (!ST_StopID.trim()) errors.ST_StopID = 'Enter the stop ID.'
  if (!ST_StopName.trim()) errors.ST_StopName = 'Enter the stop name.'
  const blank = (v) => String(v).trim() === '' // Number(' ') is 0, a real coordinate
  if (blank(ST_StopLat) || !(Math.abs(ST_StopLat) <= 90)) errors.ST_StopLat = 'Enter a latitude between -90 and 90.'
  if (blank(ST_StopLon) || !(Math.abs(ST_StopLon) <= 180)) errors.ST_StopLon = 'Enter a longitude between -180 and 180.'
  if (!TIME.test(ST_ArrivalTime)) errors.ST_ArrivalTime = 'Enter the time as HH:MM, for example 07:15.'
  if (!TIME.test(ST_DepartureTime)) errors.ST_DepartureTime = 'Enter the time as HH:MM, for example 07:15.'
  else if (!errors.ST_ArrivalTime && ST_DepartureTime < ST_ArrivalTime) errors.ST_DepartureTime = 'Departure must be the same as or after arrival.'
  return errors
}

export class ConflictError extends Error {}

// before: the stop time as the admin saw it (null = new). after: the new version (null = delete).
export async function saveStopTime(db, { TRP_ID, ST_Sequence, uid, before, after }) {
  const ref = doc(db, 'f1_trips', TRP_ID, 'stopTimes', String(ST_Sequence))
  const changed = Object.keys(after ?? before).filter((k) => before?.[k] !== after?.[k]).sort()
  if (!changed.length) return
  const values = (row) => (row ? changed.map((k) => row[k]).join(', ') : '').slice(0, 200)
  const now = Date.now()

  await runTransaction(db, async (tx) => {
    const current = (await tx.get(ref)).data() ?? null
    const same = (a, b) => (a && b ? Object.keys({ ...a, ...b }).every((k) => a[k] === b[k]) : a === b)
    if (!same(current, before)) throw new ConflictError('Someone else changed this stop time.')

    if (after) tx.set(ref, after)
    else tx.delete(ref)
    tx.set(doc(db, 'f1_timetableEdits', `${TRP_ID}_${uid}_${now}`), {
      TRP_ID, ST_Sequence, ADM_ID: uid, TE_EditedAt: Timestamp.fromMillis(now),
      TE_FieldChanged: before && after ? changed.join(', ') : after ? 'stop time added' : 'stop time deleted',
      TE_OldValue: values(before), TE_NewValue: values(after),
    })
  })
}
