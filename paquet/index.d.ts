export interface OptionsVignette { href?: string; hauteur?: string; marge?: string; croissance?: number }
export function definirVignette(): Promise<unknown>;
export function monterVignette(o?: OptionsVignette): Promise<HTMLElement | null>;
export function demonterVignette(): void;
