#!/usr/bin/env bash
# Fetch recent arXiv PDFs into pdfs/<category>/ (skip existing).
set -euo pipefail

readonly PROGNAME=fetch
readonly VERSION=1.0.0
readonly INVOKED_AS="${0##*/}"
readonly EX_USAGE=64

readonly BASE_URL="https://arxiv.org"
readonly USER_AGENT="${USER_AGENT:-arxiv-papers-fetch/1.0 (personal; +https://arxiv.org)}"
readonly OUTPUT_DIR="pdfs"
readonly WAIT="${WAIT:-1}"
MAX_PAPERS=1
FETCH_ALL=0

# arXiv show= must be one of: 25 50 100 250 500 1000 2000
page_show_for() {
    local n="$1" s
    for s in 25 50 100 250 500 1000 2000; do
        if ((n <= s)); then
            printf '%s' "$s"
            return
        fi
    done
    printf '2000'
}

usage() {
    cat <<EOF
Usage: ${INVOKED_AS} [options]

Fetch recent arXiv PDFs into pdfs/<category>/. Existing files are skipped.

Options:
  -h, --help       Show this help
  -V, --version    Show version
  -n, --max N      Max recent papers per category (default: 1)
  -a, --all        Fetch the full recent page (show=2000) per category
                   (overrides -n / --max)

Environment:
  USER_AGENT  HTTP User-Agent for curl/wget
  WAIT        Seconds between downloads (default: 1)

Examples:
  ./${INVOKED_AS}
  ./${INVOKED_AS} -n 2
  ./${INVOKED_AS} --all
EOF
}

version() {
    printf '%s %s\n' "$PROGNAME" "$VERSION"
}

die_usage() {
    printf '%s\n' "$1" >&2
    usage >&2
    exit "$EX_USAGE"
}

# in devtools
# [...document.querySelectorAll(`div[id="content"] ul`)[2].querySelectorAll(`a`)].map(v=>v.getAttribute(`id`)+": "+ v.innerText)

# Uncomment categories to include.
declare -Ar CATEGORIES_MAP=(
  ["cs.AI"]="Artificial Intelligence"
  ["cs.LG"]="Machine Learning"
  # ["cs.CL"]="Computation and Language"
  # ["cs.CL"]="Computation and Language"
  # ["cs.CC"]="Computational Complexity"
  # ["cs.CE"]="Computational Engineering Finance and Science"
  # ["cs.CG"]="Computational Geometry"
  # ["cs.GT"]="Computer Science and Game Theory"
  # ["cs.CV"]="Computer Vision and Pattern Recognition"
  # ["cs.CY"]="Computers and Society"
  # ["cs.CR"]="Cryptography and Security"
  ["cs.DS"]="Data Structures and Algorithms"
  # ["cs.DB"]="Databases"
  # ["cs.DL"]="Digital Libraries"
  # ["cs.DM"]="Discrete Mathematics"
  # ["cs.DC"]="Distributed Parallel and Cluster Computing"
  # ["cs.ET"]="Emerging Technologies"
  # ["cs.FL"]="Formal Languages and Automata Theory"
  # ["cs.GL"]="General Literature"
  # ["cs.GR"]="Graphics"
  # ["cs.AR"]="Hardware Architecture"
  # ["cs.HC"]="Human-Computer Interaction"
  # ["cs.IR"]="Information Retrieval"
  # ["cs.IT"]="Information Theory"
  ["cs.LO"]="Logic in Computer Science"
  ["cs.LG"]="Machine Learning"
  # ["cs.MS"]="Mathematical Software"
  ["cs.MA"]="Multiagent Systems"
  # ["cs.MM"]="Multimedia"
  # ["cs.NI"]="Networking and Internet Architecture"
  # ["cs.NE"]="Neural and Evolutionary Computing"
  # ["cs.NA"]="Numerical Analysis"
  # ["cs.OS"]="Operating Systems"
  # ["cs.OH"]="Other Computer Science"
  ["cs.PF"]="Performance"
  ["cs.PL"]="Programming Languages"
  # ["cs.RO"]="Robotics"
  # ["cs.SI"]="Social and Information Networks"
  # ["cs.SE"]="Software Engineering"
  # ["cs.SD"]="Sound"
  # ["cs.SC"]="Symbolic Computation"
  # ["cs.SY"]="Systems and Control"
)

