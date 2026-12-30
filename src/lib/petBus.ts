export type PetAction =
  | 'idle'
  | 'waving'
  | 'jumping'
  | 'review'
  | 'thinking'
  | 'waiting'
  | 'failed'
  | 'trot';

export interface PetEventDetail {
  action?: PetAction;
  whisper?: string;
  priority?: 'ambient' | 'story' | 'user';
  sound?: boolean;
}

export function emitPetEvent(detail: PetEventDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<PetEventDetail>('aic:pet', { detail }));
}
