export class Message {
  id: number;
  chatId: number;
  content: string;
  timestamp: Date;
  userMadeBy: { id: number };
}
