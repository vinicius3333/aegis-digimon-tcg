export type MatchInvite = {
  id: string;
  senderId: string;
  recipientId: string;
  senderName: string;
  roomCode: string;
  isCareer?: boolean;
  expiresAt: number;
};
