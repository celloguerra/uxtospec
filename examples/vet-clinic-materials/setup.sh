#!/bin/sh
# Rebuilds the local, never-committed part of examples/vet-clinic: raw/ material,
# the participant key and the code clone. Run it from anywhere.
# All material here is fictional.
set -e
M="$(cd "$(dirname "$0")" && pwd)"
cd "$M/../vet-clinic"
UX="${UXTOSPEC_CLI:-uxtospec}"

$UX import "$M/interview receptionist Mariana.md" --source interviews \
  --new-participant user --name "Mariana Lopes" --date 2026-11-03 --consent "recording and internal use"
$UX import "$M/meeting with the owner - Ricardo.md" --source interviews \
  --new-participant stakeholder --name "Ricardo Alves" --kind meeting --date 2026-11-05
$UX import "$M/scheduling-system-manual.md" --source documentation
$UX import "$M/tickets-export-2026.csv" --source support-tickets

# The analyzed system's code, as a throwaway local repository with a fixed date,
# so the SHA cited by the F-COD findings is the same on every machine.
REPO="/tmp/uxtospec-vet-clinic-schedule"
rm -rf "$REPO"
mkdir -p "$REPO"
cp -r "$M/scheduling-repo/." "$REPO/"
git -C "$REPO" init -q -b main
git -C "$REPO" add .
GIT_AUTHOR_DATE=2026-09-01T12:00:00Z GIT_COMMITTER_DATE=2026-09-01T12:00:00Z \
  git -C "$REPO" -c user.email=example@example.com -c user.name=example commit -q -m "schedule"
$UX source update code --repo "$REPO" --as schedule

# Validation sessions of the published rounds (owner-confirmation).
$UX import "$M/sessions/r01/r01 session Paula Reis.md" --cycle 2026-12-10-schedule-redesign --round owner-confirmation/01 \
  --new-participant user --name "Paula Reis" --date 2026-12-14 --consent "notes and internal use"
$UX import "$M/sessions/r01/r01 session Tom Becker.md" --cycle 2026-12-10-schedule-redesign --round owner-confirmation/01 \
  --new-participant user --name "Tom Becker" --date 2026-12-14 --consent "notes and internal use"
$UX import "$M/sessions/r01/r01 session Lia Moraes.md" --cycle 2026-12-10-schedule-redesign --round owner-confirmation/01 \
  --new-participant user --name "Lia Moraes" --date 2026-12-15 --consent "notes and internal use"
if [ -f uxtospec/cycles/2026-12-10-schedule-redesign/validate/owner-confirmation/round-02/round.yaml ]; then
  $UX import "$M/sessions/r02/r02 session Omar Haddad.md" --cycle 2026-12-10-schedule-redesign --round owner-confirmation/02 \
    --new-participant user --name "Omar Haddad" --date 2026-12-17 --consent "notes and internal use"
  $UX import "$M/sessions/r02/r02 session June Park.md" --cycle 2026-12-10-schedule-redesign --round owner-confirmation/02 \
    --new-participant user --name "June Park" --date 2026-12-17 --consent "notes and internal use"
fi
if [ -f uxtospec/cycles/2026-12-10-schedule-redesign/validate/front-desk-schedule/round-01/round.yaml ]; then
  $UX import "$M/sessions/fd-r01/fd-r01 session Rosa Lima.md" --cycle 2026-12-10-schedule-redesign --round front-desk-schedule/01 \
    --new-participant user --name "Rosa Lima" --date 2026-12-21 --consent "notes and internal use"
  $UX import "$M/sessions/fd-r01/fd-r01 session Caio Nunes.md" --cycle 2026-12-10-schedule-redesign --round front-desk-schedule/01 \
    --new-participant user --name "Caio Nunes" --date 2026-12-21 --consent "notes and internal use"
fi
