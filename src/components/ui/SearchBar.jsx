import { forwardRef, useImperativeHandle, useRef } from 'react';
import { Search, X } from 'lucide-react';

export const SearchBar = forwardRef(function SearchBar(
  {
    value, onChange, placeholder = 'Search…', onSubmit, onClear, disabled = false,
    className = '', children, type = 'search', 'aria-label': label = 'Search', ...inputProps
  },
  ref
) {
  const input = useRef(null);
  useImperativeHandle(ref, () => input.current);
  const Container = onSubmit ? 'form' : 'div';

  return (
    <Container onSubmit={onSubmit} className={`flex min-w-0 items-center gap-2 ${className}`}>
      <div className="group relative min-w-0 flex-1">
        <input
          ref={input}
          type={type}
          aria-label={label}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={`h-10 w-full rounded-none border-0 border-b border-brand-primary/20 bg-transparent pl-7 font-sans text-[0.8rem] font-normal text-brand-primary transition-colors placeholder:text-brand-primary/55 focus:border-brand-secondary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${onClear ? 'pr-9 [&::-webkit-search-cancel-button]:hidden' : 'pr-4'}`}
          {...inputProps}
        />
        <Search
          aria-hidden="true"
          size={14}
          strokeWidth={1.5}
          className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-brand-primary/55 transition-colors group-focus-within:text-brand-secondary motion-reduce:transition-none"
        />
        {onClear && (
          <button
            type="button"
            aria-label="Clear search"
            disabled={disabled}
            onClick={() => {
              onClear();
              input.current?.focus();
            }}
            className={`absolute inset-y-0 right-0 my-auto grid size-8 place-items-center text-stone-500 transition-colors hover:text-brand-primary disabled:opacity-50 ${value ? '' : 'invisible'}`}
          >
            <X size={15} strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
      </div>
      {children}
    </Container>
  );
});

export default SearchBar;
