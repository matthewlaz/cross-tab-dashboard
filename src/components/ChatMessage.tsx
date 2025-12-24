import { useEffect, useState } from 'react';
import type { Message } from '../types';
import { formatTimestamp } from '../utils/helpers';

interface ChatMessageProps {
  message: Message;
  isOwnMessage: boolean;
  onDelete: (messageId: string) => void;
}

export const ChatMessage = ({ message, isOwnMessage, onDelete }: ChatMessageProps) => {
  const [timeUntilExpiry, setTimeUntilExpiry] = useState<number | null>(null);

  useEffect(() => {
    if (!message.expiresAt) {
      setTimeUntilExpiry(null);
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      const remaining = Math.max(0, Math.floor((message.expiresAt! - now) / 1000));
      setTimeUntilExpiry(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [message.expiresAt]);

  return (
    <div
      className={`flex gap-2 p-3 rounded-lg ${
        isOwnMessage
          ? 'bg-blue-100 dark:bg-blue-900 ml-auto max-w-[80%]'
          : 'bg-gray-100 dark:bg-gray-700 max-w-[80%]'
      }`}
    >
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <span
            className={`font-semibold text-sm ${
              isOwnMessage
                ? 'text-blue-700 dark:text-blue-300'
                : 'text-gray-700 dark:text-gray-300'
            }`}
          >
            {message.userName}
            {isOwnMessage && ' (You)'}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {formatTimestamp(message.timestamp)}
          </span>
          {message.expiresAt && timeUntilExpiry !== null && (
            <span className="text-xs text-orange-600 dark:text-orange-400">
              (expires in {timeUntilExpiry}s)
            </span>
          )}
        </div>
        <p className="text-gray-800 dark:text-gray-200">{message.text}</p>
      </div>
      {isOwnMessage && (
        <button
          onClick={() => onDelete(message.id)}
          className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 text-sm self-start"
          title="Delete message"
        >
          ×
        </button>
      )}
    </div>
  );
};

