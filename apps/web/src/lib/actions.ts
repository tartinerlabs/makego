"use server";

/**
 * Server Actions for every mutation. They call the data layer, then refresh the
 * current route. When the API lands, only `@/lib/data` changes; auth checks
 * (Better Auth session, role) also belong here.
 */

import { refresh, revalidatePath } from "next/cache";
import * as data from "@/lib/data";
import type {
  ActionResult,
  MaterialId,
  NewOrderInput,
  TravelRange,
} from "@/lib/data/types";

/**
 * Refresh after every action, including failures: a failure usually means the
 * data changed underneath the page (claimed elsewhere, cancelled), so the page
 * should show the current state rather than keep offering the stale action.
 */
async function done<T>(result: Promise<ActionResult<T>>) {
  const r = await result;
  // Order and job lists live on other routes too
  revalidatePath("/", "layout");
  refresh();
  return r;
}

export async function createOrderAction(input: NewOrderInput) {
  return done(data.createOrder(input));
}

export async function cancelOrderAction(id: string) {
  return done(data.cancelOrder(id));
}

export async function changeTravelAction(id: string, travel: TravelRange) {
  return done(data.changeTravel(id, travel));
}

export async function claimJobAction(id: string, readyOn: string) {
  return done(data.claimJob(id, readyOn));
}

export async function startPrintingAction(id: string) {
  return done(data.startPrinting(id));
}

export async function markReadyAction(id: string, window: string) {
  return done(data.markReady(id, window));
}

export async function confirmHandoverAction(id: string, code: string) {
  return done(data.confirmHandover(id, code));
}

export async function releaseJobAction(id: string, reason: string) {
  return done(data.releaseJob(id, reason));
}

export async function setAcceptingJobsAction(on: boolean) {
  return done(data.setAcceptingJobs(on));
}

export async function setMaterialStockAction(
  material: MaterialId,
  colourIds: string[],
) {
  return done(data.setMaterialStock(material, colourIds));
}

export async function updatePickupLocationAction(
  area: string,
  address: string,
) {
  return done(data.updatePickupLocation(area, address));
}
