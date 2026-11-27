#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { run } from './src/interp.js';
import { LangError } from './src/lexer.js';

const file = process.argv[2];
if (!file) { console.error('usage: node cli.js <file.ml>'); process.exit(2); }
try { run(readFileSync(file, 'utf8'), { onPrint: (s) => console.log(s) }); }
catch (e) { if (e instanceof LangError) { console.error('error: ' + e.message); process.exit(1); } throw e; }
