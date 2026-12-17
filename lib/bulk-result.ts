// What a bulk staff action (publish, add stock, change level…) sends back to the page.
// `undo` optionally carries what the page needs to reverse the change.
export type BulkResult<Undo = never> = { ok: true; message: string; undo?: Undo } | { ok: false; error: string };
