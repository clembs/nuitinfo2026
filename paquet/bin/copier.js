#!/usr/bin/env node
// npx poumon-filtre-urbain [dossier] : copie l'expérience 3D (un seul index.html) dans le site, par défaut public/poumon-filtre
import { cpSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const dest = resolve(process.argv[2] || 'public/poumon-filtre');
mkdirSync(dest, { recursive: true });
cpSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'experience', 'index.html'), join(dest, 'index.html'));
console.log('Expérience copiée dans', join(dest, 'index.html'));
