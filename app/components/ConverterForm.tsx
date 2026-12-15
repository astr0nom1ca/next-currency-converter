'use client';

import { useState, ChangeEvent, FormEvent, useSyncExternalStore } from 'react';
import { CURRENCY_OPTIONS } from '../constants/currencies';
import { getConversionResult } from '../services/api';

type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

const FLOAT_REGEX = /^\d*\.?\d*$/;
const emptySubscribe = () => () => {};

function useLocalStorageValue(key: string, fallback: string) {
  return useSyncExternalStore(
    emptySubscribe,
    () => {
      try {
        return localStorage.getItem(key) ?? fallback;
      } catch {
        return fallback;
      }
    },
    () => fallback
  );
}

function getDayPeriod(hour: number): DayPeriod {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

function subscribeToMinute(callback: () => void) {
  const id = setInterval(callback, 60_000);
  return () => clearInterval(id);
}

function getClientPeriod(): DayPeriod {
  return getDayPeriod(new Date().getHours());
}

const formatNumberWithCommas = (rawInput: string): string => {
  if (!rawInput) return '';

  const [integerPart, decimalPart] = rawInput.split('.');

  // Guard against empty integer part (e.g. if someone types ".5")
  const formattedInteger = integerPart
    ? Number(integerPart).toLocaleString('en-US')
    : '0';

  if (decimalPart !== undefined) {
    return `${formattedInteger}.${decimalPart}`;
  }

  return formattedInteger;
};

export default function CurrencyConverterForm() {
  const savedBase = useLocalStorageValue('user-base-currency', 'EUR');
  const savedTarget = useLocalStorageValue('user-target-currency', 'USD');

  const [amount, setAmount] = useState<string>('');
  const [baseOverride, setBaseOverride] = useState<string | null>(null);
  const [targetOverride, setTargetOverride] = useState<string | null>(null);
  const [displayMsg, setDisplayMsg] = useState<string>('');

  const period = useSyncExternalStore<DayPeriod>(
    subscribeToMinute,
    getClientPeriod,
    () => 'afternoon'
  );

  const base = baseOverride ?? savedBase;
  const target = targetOverride ?? savedTarget;

  const savePreference = (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage write errors (e.g., restricted browser storage)
    }
  };

  const updateBase = (nextBase: string) => {
    setBaseOverride(nextBase);
    savePreference('user-base-currency', nextBase);
  };

  const updateTarget = (nextTarget: string) => {
    setTargetOverride(nextTarget);
    savePreference('user-target-currency', nextTarget);
  };

  const handleAmountChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    // 1. Strip commas so regex tests raw numbers
    const rawValue = value.replace(/,/g, '');

    if (rawValue === '' || FLOAT_REGEX.test(rawValue)) {
      // 2. Format with commas for display in the input box
      const formatted = formatNumberWithCommas(rawValue);
      setAmount(formatted);
    }
  };

  const handleSwap = () => {
    const prevBase = base;
    const prevTarget = target;
    updateBase(prevTarget);
    updateTarget(prevBase);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // 1. Clean commas out of input for validation & API call
    const rawAmount = amount.replace(/,/g, '');
    const numericAmount = parseFloat(rawAmount);

    if (!rawAmount || isNaN(numericAmount) || numericAmount === 0) {
      setDisplayMsg('Please enter a valid amount.');
      return;
    }

    setDisplayMsg('Converting...');

    // 2. Pass clean string to API
    const data = await getConversionResult(rawAmount, base, target);

    if (data.success) {
      // 3. Safely cast to Number first to fix the red squiggle
      const numericResult = Number(data.result);

      // 4. Format output with commas (up to 4 decimal places)
      const formattedResult = !isNaN(numericResult)
        ? numericResult.toLocaleString('en-US', { maximumFractionDigits: 4 })
        : data.result;

      setDisplayMsg(`${amount} ${base} is equal to ${formattedResult} ${target}`);
    } else {
      setDisplayMsg(data.error || 'Something went wrong');
    }
  };

  const renderOptions = () => {
    return CURRENCY_OPTIONS.map((currency, index) => {
      if ('divider' in currency && currency.divider) {
        return <option key={`divider-${index}`} disabled>──────────</option>;
      }
      return (
        // @ts-expect-error divider option shape varies from currency item shape
        <option key={currency.value} value={currency.value}>
          {currency.value} - {currency.label}
        </option>
      );
    });
  };

  return (
    <main
      data-period={period}
      className="time-backdrop flex items-center justify-center p-4 font-sans"
    >
      <form
        id="converter-form"
        onSubmit={handleSubmit}
        className="p-6 w-full max-w-md mx-auto space-y-4"
      >
        <h2 className="text-xl font-bold text-white mb-4 text-center">Currency Converter</h2>

        <div>
          <label className="block text-sm font-bold text-white">Amount</label>
          <input
            type="text"
            value={amount}
            onChange={handleAmountChange}
            placeholder="Enter amount..."
            className="mt-1 block w-full px-4 py-2 border border-gray-500 rounded-md focus:ring-2 focus:ring-blue-500 text-white outline-none"
            inputMode="decimal"
            required
          />
        </div>

        <div className="flex items-end justify-center pb-2">
          <button
            type="button"
            onClick={handleSwap}
            className="p-2 rounded-full bg-black hover:bg-blue-700 text-white transition-colors border border-blue-400"
            title="Swap Currencies"
          >
            ⇄
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-white">From</label>
            <select
              value={base}
              onChange={(e) => updateBase(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-500 rounded-md bg-white text-black focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
            >
              {renderOptions()}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-white">To</label>
            <select
              value={target}
              onChange={(e) => updateTarget(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-500 rounded-md bg-white text-black focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
            >
              {renderOptions()}
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 px-4 bg-black hover:bg-blue-700 text-white font-bold rounded-lg shadow-md transition-all active:scale-95"
        >
          Convert
        </button>

        <div
          id="display"
          className="mt-6 p-4 bg-gray-100 rounded-lg text-center text-black font-bold border-2 border-dashed border-gray-400"
        >
          {displayMsg || 'Enter an amount to see conversion'}
        </div>
      </form>
    </main>
  );
}