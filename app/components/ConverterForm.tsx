'use client';

import { useState, ChangeEvent, FormEvent, useEffect } from 'react';
import { CURRENCY_OPTIONS } from '../constants/currencies';
import { getConversionResult } from '../services/api';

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
  const [amount, setAmount] = useState<string>('');
  const [base, setBase] = useState<string>('USD');
  const [target, setTarget] = useState<string>('EUR');
  const [displayMsg, setDisplayMsg] = useState<string>('');
  
  // 1. Load saved currencies on mount
  useEffect(() => {
    const savedBase = localStorage.getItem('user-base-currency');
    const savedTarget = localStorage.getItem('user-target-currency');
    if (savedBase) setBase(savedBase);
    if (savedTarget) setTarget(savedTarget);
  }, []);
  

  // 2. Save currencies whenever they change
  useEffect(() => {
    localStorage.setItem('user-base-currency', base);
    localStorage.setItem('user-target-currency', target);
  }, [base, target]);

  const FLOAT_REGEX = /^\d*\.?\d*$/;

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
    const temp = base;
    setBase(target);
    setTarget(temp);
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
        //@ts-ignore
        <option key={currency.value} value={currency.value}>
          {currency.value} - {currency.label}
        </option>
      );
    });
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 border-2 border-gray-400 rounded-xl shadow-lg max-w-md mx-auto bg-white space-y-4">
      <h2 className="text-xl font-bold text-black mb-4 text-center">Currency Converter</h2>

      <div>
        <label className="block text-sm font-bold text-black">Amount</label>
        <input
          type="text"
          value={amount}
          onChange={handleAmountChange}
          placeholder="Enter amount..."
          className="mt-1 block w-full px-4 py-2 border border-gray-500 rounded-md focus:ring-2 focus:ring-blue-500 text-black outline-none"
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
          <label className="block text-sm font-bold text-black">From</label>
          <select 
            value={base}
            onChange={(e) => setBase(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-500 rounded-md bg-white text-black focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
          >
            {renderOptions()}
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-black">To</label>
          <select 
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-500 rounded-md bg-white text-black focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
          >
            {renderOptions()}
          </select>
        </div>
      </div>

      <button
        type="submit"
        className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-md transition-all active:scale-95"
      >
        Convert
      </button>

      <div id="display" className="mt-6 p-4 bg-gray-100 rounded-lg text-center text-black font-bold border-2 border-dashed border-gray-400">
        {displayMsg || "Enter an amount to see conversion"}
      </div>
    </form>
  );
}