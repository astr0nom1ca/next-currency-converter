const API_KEY = process.env.NEXT_PUBLIC_APILAYER_KEY || '';
const BASE_URL = 'https://api.apilayer.com/exchangerates_data/latest';

export async function getConversionResult(
  amount: string,
  base: string,
  target: string
) {
  const myHeaders = new Headers();
  myHeaders.append('apikey', API_KEY);

  const requestOptions: RequestInit = {
    method: 'GET',
    redirect: 'follow',
    headers: myHeaders,
  };

  try {
    // Free tier defaults to EUR base; avoid passing a custom ?base= parameter
    const response = await fetch(BASE_URL, requestOptions);

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      return {
        success: false,
        error: `API error (${response.status}): ${errorText || 'Request failed'}`,
      };
    }

    const data = await response.json();
    const rates: Record<string, number> | undefined = data?.rates;

    if (!rates) {
      return { success: false, error: 'Rates data unavailable.' };
    }

    // EUR is the base currency (1 EUR = 1), even if omitted from rates
    const basePerEur = base === 'EUR' ? 1 : rates[base];
    const targetPerEur = target === 'EUR' ? 1 : rates[target];

    if (basePerEur === undefined || targetPerEur === undefined) {
      return { success: false, error: 'Invalid Currency!' };
    }

    const rate = targetPerEur / basePerEur;
    const amnt = parseFloat(amount);
    const conversion = amnt * rate;

    return {
      success: true,
      result: conversion.toFixed(2),
      rate,
    };
  } catch (error) {
    console.error('Fetch error:', error);
    return { success: false, error: 'Connection to API failed' };
  }
}