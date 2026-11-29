#!/usr/bin/env node
/* Checks Stepwise content files against content/README.md.
   Usage: node scripts/validate-content.js content/anger.json [more files...]
   Exits with code 1 if any errors are found. Warnings do not fail. */
'use strict';
const fs = require('fs');

const BLOCK_KEYS = ['p', 'h', 'list', 'steps', 'tip', 'example', 'quote'];
const STEP_TYPES = ['info', 'scale', 'choice', 'text', 'list', 'timer'];
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

function words(s) { return String(s || '').split(/\s+/).filter(Boolean).length; }

function check(file) {
  const errors = [], warns = [];
  const err = m => errors.push(m), warn = m => warns.push(m);
  let d;
  try { d = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return { errors: [`Not valid JSON: ${e.message}`], warns }; }
  const str = (v, where, max) => {
    if (typeof v !== 'string' || !v.trim()) { err(`${where}: missing text`); return; }
    if (max && v.length > max) warn(`${where}: ${v.length} characters (aim for ${max} or fewer)`);
  };
  const noEmoji = (v, where) => { if (typeof v === 'string' && EMOJI.test(v)) warn(`${where}: contains emoji`); };
  const url = (u, where) => { if (typeof u !== 'string' || !/^https:\/\//.test(u)) err(`${where}: url must start with https://`); };

  str(d.id, 'id'); str(d.title, 'title', 60); str(d.icon, 'icon'); str(d.summary, 'summary', 90); str(d.intro, 'intro');
  const expectId = require('path').basename(file, '.json');
  if (d.id && d.id !== expectId) err(`id "${d.id}" should match the file name "${expectId}"`);
  for (const k of ['lessons', 'tools', 'prompts', 'quotes']) if (!Array.isArray(d[k])) err(`${k}: must be an array`);
  if (errors.length) return { errors, warns };

  const ids = new Set();
  const uniq = (id, where) => { if (ids.has(id)) err(`${where}: duplicate id "${id}"`); ids.add(id); };
  const toolIds = new Set(d.tools.map(t => t && t.id));

  d.lessons.forEach((l, i) => {
    const w = `lesson ${l && l.id || i + 1}`;
    str(l.id, `${w} id`); uniq(l.id, w);
    if (l.id && !new RegExp(`^${d.id}-\\d{2}$`).test(l.id)) err(`${w}: id should look like ${d.id}-01`);
    str(l.title, `${w} title`, 60); noEmoji(l.title, `${w} title`);
    if (!(Number.isInteger(l.minutes) && l.minutes >= 1 && l.minutes <= 10)) err(`${w}: minutes must be a whole number from 1 to 10`);
    str(l.reflect, `${w} reflect`);
    if (l.tool && !toolIds.has(l.tool)) err(`${w}: tool "${l.tool}" is not defined in this file`);
    if (l.practice !== undefined) str(l.practice, `${w} practice`);
    if (!Array.isArray(l.blocks) || !l.blocks.length) { err(`${w}: blocks must be a non-empty array`); return; }
    let total = 0;
    l.blocks.forEach((b, j) => {
      const bw = `${w} block ${j + 1}`;
      const keys = Object.keys(b || {}).filter(k => BLOCK_KEYS.includes(k));
      if (keys.length !== 1) { err(`${bw}: needs exactly one of ${BLOCK_KEYS.join(', ')}`); return; }
      const k = keys[0], v = b[k];
      if (k === 'list' || k === 'steps') {
        if (!Array.isArray(v) || !v.length) err(`${bw}: ${k} must be a non-empty array`);
        else v.forEach(x => { total += words(x); noEmoji(x, bw); });
      } else {
        str(v, bw); total += words(v); noEmoji(v, bw);
      }
      if (k === 'quote') { str(b.by, `${bw} by`); str(b.work, `${bw} work`); str(b.translator, `${bw} translator`); }
      if (k === 'p' && typeof v === 'string' && /<[a-z]/i.test(v)) err(`${bw}: HTML is not allowed`);
    });
    if (total < 200 || total > 650) warn(`${w}: ${total} words (aim for 250 to 550)`);
    if (!Array.isArray(l.sources)) err(`${w}: sources must be an array (can be empty)`);
    else l.sources.forEach((s, j) => { str(s.label, `${w} source ${j + 1} label`); url(s.url, `${w} source ${j + 1}`); });
  });

  d.tools.forEach((t, i) => {
    const w = `tool ${t && t.id || i + 1}`;
    str(t.id, `${w} id`); uniq(t.id, w);
    str(t.title, `${w} title`, 40); str(t.icon, `${w} icon`); str(t.summary, `${w} summary`, 70);
    if (!['journal', 'plan', 'none'].includes(t.save)) err(`${w}: save must be journal, plan or none`);
    if (!(Number.isInteger(t.minutes) && t.minutes >= 1 && t.minutes <= 60)) err(`${w}: minutes must be a whole number from 1 to 60`);
    if (!Array.isArray(t.steps) || !t.steps.length) { err(`${w}: steps must be a non-empty array`); return; }
    const keys = new Set();
    t.steps.forEach((s, j) => {
      const sw = `${w} step ${j + 1}`;
      if (!STEP_TYPES.includes(s.type)) { err(`${sw}: type must be one of ${STEP_TYPES.join(', ')}`); return; }
      str(s.title, `${sw} title`); noEmoji(s.title, sw);
      if (s.type !== 'info' && s.type !== 'timer') {
        str(s.key, `${sw} key`);
        if (keys.has(s.key)) err(`${sw}: duplicate key "${s.key}"`);
        keys.add(s.key);
      }
      if (s.type === 'info') str(s.text, `${sw} text`);
      if (s.type === 'scale') {
        if (!(Number.isInteger(s.min) && Number.isInteger(s.max) && s.min < s.max)) err(`${sw}: min and max must be whole numbers with min < max`);
        if (s.advice) {
          if (!Array.isArray(s.advice) || !s.advice.length) err(`${sw}: advice must be a non-empty array`);
          else {
            let prev = -Infinity;
            s.advice.forEach((a, n) => { if (!(a.upTo > prev)) err(`${sw}: advice must be in increasing upTo order`); prev = a.upTo; str(a.text, `${sw} advice ${n + 1}`); });
            if (prev < s.max) err(`${sw}: the last advice must cover max (${s.max})`);
          }
        }
      }
      if (s.type === 'choice' && (!Array.isArray(s.options) || s.options.length < 2)) err(`${sw}: options needs at least 2 items`);
      if (s.type === 'timer' && !(Number.isInteger(s.seconds) && s.seconds >= 10)) err(`${sw}: seconds must be a whole number of 10 or more`);
      if (s.type === 'list' && s.min !== undefined && s.max !== undefined && s.min > s.max) err(`${sw}: min is larger than max`);
    });
    if (t.save !== 'none' && !keys.size) warn(`${w}: saves answers but has no steps that collect any`);
  });

  d.prompts.forEach((p, i) => {
    const w = `prompt ${p && p.id || i + 1}`;
    str(p.id, `${w} id`); uniq(p.id, w); str(p.text, `${w} text`, 200); noEmoji(p.text, w);
    if (!['any', 'morning', 'evening'].includes(p.when)) err(`${w}: when must be any, morning or evening`);
    if (!Array.isArray(p.tags)) err(`${w}: tags must be an array`);
  });

  d.quotes.forEach((q, i) => {
    const w = `quote ${q && q.id || i + 1}`;
    str(q.id, `${w} id`); uniq(q.id, w); str(q.text, `${w} text`); str(q.by, `${w} by`); str(q.work, `${w} work`); str(q.translator, `${w} translator`);
    url(q.url, w);
  });

  return { errors, warns, counts: { lessons: d.lessons.length, tools: d.tools.length, prompts: d.prompts.length, quotes: d.quotes.length } };
}

let failed = false;
const files = process.argv.slice(2);
if (!files.length) { console.error('Usage: node scripts/validate-content.js content/<file>.json ...'); process.exit(2); }
for (const f of files) {
  const r = check(f);
  console.log(`\n${f}${r.counts ? `: ${r.counts.lessons} lessons, ${r.counts.tools} tools, ${r.counts.prompts} prompts, ${r.counts.quotes} quotes` : ''}`);
  r.errors.forEach(e => console.log(`  ERROR ${e}`));
  r.warns.forEach(w => console.log(`  warn  ${w}`));
  if (!r.errors.length) console.log('  OK');
  if (r.errors.length) failed = true;
}
process.exit(failed ? 1 : 0);
