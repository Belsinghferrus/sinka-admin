import CustomDropdown from '../ui/CustomDropdown.jsx';
import { ENQUIRY_STATUS_CONFIG } from '../../constants.js';

const options = Object.entries(ENQUIRY_STATUS_CONFIG)
  .map(([value, { label }]) => ({ value, label }));

export function EnquiryStatusBadge({ status }) {
  const config = ENQUIRY_STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold ${config?.badgeClass ?? 'border-stone-200 text-stone-600'}`}>
      {config?.label ?? status}
    </span>
  );
}

export default function EnquiryStatusButton({ value, onChange, disabled }) {
  return (
    <CustomDropdown
      aria-label="Change enquiry status"
      value={value}
      options={options}
      onChange={onChange}
      disabled={disabled}
      renderLabel={({ value: status }) => <EnquiryStatusBadge status={status} />}
    />
  );
}
