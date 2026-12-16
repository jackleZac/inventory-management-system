// `values` lets a form refill itself after an error. React 19 resets
// uncontrolled fields after every form action, so without this the user
// would lose what they typed.
export type FormState = {
  error?: string;
  ok?: boolean;
  values?: Record<string, string>;
};

export const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

export const toDateInput = (iso?: string | null) => (iso ? iso.slice(0, 10) : "");