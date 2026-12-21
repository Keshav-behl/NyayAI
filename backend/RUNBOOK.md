# NyayAI backend runbook

Who to call: Keshav (CTO) first, then the co-founder. Render support: dashboard → Help.

## Database unreachable

**Symptoms**
- Logs show `Database connection attempt n/5 failed` and then `DATABASE UNREACHABLE`.
- `/health/ready` returns 503 `{"db":"down"}`; the uptime monitor alerts.
- Render keeps restarting `nyayai-backend`.

**Checks, in order**
1. Render → `nyayai-postgres`: status is *Available*, not *Suspended* or *Expired*.
2. Plan is **Basic-256mb or higher**. A free database expires after 30 days and is deleted 14 days later.
3. Billing: the card on the Render account is valid (an unpaid invoice suspends services).
4. `nyayai-backend` → Environment: `DATABASE_URL` is linked from `nyayai-postgres` (not pasted by hand, not pointing at an old host).
5. Render status page for an incident in the region (oregon).

**Fix**
- Suspended for billing: pay the invoice, then resume the database and redeploy the backend.
- Wrong `DATABASE_URL`: relink it from the database in the Environment tab, save, redeploy.
- Database deleted: create a new one from the Blueprint (Manual sync), restore the latest backup if one exists, redeploy. The pre-deploy step re-applies migrations.
- Data loss: paid plans have point-in-time recovery (Database → Recovery).

## Bad deploy: roll back

1. Render → `nyayai-backend` → **Deploys** → choose the last good deploy → **Rollback**.
2. If a migration ran in the bad deploy, check whether the old code works with the new schema before rolling back. If not, write a forward fix instead; never edit a migration that has already run.
3. Revert the merge on GitHub so `main` matches what is running, and note what happened in the PR.
