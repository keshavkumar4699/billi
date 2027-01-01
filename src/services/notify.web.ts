/** Browsers can't keep a notification for a later day, so the web version has none. */
export async function askToNotify(): Promise<boolean> { return false; }
export async function planAhead() {}
export async function tell(_body: string) {}
