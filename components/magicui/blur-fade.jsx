'use client';
// Local adaptation of the Magic UI Blur Fade interaction.
import {motion,useReducedMotion} from 'motion/react';
export function BlurFade({children,className,delay=0}) {const reduce=useReducedMotion();return <motion.div className={className} initial={reduce?false:{opacity:0,y:8,filter:'blur(5px)'}} animate={{opacity:1,y:0,filter:'blur(0px)'}} transition={{duration:reduce?0:0.45,delay:reduce?0:delay}}>{children}</motion.div>}