readonly CATEGORIES=("${!CATEGORIES_MAP[@]}")

while [[ $# -gt 0 ]]; do
    case "$1" in
        -h | --help)
            usage
            exit 0
            ;;
        -V | --version)
            version
            exit 0
            ;;
        -n | --max)
            if [[ $# -lt 2 || ! "$2" =~ ^[1-9][0-9]*$ ]]; then
                die_usage "Missing or invalid argument for $1 (positive integer)"
            fi
            MAX_PAPERS="$2"
            shift 2
            ;;
        -a | --all)
            FETCH_ALL=1
            shift
            ;;
        -*)
            die_usage "Unknown option: $1"
            ;;
        *)
            die_usage "Unexpected argument: $1 (categories are configured in the script)"
            ;;
    esac
done

for cmd in curl wget; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
        printf 'Required command not found: %s\n' "$cmd" >&2
        exit 127
    fi
done

if [[ ${#CATEGORIES[@]} -eq 0 ]]; then
    printf 'No categories configured in CATEGORIES_MAP\n' >&2
    exit "$EX_USAGE"
fi

if ((FETCH_ALL)); then
    SHOW=2000
else
    SHOW="$(page_show_for "$MAX_PAPERS")"
fi

tmpdir=
cleanup() {
    [[ -n "$tmpdir" && -d "$tmpdir" ]] && rm -rf "$tmpdir"
}
trap cleanup EXIT
tmpdir="$(mktemp -d)"

extract_pdf_urls() {
    # href="/pdf/2609.35744" — keep document order (most recent first)
    grep -oE 'href="/pdf/[0-9]{4}\.[0-9]{4,5}"' "$1" |
        sed -E 's|href="(/pdf/[^"]+)"|'"$BASE_URL"'\1|'
}

download_pdf() {
    local url="$1"
    local dest="$2"
    local partial

    if [[ -f "$dest" ]]; then
        printf 'Skip (exists): %s\n' "$dest" >&2
        return 0
    fi

    printf 'Downloading %s -> %s\n' "$url" "$dest" >&2
    partial="$(mktemp "$tmpdir/pdf.XXXXXX")"
    if ! wget --user-agent="$USER_AGENT" -O "$partial" "$url"; then
        printf 'Download failed: %s\n' "$url" >&2
        rm -f "$partial"
        return 1
    fi
    mv -f "$partial" "$dest"

    if [[ "$WAIT" != 0 ]]; then
        sleep "$WAIT"
    fi
}

mkdir -p "$OUTPUT_DIR"

for cat in "${CATEGORIES[@]}"; do
    list_url="${BASE_URL}/list/${cat}/recent?skip=0&show=${SHOW}"
    html_file="$tmpdir/${cat}.html"

    printf 'Fetching %s ...\n' "$list_url" >&2
    curl -fsSL -A "$USER_AGENT" -o "$html_file" "$list_url"

    mapfile -t urls < <(extract_pdf_urls "$html_file")
    if ((!FETCH_ALL)) && ((${#urls[@]} > MAX_PAPERS)); then
        urls=("${urls[@]:0:MAX_PAPERS}")
    fi
    printf '  using %d PDF link(s)\n' "${#urls[@]}" >&2

    output_dir="$OUTPUT_DIR/${CATEGORIES_MAP[$cat]}"
    mkdir -p "$output_dir"
    for url in "${urls[@]}"; do
        download_pdf "$url" "$output_dir/$(basename "$url").pdf"
    done
done

printf 'Done\n' >&2
