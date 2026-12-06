import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';
const buttonVariants = cva('inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50', {variants:{variant:{default:'bg-primary text-primary-foreground',outline:'border border-border bg-background text-foreground',ghost:'hover:bg-muted'},size:{default:'min-h-11 px-4 py-2',icon:'size-10'}},defaultVariants:{variant:'default',size:'default'}});
export function Button({className,variant,size,asChild=false,...props}) { const Component=asChild?Slot:'button';return <Component data-slot="button" className={cn(buttonVariants({variant,size}),className)} {...props}/>; }
export {buttonVariants};
