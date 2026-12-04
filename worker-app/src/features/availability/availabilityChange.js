// Invalidate restore requests started before a manual availability change.
export const availabilityChange = {
  version: 0,
  pending: false,
  begin() { this.version += 1; this.pending = true; },
  end() { this.version += 1; this.pending = false; },
};
