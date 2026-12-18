"use server";

/**
 * Server Actions for every mutation. They call the data layer, then refresh the
 * current route. When the API lands, only `@/lib/data` changes; auth checks
 * (Better Auth session, owner capability) also belong here.
 */

import * as data from "@web/lib/data";
import type {
  ActionResult,
  MakerPrices,
  MakerProfileInput,
  MaterialId,
  NewRequestLine,
  PrinterInput,
  Quote,
  RatingInput,
  ReportReason,
} from "@web/lib/data/types";
import { refresh, revalidatePath } from "next/cache";

/**
 * Refresh after every action, including failures: a failure usually means the
 * data changed underneath the page (accepted elsewhere, cancelled), so the page
 * should show the current state rather than keep offering the stale action.
 */
async function done<T>(result: Promise<ActionResult<T>>) {
  const r = await result;
  // Order and job lists, and the nav counts, live on other routes too
  revalidatePath("/", "layout");
  refresh();
  return r;
}

// ---------- customer ----------

/** Pickup area for a postal code, or null if it isn't one we cover. Read only. */
export async function areaForPostalCodeAction(postalCode: string) {
  return data.getAreaForPostalCode(postalCode);
}

/** Makers who can print a cart, or an expired or released order. Read only. */
export async function nearbyMakersAction(
  input: ({ orderId: string } | { lines: NewRequestLine[] }) & {
    postalCode: string;
  },
) {
  return data.listNearbyMakers(input);
}

export async function sendRequestAction(
  lines: NewRequestLine[],
  ownerIds: string[],
  postalCode: string,
) {
  return done(data.sendRequest({ lines, ownerIds, postalCode }));
}

export async function chooseMakersAgainAction(
  id: string,
  ownerIds: string[],
  postalCode: string,
) {
  return done(data.chooseMakersAgain(id, ownerIds, postalCode));
}

export async function cancelOrderAction(id: string) {
  return done(data.cancelOrder(id));
}

export async function startPaymentAction(id: string) {
  return done(data.startPayment(id));
}

export async function confirmPaymentAction(id: string) {
  return done(data.confirmPayment(id));
}

export async function declinePriceAction(id: string) {
  return done(data.declinePrice(id));
}

export async function rateOrderAction(id: string, input: RatingInput) {
  return done(data.rateOrder(id, input));
}

export async function reportProblemAction(
  id: string,
  reason: ReportReason,
  details?: string,
) {
  return done(data.reportProblem(id, reason, details));
}

export async function sendOrderMessageAction(
  id: string,
  text: string,
  photo?: string,
) {
  return done(data.sendOrderMessage(id, text, photo));
}

export async function markNotificationsReadAction() {
  return done(data.markNotificationsRead());
}

export async function confirmCollectedAction(id: string) {
  return done(data.confirmCollected(id));
}

// ---------- owner: requests ----------

export async function acceptRequestAction(
  id: string,
  readyOn: string,
  quote: Quote,
) {
  return done(data.acceptRequest(id, readyOn, quote));
}

export async function declineRequestAction(id: string, reason?: string) {
  return done(data.declineRequest(id, reason));
}

export async function undoDeclineRequestAction(id: string) {
  return done(data.undoDeclineRequest(id));
}

export async function dismissRequestAction(id: string) {
  return done(data.dismissRequest(id));
}

// ---------- owner: jobs ----------

export async function startPrintingAction(id: string) {
  return done(data.startPrinting(id));
}

export async function setLinePrintedAction(
  id: string,
  lineId: string,
  printed: boolean,
) {
  return done(data.setLinePrinted(id, lineId, printed));
}

export async function markReadyAction(id: string, window: string) {
  return done(data.markReady(id, window));
}

export async function changePickupWindowAction(id: string, window: string) {
  return done(data.changePickupWindow(id, window));
}

export async function confirmHandoverAction(id: string, code: string) {
  return done(data.confirmHandover(id, code));
}

export async function releaseJobAction(id: string, reason: string) {
  return done(data.releaseJob(id, reason));
}

export async function sendChatMessageAction(
  id: string,
  text: string,
  photo?: string,
) {
  return done(data.sendChatMessage(id, text, photo));
}

// ---------- owner: profile and onboarding ----------

export async function setAcceptingJobsAction(on: boolean) {
  return done(data.setAcceptingJobs(on));
}

export async function setEmailAlertsAction(on: boolean) {
  return done(data.setEmailAlerts(on));
}

export async function saveMakerProfileAction(input: MakerProfileInput) {
  return done(data.saveMakerProfile(input));
}

export async function addPrinterAction(input: PrinterInput) {
  return done(data.addPrinter(input));
}

export async function updatePrinterAction(id: string, input: PrinterInput) {
  return done(data.updatePrinter(id, input));
}

export async function removePrinterAction(id: string) {
  return done(data.removePrinter(id));
}

export async function setMaterialStockAction(
  material: MaterialId,
  colourIds: string[],
  spools?: number,
) {
  return done(data.setMaterialStock(material, colourIds, spools));
}

export async function saveFilamentAction(
  stock: { material: MaterialId; colourIds: string[]; spools?: number }[],
) {
  return done(data.saveFilament(stock));
}

export async function updatePickupLocationAction(input: {
  postalCode: string;
  area?: string;
}) {
  return done(data.updatePickupLocation(input));
}

export async function savePricesAction(prices: MakerPrices) {
  return done(data.savePrices(prices));
}
