import {cn} from '@/lib/utils';
export function Input({className,...props}) {return <input data-slot="input" className={cn('w-full min-w-0 rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50',className)} {...props}/>;}
