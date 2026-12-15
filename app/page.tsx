// app/page.tsx

import CurrencyConverterForm from './components/ConverterForm';

// Define the component as a default export
export default function HomePage() {
  return (
    // Standard wrapper for centering the form
    <div>
      {/* The float-input form component */}
      <CurrencyConverterForm />
    </div>
  );
}