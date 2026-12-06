// Original shiny CTA based on the button patterns showcased in 21st.dev.
import {Button} from '@/components/ui/button';
import {cn} from '@/lib/utils';
export function ShineButton({className,children,...props}) {return <Button {...props} className={cn('shine-cta relative isolate overflow-hidden',className)}>{children}</Button>}
