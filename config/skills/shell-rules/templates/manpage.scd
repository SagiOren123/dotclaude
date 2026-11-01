pull-all(1)

# NAME

pull-all - pull every git repository under a directory

# SYNOPSIS

*pull-all* [_OPTION_]... [_DIRECTORY_]

# DESCRIPTION

Runs *git pull --ff-only* in every git repository found directly under
_DIRECTORY_ (default: the current directory). Repositories are visited in
directory order. A repository that fails to pull is reported, and *pull-all*
continues with the next one, exiting non-zero at the end.

Only immediate subdirectories are considered. *pull-all* does not recurse.

# OPTIONS

*-n*, *--dry-run*
	Report which repositories would be pulled, without pulling them.

*-q*, *--quiet*, *--silent*
	Suppress progress output. Errors are still reported.

*-h*, *--help*
	Display a usage summary on standard output and exit successfully.

*-V*, *--version*
	Print version information on standard output and exit successfully.

# EXIT STATUS

*0*
	All repositories pulled successfully.

*64*
	Usage error: an unknown option, or a missing argument.

*66*
	_DIRECTORY_ does not exist or is not readable.

*69*
	git(1) is not installed.

# ENVIRONMENT

*NO_COLOR*
	When set to a non-empty value, disables colored output.

*TERM*
	When set to _dumb_, disables colored output.

# FILES

_$XDG_CONFIG_HOME/pull-all/config_
	Optional configuration. Defaults to _~/.config/pull-all/config_.

# BUGS

Report bugs at https://example.invalid/pull-all/issues.

# EXAMPLES

Pull every repository under the current directory:

	*pull-all*

Show what would happen, without pulling:

	*pull-all --dry-run ~/src*

# SEE ALSO

*git*(1), *git-pull*(1)
