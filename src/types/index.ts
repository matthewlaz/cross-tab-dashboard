export interface Message {
  id: string;
  userId: string;
  userName: string;
  text: string;
  timestamp: number;
  expiresAt?: number;
}

export interface CounterAction {
  userId: string;
  userName: string;
  timestamp: number;
  type: 'increment' | 'decrement';
}

export interface SessionState {
  messages: Message[];
  counter: number;
  lastCounterAction: CounterAction | null;
}

