import { useState, useEffect, useCallback, useRef } from 'react';
import { useBroadcastChannel } from 'react-broadcast-sync';
import type { Message, CounterAction, SessionState } from '../types';
import { generateUserId, generateUserName } from '../utils/helpers';

const CHANNEL_NAME = 'collaboration-dashboard';
const TYPING_TIMEOUT = 2000;
const EXPIRED_CHECK_INTERVAL = 1000;

const MSG_TYPES = {
  TYPING_START: 'typing-start',
  TYPING_STOP: 'typing-stop',
  MESSAGE: 'message',
  MESSAGE_DELETE: 'message-delete',
  COUNTER_UPDATE: 'counter-update',
} as const;

const initialState: SessionState = {
  messages: [],
  counter: 0,
  lastCounterAction: null,
};

export const useCollaborativeSession = () => {
  const [state, setState] = useState<SessionState>(initialState);

  const currentUserIdRef = useRef<string>(generateUserId());
  const currentUserNameRef = useRef<string>(generateUserName());
  const typingTimeoutRef = useRef<number | undefined>(undefined);
  const expiredCheckIntervalRef = useRef<number | undefined>(undefined);
  const processedMessageIdsRef = useRef<Set<string>>(new Set());
  const stateRef = useRef<SessionState>(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const { messages: broadcastMessages, postMessage, clearReceivedMessages } = useBroadcastChannel(
    CHANNEL_NAME,
    {
      sourceName: currentUserIdRef.current,
      cleaningInterval: EXPIRED_CHECK_INTERVAL,
      deduplicationTTL: 2000,
      registeredTypes: Object.values(MSG_TYPES),
      batchingDelayMs: 0,
    }
  );

  useEffect(() => {
    if (broadcastMessages.length === 0) return;

    const processedIds: string[] = [];

    broadcastMessages.forEach((broadcastMsg) => {
      if (processedMessageIdsRef.current.has(broadcastMsg.id)) {
        processedIds.push(broadcastMsg.id);
        return;
      }

      const data = broadcastMsg.message;

      if (broadcastMsg.source === currentUserIdRef.current) {
        processedIds.push(broadcastMsg.id);
        return;
      }

      try {
        switch (broadcastMsg.type) {
          case MSG_TYPES.MESSAGE:
            if (data.message) {
              setState((prev) => {
                if (prev.messages.some((msg) => msg.id === data.message.id)) {
                  return prev;
                }
                return {
                  ...prev,
                  messages: [...prev.messages, data.message],
                };
              });
              processedMessageIdsRef.current.add(broadcastMsg.id);
            }
            break;

          case MSG_TYPES.MESSAGE_DELETE:
            if (data.messageId) {
              setState((prev) => {
                if (!prev.messages.some((msg) => msg.id === data.messageId)) {
                  return prev;
                }
                return {
                  ...prev,
                  messages: prev.messages.filter((msg) => msg.id !== data.messageId),
                };
              });
              processedMessageIdsRef.current.add(broadcastMsg.id);
            }
            break;

          case MSG_TYPES.COUNTER_UPDATE:
            if (data.counter !== undefined && data.action) {
              setState((prev) => {
                if (prev.counter === data.counter) {
                  return prev;
                }
                return {
                  ...prev,
                  counter: data.counter,
                  lastCounterAction: data.action,
                };
              });
              processedMessageIdsRef.current.add(broadcastMsg.id);
            }
            break;
        }
      } catch (error) {
      }

      processedIds.push(broadcastMsg.id);
    });

    if (processedIds.length > 0) {
      clearReceivedMessages({ ids: processedIds });
    }

    if (processedMessageIdsRef.current.size > 100) {
      const idsArray = Array.from(processedMessageIdsRef.current);
      processedMessageIdsRef.current = new Set(idsArray.slice(-100));
    }
  }, [broadcastMessages, postMessage, clearReceivedMessages]);

  useEffect(() => {
    expiredCheckIntervalRef.current = setInterval(() => {
      setState((prev) => {
        const now = Date.now();
        const validMessages = prev.messages.filter(
          (msg) => !msg.expiresAt || msg.expiresAt > now
        );

        if (validMessages.length !== prev.messages.length) {
          return { ...prev, messages: validMessages };
        }
        return prev;
      });
    }, EXPIRED_CHECK_INTERVAL);

    return () => {
      clearInterval(expiredCheckIntervalRef.current);
    };
  }, []);

  const sendMessage = useCallback(
    (text: string, expiresIn?: number) => {
      if (!text.trim()) return;

      const message: Message = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: currentUserIdRef.current,
        userName: currentUserNameRef.current,
        text: text.trim(),
        timestamp: Date.now(),
        expiresAt: expiresIn ? Date.now() + expiresIn * 1000 : undefined,
      };

      setState((prev) => ({
        ...prev,
        messages: [...prev.messages, message],
      }));

      const sendOptions = expiresIn
        ? { expirationDuration: expiresIn * 1000 }
        : undefined;
      postMessage(MSG_TYPES.MESSAGE, { message }, sendOptions);
    },
    [postMessage]
  );

  const deleteMessage = useCallback(
    (messageId: string) => {
      setState((prev) => {
        const message = prev.messages.find((msg) => msg.id === messageId);
        if (message && message.userId === currentUserIdRef.current) {
          const newMessages = prev.messages.filter((msg) => msg.id !== messageId);
          postMessage(MSG_TYPES.MESSAGE_DELETE, { messageId });
          return { ...prev, messages: newMessages };
        }
        return prev;
      });
    },
    [postMessage]
  );

  const updateCounter = useCallback(
    (delta: number) => {
      setState((prev) => {
        const newCounter = prev.counter + delta;
        const action: CounterAction = {
          userId: currentUserIdRef.current,
          userName: currentUserNameRef.current,
          timestamp: Date.now(),
          type: delta > 0 ? 'increment' : 'decrement',
        };

        postMessage(MSG_TYPES.COUNTER_UPDATE, {
          counter: newCounter,
          action,
        });

        return {
          ...prev,
          counter: newCounter,
          lastCounterAction: action,
        };
      });
    },
    [postMessage]
  );

  const markTyping = useCallback(
    (isTyping: boolean) => {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = undefined;

      postMessage(isTyping ? MSG_TYPES.TYPING_START : MSG_TYPES.TYPING_STOP, {
        userId: currentUserIdRef.current,
        userName: currentUserNameRef.current,
      });

      if (isTyping) {
        typingTimeoutRef.current = setTimeout(() => {
          markTyping(false);
        }, TYPING_TIMEOUT);
      }
    },
    [postMessage]
  );

  return {
    messages: state.messages,
    counter: state.counter,
    lastCounterAction: state.lastCounterAction,
    currentUserId: currentUserIdRef.current,
    sendMessage,
    deleteMessage,
    updateCounter,
    markTyping,
  };
};
