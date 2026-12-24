import type { ComponentProps, ReactNode } from 'react';

const buttonBase = 'relative inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2 text-[15px] leading-tight font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
const buttonColors = {
  plain: 'border border-line bg-card not-disabled:hover:bg-soft',
  primary: 'bg-brand text-on-brand not-disabled:hover:bg-brand-deep',
  pop: 'bg-pop text-on-pop not-disabled:hover:bg-pop-deep',
};
export function Button({ variant = 'plain', className = '', ...props }: ComponentProps<'button'> & { variant?: keyof typeof buttonColors }) {
  return <button {...props} className={`${buttonBase} ${buttonColors[variant]} ${className}`} />;
}

/** The native file input stays focusable and labelled; only its default button is hidden. */
export function FileButton({ children, ...props }: ComponentProps<'input'>) {
  return <label className={`${buttonBase} border border-line bg-card has-enabled:hover:bg-soft has-disabled:opacity-50 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus`}>{children}<input {...props} type="file" className="absolute -inset-px size-[calc(100%+2px)] cursor-pointer opacity-0 disabled:cursor-not-allowed" /></label>;
}

const control = 'min-h-11 w-full min-w-0 rounded-2xl border border-line bg-card px-4 py-2 text-base text-ink sm:text-[15px]';
export function Input({ className = '', ...props }: ComponentProps<'input'>) { return <input {...props} className={`${control} placeholder:text-muted placeholder:opacity-100 ${className}`} />; }
export function Select(props: ComponentProps<'select'>) { return <select {...props} className={`${control} text-ellipsis`} />; }
export function TextArea(props: ComponentProps<'textarea'>) { return <textarea {...props} className={control} />; }
export function Field({ className = '', ...props }: ComponentProps<'label'>) { return <label {...props} className={`grid min-w-0 content-start gap-1.5 text-sm font-medium text-muted ${className}`} />; }
export function Check({ children, ...props }: ComponentProps<'input'>) { return <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input {...props} type="checkbox" className="size-5 flex-none accent-brand" />{children}</label>; }

const chevron = 'after:size-2 after:flex-none after:-translate-y-0.5 after:rotate-45 after:border-r-2 after:border-b-2 after:border-current after:transition-transform';
/** A plain disclosure row inside a panel. */
export function More({ title, summaryLabel, children, className = '', ...props }: Omit<ComponentProps<'details'>, 'title'> & { title: ReactNode; summaryLabel?: string }) {
  return <details {...props} className={className}><summary aria-label={summaryLabel} className={`flex min-h-11 w-fit list-none items-center gap-3 py-2 font-semibold hover:text-link [&::-webkit-details-marker]:hidden ${chevron} [[open]>&]:after:translate-y-0.5 [[open]>&]:after:rotate-225`}>{title}</summary>{children}</details>;
}
/** A pill in a wrapping row that opens into a full-width panel below it. */
export function PillPanel({ title, primary = false, children, ...props }: Omit<ComponentProps<'details'>, 'title'> & { title: ReactNode; primary?: boolean }) {
  return <details {...props} className="min-w-0 open:order-last open:basis-full open:rounded-3xl open:bg-card open:p-3">
    <summary className={`flex min-h-11 w-fit list-none items-center gap-3 rounded-full px-5 py-2 leading-tight font-semibold transition-colors [&::-webkit-details-marker]:hidden ${primary ? 'bg-brand text-on-brand hover:bg-brand-deep' : 'border border-line bg-card hover:bg-soft'} ${chevron} [[open]>&]:after:translate-y-0.5 [[open]>&]:after:rotate-225`}>{title}</summary>
    <div className="px-3 pt-4 pb-3 sm:px-5">{children}</div>
  </details>;
}

export function Notice({ className = '', ...props }: ComponentProps<'div'>) { return <div {...props} className={`rounded-3xl bg-pop p-5 text-on-pop sm:px-7 ${className}`} />; }
export function Alert(props: ComponentProps<'p'>) { return <p role="alert" {...props} className="font-semibold text-down" />; }

const icons = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 4.5 4.5',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  unlock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 6.8-1.2',
  moon: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
};
export function Icon({ name, className = 'size-4' }: { name: keyof typeof icons; className?: string }) {
  return <svg className={`flex-none ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>;
}
