import { Input, Select } from '../ui/Field';
import type { ShippingAddress } from '@/lib/types';

export const COUNTRIES = ['United States', 'Canada', 'United Kingdom', 'Germany', 'France', 'Netherlands', 'Spain', 'Italy', 'Armenia', 'Australia', 'Japan', 'United Arab Emirates'];

export const emptyAddress: ShippingAddress = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'United States' };

const PHONE = /^[+0-9 ()-]{6,20}$/;

export function validateAddress(a: ShippingAddress, prefix = '') {
  const e: Record<string, string> = {};
  if (a.fullName.trim().length < 2) e[`${prefix}fullName`] = 'Full name is required';
  if (!PHONE.test(a.phone.trim())) e[`${prefix}phone`] = 'Enter a valid phone number';
  if (a.line1.trim().length < 3) e[`${prefix}line1`] = 'Street address is required';
  if (a.city.trim().length < 2) e[`${prefix}city`] = 'City is required';
  if (a.postalCode.trim().length < 2) e[`${prefix}postalCode`] = 'Postal code is required';
  if (!a.country) e[`${prefix}country`] = 'Country is required';
  return e;
}

export function AddressFields({
  value,
  onChange,
  errors = {},
  prefix = '',
}: {
  value: ShippingAddress;
  onChange: (v: ShippingAddress) => void;
  errors?: Record<string, string>;
  prefix?: string;
}) {
  const set = (k: keyof ShippingAddress) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Input label="Full name" name={`${prefix}fullName`} autoComplete="name" value={value.fullName} onChange={set('fullName')} error={errors[`${prefix}fullName`]} />
      <Input label="Phone" name={`${prefix}phone`} type="tel" autoComplete="tel" value={value.phone} onChange={set('phone')} error={errors[`${prefix}phone`]} placeholder="+1 555 0100" />
      <div className="sm:col-span-2">
        <Input label="Street address" name={`${prefix}line1`} autoComplete="address-line1" value={value.line1} onChange={set('line1')} error={errors[`${prefix}line1`]} />
      </div>
      <div className="sm:col-span-2">
        <Input label="Apartment, suite, etc. (optional)" name={`${prefix}line2`} autoComplete="address-line2" value={value.line2 ?? ''} onChange={set('line2')} />
      </div>
      <Input label="City" name={`${prefix}city`} autoComplete="address-level2" value={value.city} onChange={set('city')} error={errors[`${prefix}city`]} />
      <Input label="State / Province (optional)" name={`${prefix}state`} autoComplete="address-level1" value={value.state ?? ''} onChange={set('state')} />
      <Input label="Postal code" name={`${prefix}postalCode`} autoComplete="postal-code" value={value.postalCode} onChange={set('postalCode')} error={errors[`${prefix}postalCode`]} />
      <Select label="Country" name={`${prefix}country`} autoComplete="country-name" value={value.country} onChange={set('country')} error={errors[`${prefix}country`]}>
        {COUNTRIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </Select>
    </div>
  );
}
