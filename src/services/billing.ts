/**
 * Every purchase goes through here. Nothing is charged yet: this stand-in
 * says yes to everything so the rest of the app can be built and tried.
 * Replace `buy` and `restore` with the App Store and Google Play before launch.
 */
export const SIMULATED = true;
export type Product = { id: string; price: string; what: string };
export const PLANS = {
  reader: { name: 'Reader', month: '$4.99', year: '$49.99', digital: [4, 48], scans: [1, 9] },
  plus: { name: 'Reader Plus', month: '$9.99', year: '$99.99', digital: [12, 144], scans: [2, 18] },
} as const;
export const NEW_CAT = '$10';
export async function buy(_p: Product): Promise<'paid' | 'cancelled' | 'failed'> { return 'paid'; }
export async function restore(): Promise<'nothing' | 'restored'> { return 'nothing'; }
