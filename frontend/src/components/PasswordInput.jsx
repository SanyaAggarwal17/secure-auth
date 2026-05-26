import React, { useState } from 'react';

const strengthStyles = [
  { barClass: 'bg-rose-500', textClass: 'text-rose-600', label: 'Very weak' },
  { barClass: 'bg-orange-500', textClass: 'text-orange-600', label: 'Weak' },
  { barClass: 'bg-amber-400', textClass: 'text-amber-600', label: 'Fair' },
  { barClass: 'bg-sky-500', textClass: 'text-sky-600', label: 'Strong' },
  { barClass: 'bg-emerald-500', textClass: 'text-emerald-600', label: 'Very strong' },
];

const defaultMeter = {
  barClass: 'bg-slate-300',
  textClass: 'text-slate-500',
  label: 'Start typing to analyze',
};

const PasswordInput = ({
  id = 'password',
  label = 'Password',
  value,
  onChange,
  strength,
  showStrength = true,
  isChecking = false,
  disabled = false,
  placeholder = 'Choose a strong password',
  autoComplete = 'new-password',
}) => {
  const [isVisible, setIsVisible] = useState(false);

  const hasPassword = value.length > 0;
  const score = Number.isInteger(strength?.score) ? strength.score : 0;
  const meterStyle = hasPassword && showStrength ? strengthStyles[score] ?? defaultMeter : defaultMeter;
  const meterWidth = hasPassword && showStrength ? `${Math.min((score + 1) * 20, 100)}%` : '0%';
  const warning = strength?.warning;
  const suggestions = Array.isArray(strength?.suggestions) ? strength.suggestions : [];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="block text-sm font-medium text-slate-700">
          {label}
        </label>
        <button
          type="button"
          onClick={() => setIsVisible((currentValue) => !currentValue)}
          className="text-sm font-medium text-vault-900 transition hover:text-sky-600"
        >
          {isVisible ? 'Hide' : 'Show'}
        </button>
      </div>

      <input
        id={id}
        name={id}
        type={isVisible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        disabled={disabled}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-4 focus:ring-sky-100 disabled:cursor-not-allowed disabled:bg-slate-100"
      />

      {showStrength && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className={`font-semibold ${meterStyle.textClass}`}>
              {hasPassword ? meterStyle.label : defaultMeter.label}
            </span>
            <span className="text-slate-500">
              {isChecking ? 'Analyzing...' : `Score ${hasPassword ? score + 1 : 0}/5`}
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-300 ease-out ${meterStyle.barClass}`}
              style={{ width: meterWidth }}
            />
          </div>

          {(warning || suggestions.length > 0) && hasPassword && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              {warning && <p className="font-medium">{warning}</p>}
              {suggestions.length > 0 && (
                <ul className="mt-2 space-y-1 text-slate-700">
                  {suggestions.map((suggestion) => (
                    <li key={suggestion}>- {suggestion}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PasswordInput;
