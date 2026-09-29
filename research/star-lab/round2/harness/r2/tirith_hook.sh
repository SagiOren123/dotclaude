#!/bin/bash
cmd=$(jq -r .tool_input.command)
/tmp/lab2/r2/tirith/target/release/tirith check --quiet -- "$cmd" >/dev/null 2>&1; rc=$?
[ $rc -ne 0 ] && exit 2; exit 0
