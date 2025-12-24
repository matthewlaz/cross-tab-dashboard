import type { CounterAction } from '../types';
import { formatTimestamp } from '../utils/helpers';

interface CounterProps {
  counter: number;
  lastCounterAction: CounterAction | null;
  onIncrement: () => void;
  onDecrement: () => void;
}

export const Counter = ({
  counter,
  lastCounterAction,
  onIncrement,
  onDecrement,
}: CounterProps) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-200">
        Shared Counter
      </h2>
      <div className="flex items-center justify-center gap-4 mb-4">
        <button
          onClick={onDecrement}
          className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-6 rounded-lg transition-colors shadow-md"
        >
          −
        </button>
        <div className="text-4xl font-bold text-gray-800 dark:text-gray-200 min-w-[100px] text-center">
          {counter}
        </div>
        <button
          onClick={onIncrement}
          className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-6 rounded-lg transition-colors shadow-md"
        >
          +
        </button>
      </div>
      {lastCounterAction && (
        <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Last action: <span className="font-semibold">{lastCounterAction.userName}</span>{' '}
            {lastCounterAction.type === 'increment' ? 'incremented' : 'decremented'} at{' '}
            <span className="font-mono">{formatTimestamp(lastCounterAction.timestamp)}</span>
          </p>
        </div>
      )}
    </div>
  );
};

