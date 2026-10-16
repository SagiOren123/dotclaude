# shellcheck shell=bash
# ShellSpec tests for a CLI script.
#
# Run:  shellspec templates/example_spec.sh
# A `.shellspec` file must exist at the project root, or shellspec warns and
# runs under /bin/sh. This skill's root has one; copy it to yours.

Describe 'greet'
  greet() { "${SHELLSPEC_PROJECT_ROOT}/examples/greet" "$@"; }

  Describe 'the interface contract'
    It 'prints help on stdout and exits 0'
      When run greet --help
      The status should equal 0
      The stdout should include 'Usage:'
      The stderr should equal ''
    End

    It 'prints a constant name for --version'
      When run greet --version
      The status should equal 0
      The stdout should start with 'greet '
      The stderr should equal ''
    End

    It 'rejects an unknown option on stderr with EX_USAGE'
      When run greet --bogus
      The status should equal 64
      The stdout should equal ''
      The line 1 of stderr should equal 'greet: error: unknown option: --bogus'
      The line 2 of stderr should equal "Try 'greet --help' for more information."
    End

    It 'treats a missing operand as a usage error of the same shape'
      When run greet
      The status should equal 64
      The stdout should equal ''
      The line 1 of stderr should equal 'greet: error: missing NAME'
      The line 2 of stderr should equal "Try 'greet --help' for more information."
    End

    It 'stops option parsing at --'
      When run greet -- -weird
      The status should equal 0
      The output should equal '-weird'
    End
  End

  Describe 'the data path'
    It 'echoes its operand on stdout'
      When run greet hello
      The status should equal 0
      The output should equal 'hello'
    End

    Parameters
      'plain'
      'two words'
      ''
    End

    It "accepts the operand '$1'"
      When run greet "$1"
      The status should equal 0
      The output should equal "$1"
    End
  End
End
