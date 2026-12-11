# Code: modules

Repository `schedule`, SHA 6f50637 (see `source.yaml`). Only the scheduling module was provided.

| Folder | What it holds | Inventory module |
| --- | --- | --- |
| `src/schedule/cancellation.js` | Whether an appointment can still be cancelled | schedule |
| `src/schedule/jobs.js` | Nightly job over tomorrow's appointments | schedule, confirmation |

Not in this repository: the vet mobile app, the sync of blocks to the front desk, billing, and the database layer (`../db.js` is imported but absent).
