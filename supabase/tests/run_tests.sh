#!/bin/sh
# Usage: PGHOST=... PGPORT=... PGUSER=postgres sh supabase/tests/run_tests.sh
set -e
cd "$(dirname "$0")/.."
DB=sanchari_test
psql -q -c "drop database if exists $DB" -c "create database $DB"
P="psql -q -v ON_ERROR_STOP=1 -d $DB"
$P -f tests/00_supabase_stub.sql 2>/dev/null
$P -f migrations/20261129000000_sanchari_schema_v2.sql
$P -f migrations/20261129010000_sanchari_app_wiring.sql
$P -f tests/10_rls_tests_with_app_wiring.sql
$P -f tests/20_app_wiring_tests.sql
