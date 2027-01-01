export const CountedMove = {
  ADDED: { name: "Added", value: "addedCount" },
  ANY: { name: "Any", value: "movedCount" },
  DELETED: { name: "Deleted", value: "deletedCount" },
  PLACED: { name: "Placed", value: "placedCount" },
  PLAYED: { name: "Played", value: "playedCount" },
  RETURNED: { name: "Returned", value: "returnedCount" },
  SECURITY_TRASHED: { name: "SecurityTrashed", value: "trashedSecurityCount" },
  SUSPENDED: { name: "Suspended", value: "suspendedCount" },
  TRASHED: { name: "Trashed", value: "trashedCount" },
} as const;

export type CountedMove = (typeof CountedMove)[keyof typeof CountedMove]["value"];
