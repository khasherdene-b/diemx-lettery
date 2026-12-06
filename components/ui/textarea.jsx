import {cn} from '@/lib/utils';
export function Textarea({className,...props}) {return <textarea data-slot="textarea" className={cn('w-full min-h-20 rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30',className)} {...props}/>;}
