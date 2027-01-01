export const CountedMove = {
  ADDED: { name: "Added", value: "addedCount" },
  ANY: { name: "Any", value: "movedCount" },
  DELETED: { name: "Deleted", value: "deletedCount" },
  PLACED: { name: "Placed", value: "placedCount" },
  RETURNED: { name: "Returned", value: "returnedCount" },
  SUSPENDED: { name: "Suspended", value: "suspendedCount" },
  TRASHED: { name: "Trashed", value: "trashedCount" },
} as const;

export type CountedMove = (typeof CountedMove)[keyof typeof CountedMove]["value"];
