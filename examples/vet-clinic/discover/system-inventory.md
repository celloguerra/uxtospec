# System inventory

Validated: <!-- YYYY-MM-DD by <role> -->

## Modules

| Module | What it does | Main screens and flows | Technical notes |
| --- | --- | --- | --- |
| schedule | Booking, cancelling and viewing appointments; vet blocks | Front desk schedule screen; cancel button; vet mobile app (blocks) | [modules](sources/code/processed/modules.md), [rules](sources/code/processed/rules-schedule.md) |
| confirmation | Confirming the next day's appointments | Today done by phone, outside the system; nightly job over unconfirmed appointments | [rules](sources/code/processed/rules-schedule.md) |
| billing | Charges for visits and no-shows | Out of scope | |
| registration | Pet owner records | Out of scope | |

## User profiles

| Profile | Who they are (role) | Main goal |
| --- | --- | --- |
| Front desk | Receptionists | Book, confirm and reschedule without errors |
| Vet | Clinic vets | Keep their blocks respected |
| Pet owner | Clinic customers | Book, confirm or cancel a visit |
| Management | Managing partner | Fewer no-shows |

## Profiles × modules

| Profile \ Module | schedule | confirmation | billing |
| --- | --- | --- | --- |
| Front desk | uses | uses (by phone) | affected |
| Vet | blocks slots (app) | | |
| Pet owner | (through the front desk) | answers calls | pays |
| Management | view | | view |

## Origin

F-INT-001, F-INT-002, F-INT-006, F-INT-009, F-INT-012, F-DOC-001, F-DOC-004, F-COD-001, F-SUP-003, and `discover/sources/code/processed/modules.md`.
