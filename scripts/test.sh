#!/bin/sh
set -eu

HOME=$(mktemp -d)
export HOME
unset PI_CODING_AGENT_DIR
# Inside a teammate's shell, these would connect the tests to the real team.
for name in $(env | sed -n 's/^\(AC_TEAMS_[A-Za-z0-9_]*\)=.*/\1/p'); do unset "$name"; done
# Tests must not relabel or switch the real Herdr terminal they run in.
unset HC_TERMINAL_ID
trap 'rm -rf -- "$HOME"' EXIT

if [ "$#" -eq 0 ]; then set -- test/*.test.ts; fi
node --experimental-strip-types --test "$@"
