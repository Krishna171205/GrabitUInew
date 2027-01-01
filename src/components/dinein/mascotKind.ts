'use client';
import { createContext } from 'react';

/** Who hosts a cafe's pages: Grabbit's own bunny, or a mascot of the cafe's (`mascot` in lib/cafeLanding). */
export type MascotKind = 'bunny' | 'yak';
/** The one on this page. GrabbitMascot draws it. */
export const MascotKindContext = createContext<MascotKind>('bunny');

/** What a button to tap it is called, read out. */
export const SAY_HI: Record<MascotKind, string> = { bunny: 'Say hi to Grabbit', yak: 'Say hi to the yak' };
