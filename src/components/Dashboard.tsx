import { useCollaborativeSession } from '../hooks/useCollaborativeSession';
import { Counter } from './Counter';
import { Chat } from './Chat';

export const Dashboard = () => {
  const {
    messages,
    counter,
    lastCounterAction,
    currentUserId,
    sendMessage,
    deleteMessage,
    updateCounter,
    markTyping,
  } = useCollaborativeSession();

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="lg:col-span-1">
            <Chat
              messages={messages}
              currentUserId={currentUserId}
              onSendMessage={sendMessage}
              onDeleteMessage={deleteMessage}
              onTyping={markTyping}
            />
          </div>

          <div className="lg:col-span-1">
            <Counter
              counter={counter}
              lastCounterAction={lastCounterAction}
              onIncrement={() => updateCounter(1)}
              onDecrement={() => updateCounter(-1)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

