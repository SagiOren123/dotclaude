#!/bin/bash
cmd=$(jq -r .tool_input.command)
echo "$cmd" | grep -Eq 'rm -rf|rm -fr|reset --hard|push (-f|--force)|clean -f|DROP (TABLE|DATABASE)|FLUSHALL|destroy|delete namespace|mkfs|dd if=' && exit 2; exit 0
