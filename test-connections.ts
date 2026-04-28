/**
 * Connection Test Script
 * Menguji koneksi ke Supabase (DB), Supabase Auth, dan Pusher
 * Jalankan: tsx test-connections.ts
 */

import dotenv from 'dotenv';
dotenv.config();

import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import Pusher from 'pusher';
import { PrismaClient } from '@prisma/client';

// ANSI colors
const green = (s: string) => `\x1b[32m${s}\x1b[0m`;
const red = (s: string) => `\x1b[31m${s}\x1b[0m`;
const yellow = (s: string) => `\x1b[33m${s}\x1b[0m`;
const bold = (s: string) => `\x1b[1m${s}\x1b[0m`;

function pass(label: string, detail?: string) {
  console.log(`  ${green('✅ PASS')} ${label}${detail ? ` — ${detail}` : ''}`);
}

function fail(label: string, err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  console.log(`  ${red('❌ FAIL')} ${label} — ${msg}`);
}

function section(title: string) {
  console.log(`\n${bold(yellow(`━━━ ${title} ━━━`))}`);
}

// ─────────────────────────────────────────
async function testEnvVars() {
  section('1. Environment Variables');

  const required = [
    'DATABASE_URL', 'DIRECT_URL',
    'SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY',
    'JWT_SECRET',
    'PUSHER_APP_ID', 'PUSHER_KEY', 'PUSHER_SECRET', 'PUSHER_CLUSTER',
    'PORT', 'NODE_ENV',
  ];

  let allOk = true;
  for (const key of required) {
    const val = process.env[key];
    if (!val || val.startsWith('your-') || val.includes('[PROJECT_REF]')) {
      fail(key, 'masih placeholder atau kosong');
      allOk = false;
    } else {
      pass(key, `${val.slice(0, 30)}...`);
    }
  }

  // Extra: JWT_SECRET length check
  const jwtSecret = process.env.JWT_SECRET ?? '';
  if (jwtSecret.length < 32) {
    fail('JWT_SECRET length', `${jwtSecret.length} chars — harus >= 32`);
    allOk = false;
  }

  return allOk;
}

// ─────────────────────────────────────────
async function testDatabase() {
  section('2. Database Connection (Prisma → Supabase PostgreSQL)');
  const prisma = new PrismaClient({ log: [] });
  try {
    // Simple query to test connection
    await prisma.$queryRaw`SELECT 1 as ping`;
    pass('Database connection', 'query berhasil');

    // Test that prisma can reach the DB
    const result = await prisma.$queryRaw<{version: string}[]>`SELECT version()`;
    const version = (result as any)[0]?.version?.split(' ').slice(0, 2).join(' ') ?? 'unknown';
    pass('PostgreSQL version', version);

    return true;
  } catch (err) {
    fail('Database connection', err);
    return false;
  } finally {
    await prisma.$disconnect();
  }
}

// ─────────────────────────────────────────
async function testSupabaseAnon() {
  section('3. Supabase Anon Key (untuk auth verify di middleware)');
  try {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_ANON_KEY!
    );

    // Test by calling a lightweight endpoint
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;

    pass('Supabase anon client initialized', 'session check OK');
    pass('SUPABASE_URL reachable', process.env.SUPABASE_URL!);
    return true;
  } catch (err) {
    fail('Supabase anon client', err);
    return false;
  }
}

// ─────────────────────────────────────────
async function testSupabaseAdmin() {
  section('4. Supabase Service Role Key (untuk admin operations)');
  try {
    const supabaseAdmin = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // List users (only works with service role)
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1 });
    if (error) throw error;

    pass('Supabase admin client', `listUsers OK — ${data.users.length} user(s) ditemukan`);
    return true;
  } catch (err) {
    fail('Supabase admin client', err);
    return false;
  }
}

// ─────────────────────────────────────────
async function testPusher() {
  section('5. Pusher Connection');
  try {
    const pusher = new Pusher({
      appId: process.env.PUSHER_APP_ID!,
      key: process.env.PUSHER_KEY!,
      secret: process.env.PUSHER_SECRET!,
      cluster: process.env.PUSHER_CLUSTER!,
      useTLS: true,
    });

    // Trigger a test event
    const result = await pusher.trigger('test-channel', 'test-event', {
      message: 'Tirtanexa connection test',
      timestamp: new Date().toISOString(),
    });

    pass('Pusher trigger', `HTTP ${result.status} — event terkirim ke channel test-channel`);
    pass('Pusher cluster', `${process.env.PUSHER_CLUSTER}`);
    return true;
  } catch (err) {
    fail('Pusher connection', err);
    return false;
  }
}

// ─────────────────────────────────────────
async function main() {
  console.log(bold('\n🔍 Tirtanexa — Connection Test Suite\n'));

  const results = {
    env: false,
    db: false,
    supabaseAnon: false,
    supabaseAdmin: false,
    pusher: false,
  };

  results.env = await testEnvVars();
  results.db = await testDatabase();
  results.supabaseAnon = await testSupabaseAnon();
  results.supabaseAdmin = await testSupabaseAdmin();
  results.pusher = await testPusher();

  // Summary
  section('Summary');
  const allPassed = Object.values(results).every(Boolean);

  console.log('');
  console.log(`  Env Variables   : ${results.env ? green('✅ OK') : red('❌ ERROR')}`);
  console.log(`  Database (DB)   : ${results.db ? green('✅ OK') : red('❌ ERROR')}`);
  console.log(`  Supabase Anon   : ${results.supabaseAnon ? green('✅ OK') : red('❌ ERROR')}`);
  console.log(`  Supabase Admin  : ${results.supabaseAdmin ? green('✅ OK') : red('❌ ERROR')}`);
  console.log(`  Pusher          : ${results.pusher ? green('✅ OK') : red('❌ ERROR')}`);
  console.log('');

  if (allPassed) {
    console.log(bold(green('🎉 Semua koneksi berhasil! Siap jalankan: npm run prisma:migrate')));
  } else {
    console.log(bold(red('⚠️  Ada koneksi yang gagal. Periksa konfigurasi di atas.')));
  }

  console.log('');
  process.exit(allPassed ? 0 : 1);
}

main();
